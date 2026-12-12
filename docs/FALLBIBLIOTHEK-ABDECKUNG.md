# Fallbibliothek – wie viele Fehler findet sie?

> Erzeugt von `node tools/fallbibliothek-abdeckung.js` – nicht von Hand ändern. Fälle: 507 (Stand 2026-12-12).

**Kurz erklärt:** Wir bauen absichtlich kleine Fehler in die Rechenregeln ein (eine Zahl um 1 verändert, „kleiner“ statt „kleiner oder gleich“ …) und schauen, ob die Fallbibliothek es merkt. Jeder Fehler, den sie nicht merkt („überlebt“), zeigt eine Lücke: Dafür fehlt ein Fall. Dazu zählen wir, welche Grenzen von beiden Seiten geprüft sind und welche Leistungskarte mit welcher Einstufung in welcher Fassung vorkommt.

## Übersicht

| Messung | Heute | Mindestwert | |
|---|---|---|---|
| Eingebaute Fehler aus dem Mutationstest (`tools/mutationstest.js`, nur `src/rules.js`) gefangen, alle | 100 von 130 = 76,9 % | 76,9 % | ok |
| … davon **echte** (ohne gleichwertige) | 100 von 129 = **77,5 %** | 77,5 % (Ziel 90 %) | ok |
| Automatisch erzeugte Fehler (Werte ±1/×1,1, Vergleiche gedreht) gefangen, alle | 854 von 1851 = 46,1 % | 46,1 % | ok |
| … davon **echte** (ohne gleichwertige) | 854 von 1678 = **50,9 %** | 50,8 % (Ziel 70 %) | ok |
| Grenzen mit mindestens einem Fall | 150 | 150 | |
| Grenzen mit Fällen auf beiden Seiten | 121 | 121 | |
| Grenzen mit knappen Fällen auf beiden Seiten (Eingabewert höchstens einen Schritt vom Grenzwert, test/fallbibliothek/pruefe.js grenzPruefung) | 116 | 116 | |
| Karte × Einstufung abgedeckt: Start-Version | 81 von 96 = 84,4 % | 81 | |
| Karte × Einstufung abgedeckt: Vollversion | 81 von 96 = 84,4 % | 81 | |
| Karte × Einstufung abgedeckt: SoLo Pflege & Rente | 41 von 48 = 85,4 % | 41 | |

Regel: **Jede überlebende Mutation wird ein Fall** (mit Beleg von außen, siehe `docs/PRUEFUNGEN.md`, Abschnitt „Fallbibliothek“). Mindestwerte stehen in `test/fallbibliothek/abdeckung-mindest.json` und werden nur erhöht.

## a) Eingebaute Fehler

Lauf: 1851 von 1851 möglichen eigenen Fehlern (1417 Wert-Änderungen, 434 Vergleiche; Stichprobe Seed 20261212, `FB_MUT_ANZAHL=0`), Dauer 1350 s.

| Art der eigenen Fehler | gefangen | geprüft | Quote |
|---|---|---|---|
| Wert ±1 | 417 | 760 | 54,9 % |
| Wert ×1,1 | 362 | 657 | 55,1 % |
| Vergleich | 75 | 434 | 17,3 % |

„Wert ±1“ fällt oft nur auf, wenn ein Fall genau auf der Grenze liegt; bei Beträgen mit Toleranz (z. B. ± 10 €) bleibt er unbemerkt. „Wert ×1,1“ zeigt, ob ein Wert überhaupt von einem Fall berührt wird.
Nicht jede überlebende Mutation ist eine echte Lücke: Manche Werte nutzt die App nur in Texten oder erst ab 2027, manche Vergleiche ändern das Ergebnis nie (z. B. `x > 0` bei ganzen Beträgen über 0). Solche Zeilen beim Abarbeiten kurz begründen.

### Gleichwertige Mutationen (herausgerechnet)

Aus `test/fallbibliothek/mutation-gleichwertig.json`: 174 Mutationen ohne Wirkung auf die Rechnung, die die Fallbibliothek prüft. Sie zählen in der Quote „echter“ Fehler nicht mit.

| Art | Anzahl | Bedeutung |
|---|---|---|
| Schalter aus | 34 | Wert/Zweig gilt erst nach Verkündung (Schalter R.<name>.verkuendet in src/rules.js steht auf false); Eintrag wird ungültig, sobald der Schalter umgestellt ist |
| außerhalb evaluate | 14 | Wert oder Funktion wird von Rules.evaluate nie benutzt (nur von anderen Rechnern der App, z. B. Pfändung, Familienversicherung im Bereich „Ich ziehe aus“); die Fallbibliothek prüft nur evaluate |
| Vergangenheit | 25 | Wert betrifft nur Jahrgänge/Zeiträume, die vor dem frühesten Rechentag (Dezember 2026) abgeschlossen sind; Ergebnis für jeden Rechentag ab 2026,9 gleich |
| Gleichstand ohne Wirkung | 65 | Vergleich < ↔ <= bzw. > ↔ >= ändert nur bei Gleichstand etwas; Gleichstand tritt in den Eingaben aller Tests auf, das ganze Ergebnis von evaluate bleibt dabei gleich (nachgerechnet) |
| gelesen ohne Wirkung | 4 | Wert wird gelesen, die Änderung ändert aber in keiner Eingabe aller Tests das Ergebnis von evaluate (z. B. nur Zwischenwert, der danach gedeckelt oder gerundet wird) |
| nie gelesen | 32 | Wert wird bei keiner Eingabe aller Tests (rund 150.000 Aufrufe von evaluate) gelesen und hat keinen Aufruf aus evaluate (toter Wert) |

### Überlebende je Bereich (eigene Fehler)

Ohne gleichwertige Mutationen.

| Bereich (Tabelle R bzw. Funktion) | überlebt | geprüft |
|---|---|---|
| lohn | 74 | 75 |
| bafoeg | 56 | 63 |
| kiz | 46 | 73 |
| wbs | 37 | 54 |
| alg | 27 | 77 |
| derive | 22 | 34 |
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
| wbsLand | 9 | 217 |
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
| grundsicherung | 5 | 9 |
| hilfeLebensunterhalt | 5 | 8 |
| lohnsteuerMonat | 5 | 5 |
| mutterschaftsgeld | 5 | 5 |
| vorsorge | 5 | 7 |
| wgEinkommen | 5 | 5 |
| bafoeg0 | 4 | 5 |
| besondere | 4 | 4 |
| bruttoAusNetto | 4 | 4 |
| bruttoAusNettoRente | 4 | 4 |
| evaluate | 4 | 4 |
| kizRechnung | 4 | 7 |
| schwerbRente | 4 | 5 |
| tarif | 4 | 4 |
| wbsStufen | 4 | 80 |
| wgWerbung | 4 | 6 |
| autoPruefen | 3 | 3 |
| bafSchaetz | 3 | 3 |
| blindenhilfe | 3 | 6 |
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
| blindengeld0 | 2 | 4 |
| egFrei | 2 | 2 |
| elterngeld | 2 | 2 |
| elterngeldFrei | 2 | 3 |
| grundrente | 2 | 7 |
| jahresSteuer | 2 | 2 |
| je | 2 | 2 |
| kindDecktMit | 2 | 2 |
| kindergeld | 2 | 5 |
| kinderkrankengeld | 2 | 2 |
| landBlind | 2 | 91 |
| schaetzNetto | 2 | 2 |
| srente | 2 | 7 |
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
| gr | 1 | 5 |
| gsaArbeit | 1 | 4 |
| gsaEinkommen | 1 | 1 |
| hat | 1 | 1 |
| hilfeZurPflege | 1 | 3 |
| kartenHinweise | 1 | 1 |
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
| stufenTx | 1 | 2 |
| sv27 | 1 | 1 |
| svMonat | 1 | 1 |
| unterhaltAnrechenbar | 1 | 2 |
| uvgFormel | 1 | 1 |
| uzHinweise | 1 | 1 |
| blh | 0 | 2 |
| blhBetrag | 0 | 4 |
| but | 0 | 6 |
| emHinzu | 0 | 14 |
| entlastungsbudget | 0 | 3 |
| famvers | 0 | 3 |
| hatBeh | 0 | 1 |
| haushaltsFreibetrag | 0 | 1 |
| hzp | 0 | 4 |
| kindFreiSGB2 | 0 | 1 |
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
| 3567 | Miete: Angemessenheitsgrenze 20 % statt 10 % |
| 806 | Wohngeld: ausgezahlte Beträge der ausführlichen Version wie Brutto behandelt |
| 3559 | 2027: antragsloses Kindergeld schon vor dem Inkrafttreten |
| 3757 | Künftige Leistung: keine zweite Rechnung |
| 3520 | Künftige Leistung: Elterngeld auch bei Paaren |
| 3524 | Künftige Leistung: Lohn bleibt zusätzlich |
| 857 | Unterhalt: Wohngeld ohne Titel schon vorsichtig abgezogen |
| 2440 | BAföG: Vermögensfreibetrag je Partner und Kind fehlt (§ 29 Abs. 1 Nr. 2, 3) |
| 2441 | BAföG: Kinderbetreuungszuschlag fehlt (§ 14b) |
| 2253 | BAföG: Mindestbetrag 10 € nicht beachtet (§ 51 Abs. 4) |
| 2253 | BAföG: Mindestbetrag ohne Rundung (§ 51 Abs. 3) |
| 2365 | BAföG: Elterneinkommen über dem Freibetrag voll statt zu 50 % angerechnet (Befund 10) |
| 2894 | Blindenhilfe: Asyl ohne Hinweis |
| 25 | KiZ: Wohnanteil Paar 2 Kinder 71,4 statt 71 % |
| 1602 | KiZ: Kind evtl. 6 Jahre nicht beachtet |
| 1453 | Wohngeld: „wahrscheinlich“ ab 9,50 € statt 10 € ungerundet |
| 1461 | Wohngeld: Schätzung „etwa 10 €“ schon ab 9,50 € ungerundet |
| 2249 | Asyl: BAföG ohne Deckel |
| 3316 | WBS: falsches „nein“ ohne Reserve |
| 1293 | Kindergeld: Hinweis 21/25 fehlt |
| 1365 | Wohngeld: Elterngeld 300 € zählt doch |
| 814 | Grundsicherungsgeld: Mehrlingszuschlag gilt als Einkommen vor der Geburt (§ 10 Abs. 5 BEEG) |
| 1405 | Wohngeld: vorsichtige Schätzung mit Pauschbetrag auch über der Minijob-Grenze (Auszahlung statt Brutto) |
| 1407 | Wohngeld: Freibetrag § 17 Nr. 4 WoGG höher als die eigenen Einnahmen des Kindes |
| 1221 | Kinderzuschlag: Versicherungspauschale des Werkstatt-Beschäftigten mindert das Arbeitslosengeld des Partners |
| 3520 | Künftige Leistung: Krankengeld ohne Betrag verhindert die Rechnung mit Elterngeld |
| 2598 | Arbeitslosengeld: als zweites Einkommen nicht als „beziehst du schon“ erkannt |
| 103 | Lohn: KV-Arbeitnehmeranteil ermäßigt 7,0 % statt 7,3 % |
| 106 | Rente: Pflege 1,8 % (Arbeitnehmeranteil) statt 3,6 % allein |

Nicht gezählt: 2027: „Ich ziehe aus“ Familienversicherung nach Kalenderjahr (nicht zuständig, src/app.js); Formulare: Anlage KDU fehlt bei Miete (nicht zuständig, src/formulare.js); Formulare: Vorname und Nachname vertauscht (nicht zuständig, src/formulare.js).

### Überlebende eigene Fehler

| Zeile `src/rules.js` | Art | Fehler |
|---|---|---|
| 20 | Wert ±1 | R.kiz.restSicher: 100 → 101 |
| 20 | Wert ±1 | R.kiz.restSicher: 100 → 99 |
| 20 | Wert ×1,1 | R.kiz.restSicher: 100 → 110 |
| 20 | Wert ±1 | R.kiz.minPaar: 900 → 901 |
| 20 | Wert ×1,1 | R.kiz.minPaar: 900 → 990 |
| 20 | Wert ±1 | R.kiz.ampelGruenAb: 60 → 61 |
| 20 | Wert ±1 | R.kiz.ampelGruenAb: 60 → 59 |
| 20 | Wert ×1,1 | R.kiz.ampelGruenAb: 60 → 66 |
| 24 | Wert ±1 | R.kiz.erweitert: 100 → 101 |
| 24 | Wert ±1 | R.kiz.erweitert: 100 → 99 |
| 24 | Wert ×1,1 | R.kiz.erweitert: 100 → 110 |
| 25 | Wert ±1 | R.kiz.wohnAllein[0]: 1 → 2 |
| 25 | Wert ±1 | R.kiz.wohnAllein[0]: 1 → 0 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[1]: 0.77 → 0.847 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[2]: 0.63 → 0.693 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[3]: 0.53 → 0.583 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[3]: 0.53 → 0.481818 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[4]: 0.46 → 0.506 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[5]: 0.40 → 0.44 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[5]: 0.40 → 0.363636 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[6]: 0.36 → 0.396 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[6]: 0.36 → 0.327273 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[7]: 0.33 → 0.363 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[7]: 0.33 → 0.3 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[8]: 0.30 → 0.33 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[8]: 0.30 → 0.272727 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[9]: 0.27 → 0.297 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[9]: 0.27 → 0.245455 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[10]: 0.25 → 0.275 |
| 25 | Wert ×1,1 | R.kiz.wohnAllein[10]: 0.25 → 0.227273 |
| 25 | Wert ±1 | R.kiz.wohnPaar[0]: 1 → 2 |
| 25 | Wert ±1 | R.kiz.wohnPaar[0]: 1 → 0 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[2]: 0.71 → 0.781 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[4]: 0.55 → 0.605 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[5]: 0.50 → 0.55 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[5]: 0.50 → 0.454545 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[6]: 0.45 → 0.495 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[6]: 0.45 → 0.409091 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[7]: 0.41 → 0.451 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[7]: 0.41 → 0.372727 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[8]: 0.38 → 0.418 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[8]: 0.38 → 0.345455 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[9]: 0.35 → 0.385 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[9]: 0.35 → 0.318182 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[10]: 0.33 → 0.363 |
| 25 | Wert ×1,1 | R.kiz.wohnPaar[10]: 0.33 → 0.3 |
| 28 | Wert ±1 | R.wohngeld.vermoegenErste: 60000 → 60001 |
| 29 | Wert ±1 | R.wohngeld.vermoegenJeWeitere: 30000 → 30001 |
| 29 | Wert ±1 | R.wohngeld.vermoegenJeWeitere: 30000 → 29999 |
| 29 | Wert ×1,1 | R.wohngeld.vermoegenJeWeitere: 30000 → 33000 |
| 37 | Wert ×1,1 | R.wohngeld.mindestAnteil: 0.8 → 0.88 |
| 37 | Wert ×1,1 | R.wohngeld.mindestAnteil: 0.8 → 0.727273 |
| 38 | Wert ±1 | R.wohngeld.freibetragBehinderungMonat: 150 → 151 |
| 38 | Wert ±1 | R.wohngeld.freibetragBehinderungMonat: 150 → 149 |
| 39 | Wert ±1 | R.wohngeld.freibetragAlleinerzMonat: 110 → 111 |
| 39 | Wert ±1 | R.wohngeld.freibetragAlleinerzMonat: 110 → 109 |
| 42 | Wert ±1 | R.grundsicherung.knappPuffer: 100 → 101 |
| 42 | Wert ±1 | R.grundsicherung.knappPuffer: 100 → 99 |
| 42 | Wert ±1 | R.grundsicherung.sicherAb: 50 → 51 |
| 42 | Wert ±1 | R.grundsicherung.sicherAb: 50 → 49 |
| 42 | Wert ×1,1 | R.grundsicherung.sicherAb: 50 → 55 |
| 46 | Wert ±1 | R.sofortzuschlag: 25 → 26 |
| 50 | Wert ±1 | R.wege.puffer: 50 → 51 |
| 50 | Wert ±1 | R.wege.puffer: 50 → 49 |
| 50 | Wert ×1,1 | R.wege.puffer: 50 → 55 |
| 53 | Wert ±1 | R.sgb2.schon.: 10000 → 10001 |
| 53 | Wert ±1 | R.sgb2.schon.: 10000 → 9999 |
| 53 | Wert ×1,1 | R.sgb2.schon.: 10000 → 11000 |
| 101 | Wert ±1 | R.lohn.pap2026.gfb: 12348 → 12349 |
| 101 | Wert ±1 | R.lohn.pap2026.gfb: 12348 → 12347 |
| 101 | Wert ±1 | R.lohn.pap2026.z2: 17800 → 17801 |
| 101 | Wert ±1 | R.lohn.pap2026.z2: 17800 → 17799 |
| 101 | Wert ×1,1 | R.lohn.pap2026.z2: 17800 → 19580 |
| 101 | Wert ×1,1 | R.lohn.pap2026.a2: 914.51 → 1005.961 |
| 101 | Wert ×1,1 | R.lohn.pap2026.a2: 914.51 → 831.372727 |
| 101 | Wert ±1 | R.lohn.pap2026.z3: 69879 → 69880 |
| 101 | Wert ±1 | R.lohn.pap2026.z3: 69879 → 69878 |
| 101 | Wert ×1,1 | R.lohn.pap2026.z3: 69879 → 76867 |
| 101 | Wert ×1,1 | R.lohn.pap2026.a3: 173.1 → 190.41 |
| 101 | Wert ×1,1 | R.lohn.pap2026.a3: 173.1 → 157.363636 |
| 101 | Wert ×1,1 | R.lohn.pap2026.c3: 1034.87 → 1138.357 |
| 101 | Wert ×1,1 | R.lohn.pap2026.c3: 1034.87 → 940.790909 |
| 101 | Wert ±1 | R.lohn.pap2026.z4: 277826 → 277827 |
| 101 | Wert ±1 | R.lohn.pap2026.z4: 277826 → 277825 |
| 101 | Wert ×1,1 | R.lohn.pap2026.z4: 277826 → 305609 |
| 101 | Wert ×1,1 | R.lohn.pap2026.c4: 11135.63 → 12249.193 |
| 101 | Wert ×1,1 | R.lohn.pap2026.c4: 11135.63 → 10123.3 |
| 101 | Wert ×1,1 | R.lohn.pap2026.c5: 19470.38 → 21417.418 |
| 101 | Wert ×1,1 | R.lohn.pap2026.c5: 19470.38 → 17700.345455 |
| 102 | Wert ±1 | R.lohn.pap2026.w1: 14071 → 14072 |
| 102 | Wert ±1 | R.lohn.pap2026.w1: 14071 → 14070 |
| 102 | Wert ×1,1 | R.lohn.pap2026.w1: 14071 → 15478 |
| 102 | Wert ±1 | R.lohn.pap2026.w2: 34939 → 34940 |
| 102 | Wert ±1 | R.lohn.pap2026.w2: 34939 → 34938 |
| 102 | Wert ×1,1 | R.lohn.pap2026.w2: 34939 → 38433 |
| 102 | Wert ±1 | R.lohn.pap2026.w3: 222260 → 222261 |
| 102 | Wert ±1 | R.lohn.pap2026.w3: 222260 → 222259 |
| 102 | Wert ×1,1 | R.lohn.pap2026.w3: 222260 → 244486 |
| 102 | Wert ±1 | R.lohn.pap2026.kfb: 9756 → 9757 |
| 102 | Wert ±1 | R.lohn.pap2026.kfb: 9756 → 9755 |
| 102 | Wert ×1,1 | R.lohn.pap2026.kfb: 9756 → 10732 |
| 102 | Wert ±1 | R.lohn.pap2026.solzFrei: 20350 → 20351 |
| 102 | Wert ±1 | R.lohn.pap2026.solzFrei: 20350 → 20349 |
| 102 | Wert ×1,1 | R.lohn.pap2026.solzFrei: 20350 → 22385 |
| 102 | Wert ±1 | R.lohn.pap2026.papBbgRV: 101400 → 101401 |
| 102 | Wert ±1 | R.lohn.pap2026.papBbgRV: 101400 → 101399 |
| 102 | Wert ×1,1 | R.lohn.pap2026.papBbgRV: 101400 → 111540 |
| 102 | Wert ±1 | R.lohn.pap2026.papBbgKV: 69750 → 69751 |
| 102 | Wert ±1 | R.lohn.pap2026.papBbgKV: 69750 → 69749 |
| 102 | Wert ×1,1 | R.lohn.pap2026.papBbgKV: 69750 → 76725 |
| 103 | Wert ×1,1 | R.lohn.pap2026.rvAn: 0.093 → 0.1023 |
| 103 | Wert ×1,1 | R.lohn.pap2026.rvAn: 0.093 → 0.084545 |
| 103 | Wert ×1,1 | R.lohn.pap2026.avAn: 0.013 → 0.0143 |
| 103 | Wert ×1,1 | R.lohn.pap2026.avAn: 0.013 → 0.011818 |
| 103 | Wert ×1,1 | R.lohn.pap2026.kvBasis: 0.07 → 0.077 |
| 103 | Wert ×1,1 | R.lohn.pap2026.kvBasis: 0.07 → 0.063636 |
| 103 | Wert ×1,1 | R.lohn.pap2026.kvAn: 0.073 → 0.0803 |
| 103 | Wert ×1,1 | R.lohn.pap2026.kvAn: 0.073 → 0.066364 |
| 103 | Wert ×1,1 | R.lohn.pap2026.pv: 0.018 → 0.0198 |
| 103 | Wert ×1,1 | R.lohn.pap2026.pv: 0.018 → 0.016364 |
| 103 | Wert ×1,1 | R.lohn.pap2026.pvSachsen: 0.023 → 0.0253 |
| 103 | Wert ×1,1 | R.lohn.pap2026.pvSachsen: 0.023 → 0.020909 |
| 103 | Wert ×1,1 | R.lohn.pap2026.pvKinderlos: 0.006 → 0.0066 |
| 103 | Wert ×1,1 | R.lohn.pap2026.pvKinderlos: 0.006 → 0.005455 |
| 103 | Wert ×1,1 | R.lohn.pap2026.pvAbschlag: 0.0025 → 0.00275 |
| 103 | Wert ×1,1 | R.lohn.pap2026.pvAbschlag: 0.0025 → 0.002273 |
| 104 | Wert ±1 | R.lohn.bbg2026.rv: 8450 → 8451 |
| 104 | Wert ±1 | R.lohn.bbg2026.rv: 8450 → 8449 |
| 104 | Wert ×1,1 | R.lohn.bbg2026.rv: 8450 → 9295 |
| 104 | Wert ×1,1 | R.lohn.bbg2026.kv: 5812.5 → 6393.75 |
| 104 | Wert ×1,1 | R.lohn.bbg2026.kv: 5812.5 → 5284.090909 |
| 105 | Wert ×1,1 | R.lohn.kvz2026: 2.9 → 3.19 |
| 105 | Wert ×1,1 | R.lohn.kvz2026: 2.9 → 2.636364 |
| 105 | Wert ×1,1 | R.lohn.kvz2027: 2.9 → 3.19 |
| 105 | Wert ×1,1 | R.lohn.kvz2027: 2.9 → 2.636364 |
| 105 | Wert ±1 | R.lohn.uebergangBis: 2000 → 2001 |
| 105 | Wert ±1 | R.lohn.uebergangBis: 2000 → 1999 |
| 105 | Wert ×1,1 | R.lohn.uebergangBis: 2000 → 2200 |
| 106 | Wert ×1,1 | R.lohn.rente.kvHalb: 0.073 → 0.0803 |
| 106 | Wert ×1,1 | R.lohn.rente.kvHalb: 0.073 → 0.066364 |
| 106 | Wert ×1,1 | R.lohn.rente.pv: 0.036 → 0.0396 |
| 106 | Wert ×1,1 | R.lohn.rente.pv: 0.036 → 0.032727 |
| 116 | Wert ±1 | R.kap.freiSGB2Jahr: 100 → 101 |
| 116 | Wert ±1 | R.kap.freiSGB2Jahr: 100 → 99 |
| 116 | Wert ×1,1 | R.kap.freiSGB2Jahr: 100 → 110 |
| 116 | Wert ±1 | R.kap.freiWGJahr: 100 → 101 |
| 116 | Wert ±1 | R.kap.freiWGJahr: 100 → 99 |
| 116 | Wert ×1,1 | R.kap.freiWGJahr: 100 → 110 |
| 127 | Wert ±1 | R.alg.bbg: 8450 → 8451 |
| 127 | Wert ±1 | R.alg.bbg: 8450 → 8449 |
| 127 | Wert ×1,1 | R.alg.bbg: 8450 → 9295 |
| 127 | Wert ×1,1 | R.alg.netto[0]: 0.6 → 0.66 |
| 127 | Wert ×1,1 | R.alg.netto[0]: 0.6 → 0.545455 |
| 127 | Wert ×1,1 | R.alg.netto[1]: 0.72 → 0.792 |
| 127 | Wert ×1,1 | R.alg.netto[1]: 0.72 → 0.654545 |
| 127 | Wert ×1,1 | R.alg.nettoKlein: 0.8 → 0.88 |
| 127 | Wert ×1,1 | R.alg.nettoKlein: 0.8 → 0.727273 |
| 127 | Wert ±1 | R.alg.kleinBis: 2000 → 2001 |
| 127 | Wert ±1 | R.alg.kleinBis: 2000 → 1999 |
| 127 | Wert ×1,1 | R.alg.kleinBis: 2000 → 2200 |
| 127 | Wert ×1,1 | R.alg.svPausch: 0.2 → 0.22 |
| 127 | Wert ±1 | R.alg.dauer[0][0]: 48 → 47 |
| 127 | Wert ±1 | R.alg.dauer[0][1]: 58 → 59 |
| 127 | Wert ±1 | R.alg.dauer[1][0]: 36 → 35 |
| 127 | Wert ±1 | R.alg.dauer[1][1]: 55 → 56 |
| 127 | Wert ±1 | R.alg.dauer[2][0]: 30 → 29 |
| 127 | Wert ±1 | R.alg.dauer[2][1]: 50 → 51 |
| 127 | Wert ±1 | R.alg.dauer[3][0]: 24 → 23 |
| 127 | Wert ±1 | R.alg.dauer[3][1]: 0 → 1 |
| 127 | Wert ±1 | R.alg.dauer[4][0]: 20 → 19 |
| 127 | Wert ±1 | R.alg.dauer[4][1]: 0 → 1 |
| 127 | Wert ±1 | R.alg.dauer[5][0]: 16 → 15 |
| 127 | Wert ±1 | R.alg.dauer[5][1]: 0 → 1 |
| 127 | Wert ±1 | R.alg.dauer[6][0]: 12 → 11 |
| 127 | Wert ±1 | R.alg.dauer[6][1]: 0 → 1 |
| 131 | Wert ×1,1 | R.krank.satz: 0.7 → 0.636364 |
| 131 | Wert ×1,1 | R.krank.nettoMax: 0.9 → 0.99 |
| 131 | Wert ×1,1 | R.krank.nettoMax: 0.9 → 0.818182 |
| 131 | Wert ×1,1 | R.krank.bbg: 5812.5 → 6393.75 |
| 131 | Wert ×1,1 | R.krank.bbg: 5812.5 → 5284.090909 |
| 131 | Wert ×1,1 | R.krank.abzug: 0.125 → 0.1375 |
| 133 | Wert ±1 | R.versPauschale: 30 → 31 |
| 133 | Wert ±1 | R.versPauschale: 30 → 29 |
| 135 | Wert ×1,1 | R.asylblg.lohnFrei: 0.25 → 0.275 |
| 135 | Wert ×1,1 | R.asylblg.lohnFrei: 0.25 → 0.227273 |
| 137 | Wert ±1 | R.elterngeldFrei: 300 → 301 |
| 137 | Wert ±1 | R.elterngeldFrei: 300 → 299 |
| 142 | Wert ±1 | R.wfbm.afoeg: 52 → 53 |
| 142 | Wert ±1 | R.wfbm.afoeg: 52 → 51 |
| 142 | Wert ×1,1 | R.wfbm.afoeg: 52 → 57 |
| 142 | Wert ±1 | R.wfbm.achtel: 1 → 2 |
| 142 | Wert ±1 | R.wfbm.achtel: 1 → 0 |
| 142 | Wert ±1 | R.wfbm.achtel: 8 → 9 |
| 142 | Wert ±1 | R.wfbm.achtel: 8 → 7 |
| 142 | Wert ×1,1 | R.wfbm.rest: 0.5 → 0.55 |
| 142 | Wert ×1,1 | R.wfbm.rest: 0.5 → 0.454545 |
| 142 | Wert ×1,1 | R.gsaArbeit.quote: 0.3 → 0.33 |
| 145 | Wert ±1 | R.offen.essen: 90 → 91 |
| 145 | Wert ±1 | R.offen.essen: 90 → 89 |
| 145 | Wert ×1,1 | R.offen.essen: 90 → 99 |
| 145 | Wert ±1 | R.offen.elternKdu: 300 → 301 |
| 145 | Wert ±1 | R.offen.elternKdu: 300 → 299 |
| 145 | Wert ×1,1 | R.offen.elternKdu: 300 → 330 |
| 145 | Wert ±1 | R.offen.heimKdu: 700 → 701 |
| 145 | Wert ±1 | R.offen.heimKdu: 700 → 699 |
| 145 | Wert ×1,1 | R.offen.heimKdu: 700 → 770 |
| 151 | Wert ±1 | R.essenTag.2026: 137 → 138 |
| 151 | Wert ±1 | R.essenTag.2026: 137 → 136 |
| 151 | Wert ×1,1 | R.essenTag.2026: 137 → 151 |
| 151 | Wert ±1 | R.essenTag.2026: 30 → 31 |
| 151 | Wert ±1 | R.essenTag.2026: 30 → 29 |
| 151 | Wert ×1,1 | R.essenTag.2026: 30 → 33 |
| 151 | Wert ±1 | R.essenTag.2027: 141 → 142 |
| 151 | Wert ±1 | R.essenTag.2027: 141 → 140 |
| 151 | Wert ×1,1 | R.essenTag.2027: 141 → 155 |
| 151 | Wert ±1 | R.essenTag.2027: 30 → 31 |
| 151 | Wert ±1 | R.essenTag.2027: 30 → 29 |
| 151 | Wert ×1,1 | R.essenTag.2027: 30 → 33 |
| 153 | Wert ×1,1 | R.mehr.aeMax: 0.6 → 0.66 |
| 153 | Wert ×1,1 | R.mehr.aeMax: 0.6 → 0.545455 |
| 153 | Wert ×1,1 | R.mehr.teilhabe: 0.35 → 0.385 |
| 153 | Wert ×1,1 | R.mehr.teilhabe: 0.35 → 0.318182 |
| 153 | Wert ×1,1 | R.mehr.schwanger: 0.17 → 0.187 |
| 153 | Wert ×1,1 | R.mehr.schwanger: 0.17 → 0.154545 |
| 153 | Wert ×1,1 | R.mehr.ernaehrung: 0.2 → 0.22 |
| 153 | Wert ×1,1 | R.mehr.ernaehrung: 0.2 → 0.181818 |
| 155 | Wert ×1,1 | R.mehr.ww.erw: 0.023 → 0.0253 |
| 155 | Wert ×1,1 | R.mehr.ww.erw: 0.023 → 0.020909 |
| 155 | Wert ×1,1 | R.mehr.ww.kind14: 0.014 → 0.0154 |
| 155 | Wert ×1,1 | R.mehr.ww.kind14: 0.014 → 0.012727 |
| 155 | Wert ×1,1 | R.mehr.ww.kind: 0.012 → 0.0132 |
| 155 | Wert ×1,1 | R.mehr.ww.kind: 0.012 → 0.010909 |
| 155 | Wert ×1,1 | R.mehr.ww.kind0: 0.008 → 0.0088 |
| 155 | Wert ×1,1 | R.mehr.ww.kind0: 0.008 → 0.007273 |
| 163 | Wert ±1 | R.pflegeHeim.2: 805 → 806 |
| 163 | Wert ±1 | R.pflegeHeim.2: 805 → 804 |
| 163 | Wert ×1,1 | R.pflegeHeim.2: 805 → 886 |
| 163 | Wert ±1 | R.pflegeHeim.5: 2096 → 2097 |
| 163 | Wert ±1 | R.pflegeHeim.5: 2096 → 2095 |
| 163 | Wert ×1,1 | R.pflegeHeim.5: 2096 → 2306 |
| 163 | Wert ±1 | R.pflegeHeimZuschlag[0]: 15 → 16 |
| 163 | Wert ±1 | R.pflegeHeimZuschlag[0]: 15 → 14 |
| 163 | Wert ×1,1 | R.pflegeHeimZuschlag[0]: 15 → 17 |
| 163 | Wert ±1 | R.pflegeHeimZuschlag[1]: 30 → 31 |
| 163 | Wert ±1 | R.pflegeHeimZuschlag[1]: 30 → 29 |
| 163 | Wert ×1,1 | R.pflegeHeimZuschlag[1]: 30 → 33 |
| 163 | Wert ±1 | R.pflegeHeimZuschlag[2]: 50 → 51 |
| 163 | Wert ±1 | R.pflegeHeimZuschlag[2]: 50 → 49 |
| 163 | Wert ×1,1 | R.pflegeHeimZuschlag[2]: 50 → 55 |
| 163 | Wert ±1 | R.pflegeHeimZuschlag[3]: 75 → 76 |
| 163 | Wert ±1 | R.pflegeHeimZuschlag[3]: 75 → 74 |
| 163 | Wert ×1,1 | R.pflegeHeimZuschlag[3]: 75 → 83 |
| 163 | Wert ±1 | R.pflege43a.quote: 15 → 16 |
| 163 | Wert ±1 | R.pflege43a.quote: 15 → 14 |
| 163 | Wert ×1,1 | R.pflege43a.quote: 15 → 17 |
| 167 | Wert ±1 | R.pflegePausch.H: 1800 → 1801 |
| 167 | Wert ±1 | R.pflegePausch.H: 1800 → 1799 |
| 167 | Wert ×1,1 | R.pflegePausch.H: 1800 → 1980 |
| 171 | Wert ±1 | R.schonUnterhalten: 500 → 501 |
| 171 | Wert ±1 | R.schonUnterhalten: 500 → 499 |
| 171 | Wert ×1,1 | R.schonUnterhalten: 500 → 550 |
| 174 | Wert ×1,1 | R.srente.abschlag: 10.8 → 11.88 |
| 174 | Wert ×1,1 | R.srente.abschlag: 10.8 → 9.818182 |
| 200 | Wert ×1,1 | R.eg.bonus: 0.1 → 0.11 |
| 200 | Wert ×1,1 | R.eg.bonus: 0.1 → 0.090909 |
| 200 | Wert ±1 | R.eg.grenzeUnten: 1000 → 1001 |
| 200 | Wert ±1 | R.eg.grenzeOben: 1200 → 1199 |
| 200 | Wert ±1 | R.eg.einkommenGrenze: 175000 → 175001 |
| 200 | Wert ±1 | R.eg.einkommenGrenze: 175000 → 174999 |
| 200 | Wert ×1,1 | R.eg.einkommenGrenze: 175000 → 192500 |
| 200 | Wert ×1,1 | R.eg.svPausch: 0.09 → 0.099 |
| 200 | Wert ×1,1 | R.eg.svPausch: 0.09 → 0.081818 |
| 200 | Wert ×1,1 | R.eg.svPausch: 0.10 → 0.11 |
| 200 | Wert ×1,1 | R.eg.svPausch: 0.10 → 0.090909 |
| 200 | Wert ×1,1 | R.eg.svPausch: 0.02 → 0.022 |
| 200 | Wert ×1,1 | R.eg.svPausch: 0.02 → 0.018182 |
| 205 | Wert ×1,1 | R.barbetragQuote: 0.27 → 0.297 |
| 205 | Wert ×1,1 | R.barbetragQuote: 0.27 → 0.245455 |
| 208 | Wert ±1 | R.pflegeHmZuzahl.quote: 10 → 11 |
| 208 | Wert ±1 | R.pflegeHmZuzahl.quote: 10 → 9 |
| 208 | Wert ×1,1 | R.pflegeHmZuzahl.quote: 10 → 11 |
| 208 | Wert ±1 | R.pflegeHmZuzahl.max: 25 → 26 |
| 208 | Wert ±1 | R.pflegeHmZuzahl.max: 25 → 24 |
| 208 | Wert ×1,1 | R.pflegeHmZuzahl.max: 25 → 28 |
| 211 | Wert ±1 | R.sgb2Eigentum.haus: 140 → 141 |
| 211 | Wert ±1 | R.sgb2Eigentum.haus: 140 → 139 |
| 211 | Wert ×1,1 | R.sgb2Eigentum.haus: 140 → 154 |
| 211 | Wert ±1 | R.sgb2Eigentum.wohnung: 130 → 131 |
| 211 | Wert ±1 | R.sgb2Eigentum.wohnung: 130 → 129 |
| 211 | Wert ×1,1 | R.sgb2Eigentum.wohnung: 130 → 143 |
| 211 | Wert ±1 | R.sgb2Eigentum.personen: 4 → 5 |
| 211 | Wert ±1 | R.sgb2Eigentum.personen: 4 → 3 |
| 211 | Wert ±1 | R.sgb2Eigentum.je: 20 → 21 |
| 211 | Wert ±1 | R.sgb2Eigentum.je: 20 → 19 |
| 211 | Wert ×1,1 | R.sgb2Eigentum.je: 20 → 22 |
| 243 | Wert ±1 | R.landBlind.nw.alter: 60 → 61 |
| 243 | Wert ±1 | R.landBlind.nw.alter: 60 → 59 |
| 252 | Wert ±1 | R.mutter.vor: 6 → 7 |
| 252 | Wert ±1 | R.mutter.vor: 6 → 5 |
| 252 | Wert ±1 | R.mutter.nach: 8 → 9 |
| 252 | Wert ±1 | R.mutter.nach: 8 → 7 |
| 252 | Wert ±1 | R.mutter.nachLang: 12 → 13 |
| 252 | Wert ±1 | R.mutter.nachLang: 12 → 11 |
| 252 | Wert ×1,1 | R.mutter.nachLang: 12 → 13 |
| 256 | Wert ±1 | R.kkg.2027.tage: 10 → 11 |
| 256 | Wert ±1 | R.kkg.2027.tage: 10 → 9 |
| 256 | Wert ×1,1 | R.kkg.2027.tage: 10 → 11 |
| 256 | Wert ±1 | R.kkg.2027.max: 25 → 26 |
| 256 | Wert ±1 | R.kkg.2027.max: 25 → 24 |
| 256 | Wert ×1,1 | R.kkg.2027.max: 25 → 28 |
| 256 | Wert ±1 | R.kkg.satz: 90 → 91 |
| 256 | Wert ±1 | R.kkg.satz: 90 → 89 |
| 256 | Wert ×1,1 | R.kkg.satz: 90 → 99 |
| 259 | Wert ±1 | R.famgeld.betrag: 250 → 251 |
| 259 | Wert ±1 | R.famgeld.betrag: 250 → 249 |
| 259 | Wert ×1,1 | R.famgeld.betrag: 250 → 275 |
| 259 | Wert ±1 | R.famgeld.ab3: 300 → 301 |
| 259 | Wert ±1 | R.famgeld.ab3: 300 → 299 |
| 259 | Wert ×1,1 | R.famgeld.ab3: 300 → 330 |
| 259 | Wert ±1 | R.famgeld.krippe: 100 → 101 |
| 259 | Wert ±1 | R.famgeld.krippe: 100 → 99 |
| 259 | Wert ×1,1 | R.famgeld.krippe: 100 → 110 |
| 264 | Wert ±1 | R.lerzg.k1: 150 → 151 |
| 264 | Wert ±1 | R.lerzg.k1: 150 → 149 |
| 264 | Wert ×1,1 | R.lerzg.k1: 150 → 165 |
| 264 | Wert ±1 | R.lerzg.k2: 200 → 201 |
| 264 | Wert ±1 | R.lerzg.k2: 200 → 199 |
| 264 | Wert ×1,1 | R.lerzg.k2: 200 → 220 |
| 264 | Wert ±1 | R.lerzg.k3: 300 → 301 |
| 264 | Wert ±1 | R.lerzg.k3: 300 → 299 |
| 264 | Wert ×1,1 | R.lerzg.k3: 300 → 330 |
| 266 | Wert ±1 | R.wbsBund.ein: 12000 → 12001 |
| 266 | Wert ±1 | R.wbsBund.ein: 12000 → 11999 |
| 266 | Wert ×1,1 | R.wbsBund.ein: 12000 → 13200 |
| 266 | Wert ±1 | R.wbsBund.zwei: 18000 → 18001 |
| 266 | Wert ±1 | R.wbsBund.zwei: 18000 → 17999 |
| 266 | Wert ×1,1 | R.wbsBund.zwei: 18000 → 19800 |
| 266 | Wert ±1 | R.wbsBund.weitere: 4100 → 4101 |
| 266 | Wert ±1 | R.wbsBund.weitere: 4100 → 4099 |
| 266 | Wert ×1,1 | R.wbsBund.weitere: 4100 → 4510 |
| 266 | Wert ±1 | R.wbsBund.kind: 500 → 501 |
| 266 | Wert ±1 | R.wbsBund.kind: 500 → 499 |
| 266 | Wert ×1,1 | R.wbsBund.kind: 500 → 550 |
| 302 | Wert ±1 | R.wbsLand.BW.hoch: 0 → 1 |
| 304 | Wert ±1 | R.wbsLand.BB.hoch: 0 → 1 |
| 307 | Wert ±1 | R.wbsLand.HE.hoch: 0 → 1 |
| 309 | Wert ±1 | R.wbsLand.NI.hoch: 0 → 1 |
| 311 | Wert ×1,1 | R.wbsLand.RP.hoch: 1.6 → 1.76 |
| 311 | Wert ×1,1 | R.wbsLand.RP.hoch: 1.6 → 1.454545 |
| 313 | Wert ±1 | R.wbsLand.SL.hoch: 0 → 1 |
| 315 | Wert ×1,1 | R.wbsLand.ST.hoch: 1.2 → 1.32 |
| 315 | Wert ×1,1 | R.wbsLand.ST.hoch: 1.2 → 1.090909 |
| 326 | Wert ×1,1 | R.wbsStufen.RP[1][1]: 1.6 → 1.76 |
| 326 | Wert ×1,1 | R.wbsStufen.RP[1][1]: 1.6 → 1.454545 |
| 329 | Wert ×1,1 | R.wbsStufen.ST[1][1]: 1.2 → 1.32 |
| 329 | Wert ×1,1 | R.wbsStufen.ST[1][1]: 1.2 → 1.090909 |
| 334 | Wert ±1 | R.wgKindFrei: 100 → 101 |
| 334 | Wert ±1 | R.wgKindFrei: 100 → 99 |
| 336 | Wert ±1 | R.wgWerbung.lohn: 1230 → 1231 |
| 336 | Wert ±1 | R.wgWerbung.lohn: 1230 → 1229 |
| 336 | Wert ±1 | R.wgWerbung.rente: 102 → 103 |
| 336 | Wert ±1 | R.wgWerbung.rente: 102 → 101 |
| 340 | Wert ×1,1 | R.wgAbzug.lohn[0]: 0.1 → 0.11 |
| 340 | Wert ×1,1 | R.wgAbzug.lohn[0]: 0.1 → 0.090909 |
| 340 | Wert ×1,1 | R.wgAbzug.kg[0]: 0.1 → 0.11 |
| 340 | Wert ×1,1 | R.wgAbzug.kg[0]: 0.1 → 0.090909 |
| 340 | Wert ×1,1 | R.wgAbzug.kg[1]: 0.2 → 0.22 |
| 340 | Wert ×1,1 | R.wgAbzug.kg[1]: 0.2 → 0.181818 |
| 340 | Wert ±1 | R.wgAbzug.alg[0]: 0 → 1 |
| 340 | Wert ±1 | R.wgAbzug.alg[1]: 0 → 1 |
| 340 | Wert ±1 | R.wgAbzug.wfbm[0]: 0 → 1 |
| 340 | Wert ×1,1 | R.wgAbzug.wfbm[1]: 0.1 → 0.11 |
| 340 | Wert ×1,1 | R.wgAbzug.wfbm[1]: 0.1 → 0.090909 |
| 340 | Wert ±1 | R.wgAbzug.unt[0]: 0 → 1 |
| 340 | Wert ×1,1 | R.wgAbzug.unt[1]: 0.2 → 0.22 |
| 340 | Wert ×1,1 | R.wgAbzug.unt[1]: 0.2 → 0.181818 |
| 340 | Wert ±1 | R.wgAbzug.ohne[0]: 0 → 1 |
| 340 | Wert ±1 | R.wgAbzug.ohne[1]: 0 → 1 |
| 346 | Wert ±1 | R.wgAbzugAuszahlung.lohn[0]: 0 → 1 |
| 346 | Wert ×1,1 | R.wgAbzugAuszahlung.lohn[1]: 0.12 → 0.132 |
| 346 | Wert ×1,1 | R.wgAbzugAuszahlung.lohn[1]: 0.12 → 0.109091 |
| 346 | Wert ×1,1 | R.wgAbzugAuszahlung.rente[1]: 0.09 → 0.099 |
| 346 | Wert ×1,1 | R.wgAbzugAuszahlung.rente[1]: 0.09 → 0.081818 |
| 346 | Wert ±1 | R.wgAbzugAuszahlung.kg[0]: 0 → 1 |
| 346 | Wert ×1,1 | R.wgAbzugAuszahlung.kg[1]: 0.06 → 0.066 |
| 346 | Wert ×1,1 | R.wgAbzugAuszahlung.kg[1]: 0.06 → 0.054545 |
| 346 | Wert ±1 | R.wgAbzugAuszahlung.alg[0]: 0 → 1 |
| 346 | Wert ±1 | R.wgAbzugAuszahlung.alg[1]: 0 → 1 |
| 346 | Wert ±1 | R.wgAbzugAuszahlung.eg[0]: 0 → 1 |
| 346 | Wert ±1 | R.wgAbzugAuszahlung.eg[1]: 0 → 1 |
| 346 | Wert ±1 | R.wgAbzugAuszahlung.wfbm[0]: 0 → 1 |
| 346 | Wert ×1,1 | R.wgAbzugAuszahlung.wfbm[1]: 0.05 → 0.055 |
| 346 | Wert ×1,1 | R.wgAbzugAuszahlung.wfbm[1]: 0.05 → 0.045455 |
| 346 | Wert ±1 | R.wgAbzugAuszahlung.unt[0]: 0 → 1 |
| 346 | Wert ×1,1 | R.wgAbzugAuszahlung.unt[1]: 0.2 → 0.22 |
| 346 | Wert ×1,1 | R.wgAbzugAuszahlung.unt[1]: 0.2 → 0.181818 |
| 346 | Wert ±1 | R.wgAbzugAuszahlung.ohne[0]: 0 → 1 |
| 346 | Wert ±1 | R.wgAbzugAuszahlung.ohne[1]: 0 → 1 |
| 348 | Wert ±1 | R.grundrente.sockel: 100 → 101 |
| 348 | Wert ±1 | R.grundrente.sockel: 100 → 99 |
| 351 | Wert ±1 | R.vorsorge.sockel: 100 → 101 |
| 351 | Wert ±1 | R.vorsorge.sockel: 100 → 99 |
| 351 | Wert ×1,1 | R.vorsorge.quote: 0.3 → 0.272727 |
| 351 | Wert ×1,1 | R.vorsorge.max: 0.5 → 0.55 |
| 351 | Wert ×1,1 | R.vorsorge.max: 0.5 → 0.454545 |
| 353 | Wert ±1 | R.rag.1956: 10 → 11 |
| 353 | Wert ×1,1 | R.rag.1956: 10 → 11 |
| 353 | Wert ±1 | R.rag.1957: 11 → 12 |
| 353 | Wert ×1,1 | R.rag.1957: 11 → 12 |
| 353 | Wert ±1 | R.rag.1958: 12 → 13 |
| 353 | Wert ×1,1 | R.rag.1958: 12 → 13 |
| 353 | Wert ±1 | R.rag.1959: 14 → 15 |
| 353 | Wert ×1,1 | R.rag.1959: 14 → 15 |
| 353 | Wert ±1 | R.rag.1960: 16 → 17 |
| 353 | Wert ±1 | R.rag.1960: 16 → 15 |
| 353 | Wert ×1,1 | R.rag.1960: 16 → 18 |
| 353 | Wert ±1 | R.rag.1962: 20 → 21 |
| 353 | Wert ±1 | R.rag.1962: 20 → 19 |
| 353 | Wert ×1,1 | R.rag.1962: 20 → 22 |
| 358 | Wert ×1,1 | R.uvg.wk: 102.5 → 112.75 |
| 358 | Wert ×1,1 | R.uvg.wk: 102.5 → 93.181818 |
| 358 | Wert ±1 | R.uvg.azubi: 100 → 101 |
| 358 | Wert ±1 | R.uvg.azubi: 100 → 99 |
| 358 | Wert ×1,1 | R.uvg.azubi: 100 → 110 |
| 358 | Wert ×1,1 | R.uvg.haelfte: 0.5 → 0.55 |
| 358 | Wert ×1,1 | R.uvg.haelfte: 0.5 → 0.454545 |
| 361 | Wert ±1 | R.uzWG.kind: 250 → 251 |
| 361 | Wert ±1 | R.uzWG.ex: 500 → 501 |
| 361 | Wert ±1 | R.uzWG.ex: 500 → 499 |
| 364 | Wert ±1 | R.autoPruefen: 15000 → 15001 |
| 364 | Wert ±1 | R.autoPruefen: 15000 → 14999 |
| 364 | Wert ×1,1 | R.autoPruefen: 15000 → 16500 |
| 387 | Wert ±1 | R.bafoeg.freiAllein: 1690 → 1691 |
| 387 | Wert ±1 | R.bafoeg.freiAllein: 1690 → 1689 |
| 387 | Wert ×1,1 | R.bafoeg.freiAllein: 1690 → 1859 |
| 387 | Wert ±1 | R.bafoeg.freiPaar: 2540 → 2541 |
| 387 | Wert ±1 | R.bafoeg.freiPaar: 2540 → 2539 |
| 387 | Wert ×1,1 | R.bafoeg.freiPaar: 2540 → 2794 |
| 387 | Wert ±1 | R.bafoeg.jeKind: 770 → 771 |
| 387 | Wert ±1 | R.bafoeg.jeKind: 770 → 769 |
| 387 | Wert ×1,1 | R.bafoeg.jeKind: 770 → 847 |
| 387 | Wert ×1,1 | R.bafoeg.anrechFrei: 0.5 → 0.55 |
| 387 | Wert ×1,1 | R.bafoeg.anrechFrei: 0.5 → 0.454545 |
| 387 | Wert ×1,1 | R.bafoeg.anrechFreiKind: 0.05 → 0.055 |
| 387 | Wert ×1,1 | R.bafoeg.anrechFreiKind: 0.05 → 0.045455 |
| 387 | Wert ±1 | R.bafoeg.bedarfMax: 1088 → 1089 |
| 387 | Wert ±1 | R.bafoeg.bedarfMax: 1088 → 1087 |
| 387 | Wert ×1,1 | R.bafoeg.bedarfMax: 1088 → 1197 |
| 387 | Wert ±1 | R.bafoeg.vermBis29: 15000 → 15001 |
| 387 | Wert ±1 | R.bafoeg.vermBis29: 15000 → 14999 |
| 387 | Wert ±1 | R.bafoeg.vermAb30: 45000 → 45001 |
| 387 | Wert ±1 | R.bafoeg.vermAb30: 45000 → 44999 |
| 387 | Wert ×1,1 | R.bafoeg.vermAb30: 45000 → 49500 |
| 387 | Wert ±1 | R.bafoeg.vermJePerson: 2300 → 2301 |
| 387 | Wert ±1 | R.bafoeg.vermJePerson: 2300 → 2299 |
| 387 | Wert ×1,1 | R.bafoeg.vermJePerson: 2300 → 2530 |
| 387 | Wert ±1 | R.bafoeg.kindZuschlag: 160 → 161 |
| 387 | Wert ±1 | R.bafoeg.kindZuschlag: 160 → 159 |
| 387 | Wert ×1,1 | R.bafoeg.kindZuschlag: 160 → 176 |
| 387 | Wert ±1 | R.bafoeg.minZahlung: 10 → 11 |
| 387 | Wert ±1 | R.bafoeg.minZahlung: 10 → 9 |
| 387 | Wert ×1,1 | R.bafoeg.minZahlung: 10 → 11 |
| 388 | Wert ±1 | R.bafoeg.grund: 475 → 476 |
| 388 | Wert ±1 | R.bafoeg.grund: 475 → 474 |
| 388 | Wert ±1 | R.bafoeg.wohnEltern: 59 → 60 |
| 388 | Wert ±1 | R.bafoeg.wohnEltern: 59 → 58 |
| 388 | Wert ×1,1 | R.bafoeg.wohnEltern: 59 → 65 |
| 388 | Wert ±1 | R.bafoeg.wohnAus: 380 → 381 |
| 388 | Wert ±1 | R.bafoeg.wohnAus: 380 → 379 |
| 388 | Wert ±1 | R.bafoeg.kvStud: 137 → 138 |
| 388 | Wert ±1 | R.bafoeg.kvStud: 137 → 136 |
| 388 | Wert ±1 | R.bafoeg.kvAb30: 233 → 234 |
| 388 | Wert ±1 | R.bafoeg.kvAb30: 233 → 232 |
| 388 | Wert ×1,1 | R.bafoeg.kvAb30: 233 → 256 |
| 388 | Wert ±1 | R.bafoeg.wkJahr: 1230 → 1231 |
| 388 | Wert ±1 | R.bafoeg.wkJahr: 1230 → 1229 |
| 388 | Wert ×1,1 | R.bafoeg.wkJahr: 1230 → 1353 |
| 388 | Wert ×1,1 | R.bafoeg.pausch: 0.223 → 0.2453 |
| 388 | Wert ×1,1 | R.bafoeg.pausch: 0.223 → 0.202727 |
| 388 | Wert ±1 | R.bafoeg.pauschMaxJahr: 17200 → 17201 |
| 388 | Wert ±1 | R.bafoeg.pauschMaxJahr: 17200 → 17199 |
| 388 | Wert ×1,1 | R.bafoeg.pauschMaxJahr: 17200 → 18920 |
| 388 | Wert ±1 | R.bafoeg.freiEigen: 389 → 390 |
| 388 | Wert ±1 | R.bafoeg.freiEigen: 389 → 388 |
| 388 | Wert ×1,1 | R.bafoeg.freiEigen: 389 → 428 |
| 388 | Wert ±1 | R.bafoeg.freiEigenPartner: 850 → 851 |
| 388 | Wert ±1 | R.bafoeg.freiEigenPartner: 850 → 849 |
| 388 | Wert ×1,1 | R.bafoeg.freiEigenPartner: 850 → 935 |
| 402 | Wert ±1 | R.pflegeUnterst.wohngruppe: 224 → 225 |
| 402 | Wert ±1 | R.pflegeUnterst.wohngruppe: 224 → 223 |
| 402 | Wert ×1,1 | R.pflegeUnterst.wohngruppe: 224 → 246 |
| 407 | Wert ±1 | R.beh.grundfreibetrag: 12348 → 12349 |
| 407 | Wert ±1 | R.beh.grundfreibetrag: 12348 → 12347 |
| 407 | Wert ×1,1 | R.beh.grundfreibetrag: 12348 → 13583 |
| 408 | Wert ×1,1 | R.beh.blind.kuerzBlind: 159.62 → 175.582 |
| 408 | Wert ×1,1 | R.beh.blind.kuerzBlind: 159.62 → 145.109091 |
| 408 | Wert ×1,1 | R.beh.blind.kuerzHoch: 159.62 → 175.582 |
| 408 | Wert ×1,1 | R.beh.blind.kuerzHoch: 159.62 → 145.109091 |
| 409 | Wert ±1 | R.beh.verbrauch: 42 → 43 |
| 409 | Wert ±1 | R.beh.verbrauch: 42 → 41 |
| 409 | Wert ×1,1 | R.beh.verbrauch: 42 → 46 |
| 409 | Wert ±1 | R.beh.wohnumfeld: 4180 → 4181 |
| 409 | Wert ±1 | R.beh.wohnumfeld: 4180 → 4179 |
| 409 | Wert ×1,1 | R.beh.wohnumfeld: 4180 → 4598 |
| 410 | Wert ±1 | R.beh.budgetProzent: 75 → 76 |
| 410 | Wert ±1 | R.beh.budgetProzent: 75 → 74 |
| 410 | Wert ×1,1 | R.beh.budgetProzent: 75 → 83 |
| 410 | Wert ±1 | R.beh.zusatzurlaub: 5 → 6 |
| 410 | Wert ±1 | R.beh.zusatzurlaub: 5 → 4 |
| 414 | Wert ±1 | R.wbs.maxEin: 28300 → 28301 |
| 414 | Wert ±1 | R.wbs.maxEin: 28300 → 28299 |
| 414 | Wert ±1 | R.wbs.maxZwei: 43200 → 43201 |
| 414 | Wert ±1 | R.wbs.maxZwei: 43200 → 43199 |
| 414 | Wert ×1,1 | R.wbs.maxZwei: 43200 → 47520 |
| 414 | Wert ±1 | R.wbs.maxWeitere: 10700 → 10701 |
| 414 | Wert ±1 | R.wbs.maxWeitere: 10700 → 10699 |
| 414 | Wert ×1,1 | R.wbs.maxWeitere: 10700 → 11770 |
| 414 | Wert ±1 | R.wbs.maxKind: 3200 → 3201 |
| 414 | Wert ±1 | R.wbs.maxKind: 3200 → 3199 |
| 414 | Wert ×1,1 | R.wbs.maxKind: 3200 → 3520 |
| 417 | Wert ±1 | R.wbs.schwerbFreiHoch: 4500 → 4501 |
| 417 | Wert ±1 | R.wbs.schwerbFreiHoch: 4500 → 4499 |
| 417 | Wert ×1,1 | R.wbs.schwerbFreiHoch: 4500 → 4950 |
| 417 | Wert ±1 | R.wbs.schwerbFreiPflege: 2100 → 2101 |
| 417 | Wert ±1 | R.wbs.schwerbFreiPflege: 2100 → 2099 |
| 417 | Wert ×1,1 | R.wbs.schwerbFreiPflege: 2100 → 2310 |
| 425 | Wert ±1 | R.wbs.byFreiGdb: 4000 → 4001 |
| 425 | Wert ±1 | R.wbs.byFreiGdb: 4000 → 3999 |
| 425 | Wert ×1,1 | R.wbs.byFreiGdb: 4000 → 4400 |
| 425 | Wert ±1 | R.wbs.byUntPerson: 4000 → 4001 |
| 425 | Wert ±1 | R.wbs.byUntPerson: 4000 → 3999 |
| 425 | Wert ×1,1 | R.wbs.byUntPerson: 4000 → 4400 |
| 425 | Wert ±1 | R.wbs.byUntEx: 6000 → 6001 |
| 425 | Wert ±1 | R.wbs.byUntEx: 6000 → 5999 |
| 425 | Wert ×1,1 | R.wbs.byUntEx: 6000 → 6600 |
| 462 | Vergleich | wgHoechst: >= → > in „let st = (Array.isArray(o.stufen) ? o.stufen : []).map(Number).filter((x) => Number.isInteger(x) && x >= 1 && “ |
| 462 | Vergleich | wgHoechst: <= → < in „let st = (Array.isArray(o.stufen) ? o.stufen : []).map(Number).filter((x) => Number.isInteger(x) && x >= 1 && “ |
| 465 | Vergleich | wgHoechst: <= → < in „const klima = n <= 5 ? KLIMA[n - 1] : KLIMA[4] + (n - 5) * KLIMA_WEITER;“ |
| 466 | Vergleich | wgHoechst: > → >= in „const warm = Number(o.warm) > 0 ? Number(o.warm) : 0;“ |
| 467 | Vergleich | wgHoechst: > → >= in „const heiz = Number(o.heiz) > 0 && Number(o.heiz) < warm ? Number(o.heiz) : 0; // wie derive(): nur gültig, we“ |
| 467 | Vergleich | wgHoechst: < → <= in „const heiz = Number(o.heiz) > 0 && Number(o.heiz) < warm ? Number(o.heiz) : 0; // wie derive(): nur gültig, we“ |
| 470 | Vergleich | wgHoechst: > → >= in „let vergleich = kalt > bis ? 'drueber' : kalt <= von ? 'drunter' : 'moeglich';“ |
| 470 | Vergleich | wgHoechst: <= → < in „let vergleich = kalt > bis ? 'drueber' : kalt <= von ? 'drunter' : 'moeglich';“ |
| 471 | Vergleich | wgHoechst: <= → < in „if (sv === sb && geschaetzt && Math.abs(kalt - von) <= 0.1 * von) vergleich = 'nah'; // ±10 % um die Grenze (G“ |
| 505 | Vergleich | wgUeber12: > → >= in „return k > 0 && wg > 0 ? Math.min(wg + WG_MEHR_UEBER12 * k, M) : wg;“ |
| 505 | Vergleich | wgUeber12: > → >= in „return k > 0 && wg > 0 ? Math.min(wg + WG_MEHR_UEBER12 * k, M) : wg;“ |
| 513 | Vergleich | wgMiete: > → >= in „if (!(warm > 0)) return cap + heiz;“ |
| 514 | Vergleich | wgMiete: < → <= in „const kalt = Math.max(0, warm - (heizIst > 0 && heizIst < warm ? heizIst : heiz));“ |
| 523 | Vergleich | ?: <= → < in „for (let st = 1; st <= 7; st++) { WG[st] = []; for (let n = 1; n <= 12; n++) WG[st].push(limits(st, n)); }“ |
| 523 | Vergleich | ?: <= → < in „for (let st = 1; st <= 7; st++) { WG[st] = []; for (let n = 1; n <= 12; n++) WG[st].push(limits(st, n)); }“ |
| 554 | Vergleich | sv27: >= → > in „const sv27 = (heute) => heute >= 2027 && R.svrg2027.verkuendet === true;“ |
| 556 | Vergleich | est27: >= → > in „const est27 = (heute) => Number(heute) >= 2027 && R.estr2027.verkuendet === true;“ |
| 567 | Vergleich | lohnParam: >= → > in „const L = R.lohn, j27 = heute >= 2027, s27 = sv27(heute);“ |
| 574 | Vergleich | tarif: < → <= in „if (X < P.gfb + 1) st = 0;“ |
| 575 | Vergleich | tarif: < → <= in „else if (X < P.z2) { const y = ab6((X - P.gfb) / 10000); st = ab0((y * P.a2 + 1400) * y); }“ |
| 576 | Vergleich | tarif: < → <= in „else if (X < P.z3) { const y = ab6((X - (P.z2 - 1)) / 10000); st = ab0((y * P.a3 + 2397) * y + P.c3); }“ |
| 577 | Vergleich | tarif: < → <= in „else if (X < P.z4) st = ab0(X * 0.42 - P.c4);“ |
| 587 | Vergleich | st56: > → >= in „if (ZZX > P.w2) {“ |
| 589 | Vergleich | st56: > → >= in „if (ZZX > P.w3) { st = ab0(st + (P.w3 - P.w2) * 0.42); st = ab0(st + (ZZX - P.w3) * 0.45); }“ |
| 594 | Vergleich | st56: > → >= in „if (ZZX > P.w1) { const vergl = st; const hoch = ab0(up(P.w1) + (ZZX - P.w1) * 0.42); st = Math.min(hoch, verg“ |
| 616 | Vergleich | lohnsteuerMonat: < → <= in „if (stkl < 6 && ZRE4J > 0) anp = ZRE4J < 1230 ? auf0(ZRE4J) : 1230;“ |
| 616 | Vergleich | lohnsteuerMonat: > → >= in „if (stkl < 6 && ZRE4J > 0) anp = ZRE4J < 1230 ? auf0(ZRE4J) : 1230;“ |
| 616 | Vergleich | lohnsteuerMonat: < → <= in „if (stkl < 6 && ZRE4J > 0) anp = ZRE4J < 1230 ? auf0(ZRE4J) : 1230;“ |
| 617 | Vergleich | lohnsteuerMonat: < → <= in „const sap = stkl < 6 ? 36 : 0, efa = stkl === 2 ? 4260 : 0, kztab = stkl === 3 ? 2 : 1;“ |
| 621 | Vergleich | jahresSteuer: < → <= in „if (zve < 1) zve = 0;“ |
| 623 | Vergleich | jahresSteuer: < → <= in „return stkl < 5 ? tarif(X, P) * kztab : st56(X, P);“ |
| 633 | Vergleich | lohnsteuerMonat: > → >= in „if (jbmg > frei) {“ |
| 649 | Vergleich | svMonat: <= → < in „const be = brutto <= P.uebergang && !o.ohneUebergang ? P.uebergang / (P.uebergang - P.minijob) * (brutto - P.m“ |
| 659 | Vergleich | nettoLohn: <= → < in „const t = brutto <= P.minijob ? { lst: 0, soli: 0, kist: 0 } : lohnsteuerMonat(brutto, o);“ |
| 677 | Vergleich | bruttoAusNettoRente: > → >= in „o = Object.assign({}, o, { kinderlos: !((o && o.kinder) > 0) });“ |
| 679 | Vergleich | bruttoAusNettoRente: < → <= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoRente(m, o) < netto) lo = m;“ |
| 679 | Vergleich | bruttoAusNettoRente: > → >= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoRente(m, o) < netto) lo = m;“ |
| 679 | Vergleich | bruttoAusNettoRente: < → <= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoRente(m, o) < netto) lo = m;“ |
| 687 | Vergleich | bruttoAusNetto: <= → < in „if (netto <= P.minijob) return netto;“ |
| 689 | Vergleich | bruttoAusNetto: < → <= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoLohn(m, o).netto < netto) lo“ |
| 689 | Vergleich | bruttoAusNetto: > → >= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoLohn(m, o).netto < netto) lo“ |
| 689 | Vergleich | bruttoAusNetto: < → <= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoLohn(m, o).netto < netto) lo“ |
| 699 | Vergleich | lohnAnnahmen: > → >= in „const stkl = h.adults === 2 ? (h.zweiVerdiener ? 4 : (wer === 2 ? 5 : 3)) : kinder > 0 && !h.hhAndere ? 2 : 1;“ |
| 708 | Vergleich | schaetzNetto: > → >= in „const zwei = adults === 2 && teile.every((x) => x[0] === 'lohn' && x[1] > 0);“ |
| 714 | Vergleich | schaetzNetto: >= → > in „const st = [1, 2, 3, 4, 5, 6].indexOf(Number(inp['stkl' + (i + 1)])) >= 0 ? Number(inp['stkl' + (i + 1)]) : o.“ |
| 829 | Vergleich | egFrei: > → >= in „if (!(b > 0)) return { sgbLo: 0, sgbHi: 0, wgLo: 0, wgHi: 0 };“ |
| 832 | Vergleich | egFrei: < → <= in „const plusSicher = art ? art === 'plus' : b < egOhneArbeit, basisSicher = art ? art === 'basis' : b > egPlusMa“ |
| 836 | Vergleich | ohneVor: <= → < in „const ohneVor = (plus) => b <= (plus ? thrBasis / 2 : thrBasis);“ |
| 897 | Vergleich | derive: < → <= in „const unterhaltDirekt = adults === 1 && kids > 0 && !blank(inp.unterhalt) && unterhalt < uvgHoch;“ |
| 906 | Vergleich | uvgFormel: > → >= in „const mitte12 = !!inp.kinder12 && kids14 === 0 && mitte > 0 ? 1 : 0;“ |
| 909 | Vergleich | derive: < → <= in „const ab12raus = kinder12 && bruttoEigen < R.uvg.min12;“ |
| 913 | Vergleich | derive: > → >= in „if (uvgGrund && !inp.unterhaltFehlt && unterhalt > 0) {“ |
| 919 | Vergleich | derive: > → >= in „} else if (uvgGrund && adults === 2 && (uvgPartner === '' \|\| (uvgPartner === 'eltern' && kids > 1))) {“ |
| 928 | Vergleich | derive: >= → > in „if (kidsU6 >= 1 \|\| (unter16 >= 2 && unter16 <= 3)) p = Math.max(p, R.mehr.ae36);“ |
| 933 | Vergleich | derive: >= → > in „if (kidsU6 === 0 && (kids - kids14 >= 1 \|\| kids >= 2) && p < R.mehr.ae36) mehrAEhoch = Math.min(R.mehr.ae36, R“ |
| 948 | Vergleich | derive: >= → > in „if (jahr >= 1900 && jahr <= 2010) {“ |
| 948 | Vergleich | derive: <= → < in „if (jahr >= 1900 && jahr <= 2010) {“ |
| 949 | Vergleich | derive: < → <= in „const ragJahre = jahr < 1947 ? 65 : jahr >= 1964 ? 67 : 65 + R.rag[jahr] / 12;“ |
| 951 | Vergleich | derive: <= → < in „alter = jahr + 1 + ragJahre <= heute;“ |
| 952 | Vergleich | derive: <= → < in „alterGrenz = !alter && jahr + ragJahre <= heute;“ |
| 954 | Vergleich | gr: < → <= in „const gr = (a) => (a < 30 ? '<30' : a < 40 ? '30-39' : a < 50 ? '40-49' : '50+'); // vollendete Lebensjahre“ |
| 1001 | Vergleich | derive: > → >= in „mieteGegeben: !blank(inp.miete) && num(inp.miete) > 0,“ |
| 1003 | Vergleich | derive: < → <= in „heizkosten: num(inp.heizkosten) > 0 && num(inp.heizkosten) < num(inp.miete) ? num(inp.heizkosten) : 0,“ |
| 1007 | Vergleich | derive: >= → > in „minijob: heute >= 2027 ? R.minijob2027 : R.minijob, heute,“ |
| 1008 | Vergleich | derive: >= → > in „lohnVorher: num(inp.lohnVorher), alterJahre: jahr >= 1900 && jahr <= 2010 ? heute - jahr - 0.5 : 0,“ |
| 1008 | Vergleich | derive: <= → < in „lohnVorher: num(inp.lohnVorher), alterJahre: jahr >= 1900 && jahr <= 2010 ? heute - jahr - 0.5 : 0,“ |
| 1032 | Vergleich | derive: >= → > in „ausbildung: ['kind', 'kindBetrieb', 'ich'].indexOf(inp.ausbildung) >= 0 ? inp.ausbildung : '',“ |
| 1037 | Vergleich | derive: >= → > in „azubi2b: inp.ausbildung === 'ich' ? (jahr >= 1900 && jahr <= 2010 ? (heute - jahr - 0.5 < 25 ? 'ja' : '') : (g“ |
| 1037 | Vergleich | derive: <= → < in „azubi2b: inp.ausbildung === 'ich' ? (jahr >= 1900 && jahr <= 2010 ? (heute - jahr - 0.5 < 25 ? 'ja' : '') : (g“ |
| 1037 | Vergleich | derive: < → <= in „azubi2b: inp.ausbildung === 'ich' ? (jahr >= 1900 && jahr <= 2010 ? (heute - jahr - 0.5 < 25 ? 'ja' : '') : (g“ |
| 1057 | Vergleich | derive: >= → > in „emDauer: ['ja', 'nein', 'weiss'].indexOf(inp.emDauer) >= 0 ? inp.emDauer : '',“ |
| 1058 | Vergleich | derive: >= → > in „paarAlter: adults === 2 && ['ja', 'nein', 'weiss'].indexOf(inp.paarAlter) >= 0 ? inp.paarAlter : '',“ |
| 1083 | Vergleich | sgb2Freibetrag2b: > → >= in „if (b > 520) f += 0.3 * (Math.min(b, 1000) - 520);“ |
| 1106 | Vergleich | unterhaltAnrechenbar: >= → > in „const pauschaleSchon = (h.vPausch \|\| 0) > 0 \|\| (h.erwerb && h.brutto - (h.brutto2 \|\| 0) >= R.versPauschale);“ |
| 1161 | Vergleich | regelBhPerson: > → >= in „if (h.bhPerson === 'erwVor25' && h.young > 0) return R.regelbedarf.jungErwachsener;“ |
| 1192 | Vergleich | anteilig: > → >= in „const anteilig = () => pers.map((x) => (sumB > 0 ? h.netto * x[1] / sumB : h.netto / pers.length));“ |
| 1194 | Vergleich | nettosJe: < → <= in „if (pers.length !== 2 \|\| iL < 0 \|\| LOHNART[pers[1 - iL][0]] \|\| !(pers[1 - iL][1] > 0)) return anteilig();“ |
| 1211 | Vergleich | vPauschAndere: > → >= in „if (!(anders > 0) \|\| !(nichtArbeit > 0)) return a;“ |
| 1211 | Vergleich | vPauschAndere: > → >= in „if (!(anders > 0) \|\| !(nichtArbeit > 0)) return a;“ |
| 1231 | Vergleich | vermBald: > → >= in „const vermBald = (verm, grenze) => (verm > grenze && verm <= grenze * 1.1 ? [['verm.bald', { g: eur(grenze) }]“ |
| 1231 | Vergleich | vermBald: <= → < in „const vermBald = (verm, grenze) => (verm > grenze && verm <= grenze * 1.1 ? [['verm.bald', { g: eur(grenze) }]“ |
| 1235 | Vergleich | euAusschluss: > → >= in „const euAusschluss = (h) => h.eu && !h.euJahre5 && !h.euArbeit && !h.selbst && !(h.erwerb && h.brutto > 0);“ |
| 1271 | Vergleich | bafoegAlter: < → <= in „const bafoegAlter = (h) => (h.alterJahre ? h.alterJahre < 45 : (h.gruppe === '' \|\| h.gruppe === '<30' \|\| h.gru“ |
| 1292 | Vergleich | kindergeld: > → >= in „const bay = (!h.land \|\| h.land === 'BY') && h.kidsU6 > (h.babyDa \|\| 0) && h.heute < 2028;“ |
| 1292 | Vergleich | kindergeld: < → <= in „const bay = (!h.land \|\| h.land === 'BY') && h.kidsU6 > (h.babyDa \|\| 0) && h.heute < 2028;“ |
| 1305 | Vergleich | lerzg: > → >= in „if (!(h.kidsU6 > 0) \|\| h.land !== 'SN') return [];“ |
| 1374 | Vergleich | wgEinkommen: > → >= in „const wA = sumB > 0 ? yA / sumB : 0.9, wB = sumB > 0 ? yB / sumB : 0.7;“ |
| 1374 | Vergleich | wgEinkommen: > → >= in „const wA = sumB > 0 ? yA / sumB : 0.9, wB = sumB > 0 ? yB / sumB : 0.7;“ |
| 1381 | Vergleich | wgEinkommen: >= → > in „if (gdbNum(h) === 100 \|\| (gdbNum(h) >= 50 && h.pflegegrad > 0)) freib += R.wohngeld.freibetragBehinderungMonat“ |
| 1381 | Vergleich | wgEinkommen: > → >= in „if (gdbNum(h) === 100 \|\| (gdbNum(h) >= 50 && h.pflegegrad > 0)) freib += R.wohngeld.freibetragBehinderungMonat“ |
| 1405 | Vergleich | wgEinkommen: > → >= in „const kindAbzugPess = (h.kindEink \|\| 0) > h.minijob ? R.wgKindFrei : kindAbzug;“ |
| 1420 | Vergleich | wgVorsichtig: > → >= in „if (h.ausreise \|\| h.asylBezug \|\| h.bezug.grundsicherungsgeld \|\| h.bezug.sozialamt \|\| h.wohnform \|\| !(h.miete >“ |
| 1421 | Vergleich | wgVorsichtig: > → >= in „if (h.vermoegen > R.wohngeld.vermoegenErste + R.wohngeld.vermoegenJeWeitere * (h.persons - 1)) return 0;“ |
| 1425 | Vergleich | wgVorsichtig: >= → > in „return w >= WG_SICHER_ROH ? wgUeber12(h.persons, w, M) : 0;“ |
| 1442 | Vergleich | wohngeld0: <= → < in „if (h.miete <= 0) return mk(id, 'nein', 'vorausFehlt', [['wohngeld.keineMiete']]);“ |
| 1451 | Vergleich | wohngeld0: > → >= in „if (yOpt > yMaxHi) return mk(id, 'nein', 'einkoHoch', [['wohngeld.hoch'], grenze].concat(unb));“ |
| 1453 | Vergleich | wohngeld0: <= → < in „let level = yPess <= yMaxJa ? 'ja' : 'vielleicht';“ |
| 1461 | Vergleich | roh: >= → > in „const roh = (y) => { const w = wgBetrag(h.persons, M, y); return w >= WG_SICHER_ROH ? wgUeber12(h.persons, w, “ |
| 1463 | Vergleich | wohngeld0: < → <= in „if (b >= 10) sch = a >= 10 && a < b ? ['schaetz.spanne', { a: eur(a), b: eur(b) }] : a >= 10 ? ['schaetz.eins'“ |
| 1463 | Vergleich | wohngeld0: >= → > in „if (b >= 10) sch = a >= 10 && a < b ? ['schaetz.spanne', { a: eur(a), b: eur(b) }] : a >= 10 ? ['schaetz.eins'“ |
| 1472 | Vergleich | wohngeld0: > → >= in „if (h.miete > 0 && mittel < mindest) {“ |
| 1472 | Vergleich | wohngeld0: < → <= in „if (h.miete > 0 && mittel < mindest) {“ |
| 1482 | Vergleich | wohngeld0: > → >= in „tx = [[h.vermoegen > schonGS ? 'wohngeld.zuNiedrigVerm' : 'wohngeld.zuNiedrig'], grenze].concat(sch ? [sch] : “ |
| 1497 | Vergleich | altersrenteMoeglich: > → >= in „if (!(h.pers \|\| []).some((x) => x[0] === 'rente' && x[1] > 0)) return false;“ |
| 1498 | Vergleich | altersrenteMoeglich: >= → > in „if (h.alterJahre) return h.alterJahre >= 60;“ |
| 1550 | Vergleich | kizRechnung: > → >= in „const mitUnt = (h.pers \|\| []).some((x) => x[0] === 'unt' && x[1] > 0) ? h.unterhalt \|\| 0 : 0;“ |
| 1552 | Vergleich | kizRechnung: > → >= in „if (vermUeber > 0 && minBrutto < minEink) return vermNein();“ |
| 1553 | Vergleich | kizRechnung: < → <= in „if (minBrutto < minEink && h.selbst) return mk(id, 'vielleicht', 'vielleicht', [['kiz.minEinkSelbst', { min: e“ |
| 1557 | Vergleich | kizRechnung: > → >= in „if (!(r.est > vermUeber)) return vermNein();“ |
| 1568 | Vergleich | kizRechnung0: > → >= in „const rentnerAllein = h.adults === 1 && h.alter && pe.length > 0 && pe.every((x) => x[0] === 'rente');“ |
| 1586 | Vergleich | kizRechnung0: > → >= in „const keEins = (h.kids14 \|\| 0) + (h.young \|\| 0) === 1 && (h.kindEink \|\| 0) > h.minijob“ |
| 1612 | Vergleich | kizRechnung0: > → >= in „if (kz > 0 && estMit(bemHoch, kzKnapp + keAnr) > 0) return mk(id, 'vielleicht', 'vielleicht', [['kiz.knappKind“ |
| 1612 | Vergleich | kizRechnung0: > → >= in „if (kz > 0 && estMit(bemHoch, kzKnapp + keAnr) > 0) return mk(id, 'vielleicht', 'vielleicht', [['kiz.knappKind“ |
| 1617 | Vergleich | kizRechnung0: > → >= in „if (ke > h.minijob) {“ |
| 1620 | Vergleich | kizRechnung0: > → >= in „if (estMit(bemHoch, kzKnapp + Math.max(0, ke - nErw * (h.minijob + frei))) > 0) return mk(id, 'vielleicht', 'v“ |
| 1623 | Vergleich | kizRechnung0: > → >= in „if (kz > 0 && estMit(bemHoch, keAnr) > 0) return mk(id, 'nein', 'einkoHoch', [['kiz.zuHoch'], ['kiz.kindEinkNe“ |
| 1623 | Vergleich | kizRechnung0: > → >= in „if (kz > 0 && estMit(bemHoch, keAnr) > 0) return mk(id, 'nein', 'einkoHoch', [['kiz.zuHoch'], ['kiz.kindEinkNe“ |
| 1634 | Vergleich | kizRechnung0: < → <= in „if (mitKiz + wgVorsichtig(h) + erweitert < gesamtBedarf) return mkE('vielleicht', 'einkoNiedrig', [['kiz.zuNie“ |
| 1637 | Vergleich | kizRechnung0: > → >= in „const sch = hi > lo ? ['schaetz.spanne', { a: eur(lo), b: eur(hi) }] : ['schaetz.eins', { a: eur(lo) }];“ |
| 1638 | Vergleich | kizRechnung0: < → <= in „if (mitKiz < gesamtBedarf) return mkE('vielleicht', 'vielleicht', [['kiz.mitWg', { max: eur(R.kiz.max) }], sch“ |
| 1643 | Vergleich | kizRechnung0: >= → > in „if (est >= R.kiz.ampelGruenAb && estU >= R.kiz.ampelGruenAb) return mkE('ja', 'ja', [['kiz.ja', { max: eur(R.k“ |
| 1643 | Vergleich | kizRechnung0: >= → > in „if (est >= R.kiz.ampelGruenAb && estU >= R.kiz.ampelGruenAb) return mkE('ja', 'ja', [['kiz.ja', { max: eur(R.k“ |
| 1711 | Vergleich | ggeldRechnung: > → >= in „const nurRente = (h.pers \|\| []).length > 0 && h.pers.every((x) => x[0] === 'rente' \|\| !(x[1] > 0)) && h.art1 =“ |
| 1711 | Vergleich | ggeldRechnung: > → >= in „const nurRente = (h.pers \|\| []).length > 0 && h.pers.every((x) => x[0] === 'rente' \|\| !(x[1] > 0)) && h.art1 =“ |
| 1733 | Vergleich | ggeldRechnung: > → >= in „if (h.adults === 2 \|\| h.children > 0) return mk(id, 'vielleicht', 'vielleicht', [['ggeld.ausbildungFamilie'], “ |
| 1756 | Vergleich | ggeldRechnung: < → <= in „const u25 = eltern && h.adults === 1 && h.children === 0 && h.alterJahre && h.alterJahre < 25;“ |
| 1763 | Vergleich | ggeldRechnung: < → <= in „const u25Ausn = eltern && h.adults === 1 && h.alterJahre && h.alterJahre < 25 && (h.schwanger \|\| h.baby === 'b“ |
| 1763 | Vergleich | ggeldRechnung: > → >= in „const u25Ausn = eltern && h.adults === 1 && h.alterJahre && h.alterJahre < 25 && (h.schwanger \|\| h.baby === 'b“ |
| 1776 | Vergleich | ggeldRechnung: > → >= in „if (h.ausbildung === 'kind' && h.young > 0) r = hm(r, 'ggeld.kindStudium');“ |
| 1777 | Vergleich | ggeldRechnung: > → >= in „if (h.eu && !h.euJahre5 && h.euArbeit && !h.selbst && !(h.erwerb && h.brutto > 0)) {“ |
| 1782 | Vergleich | ggeldRechnung: > → >= in „if ((h.kids > 0 \|\| h.young > 0) && (r.level === 'ja' \|\| r.level === 'vielleicht')) r = mk(r.id, r.level, r.hl,“ |
| 1782 | Vergleich | ggeldRechnung: > → >= in „if ((h.kids > 0 \|\| h.young > 0) && (r.level === 'ja' \|\| r.level === 'vielleicht')) r = mk(r.id, r.level, r.hl,“ |
| 1804 | Vergleich | kindOhneKiz: > → >= in „const kindOhneKiz = (h) => sozialamtKind(h) \|\| (kindNurEM(h) && h.bhPerson === 'erwVor25' && h.young > 0);“ |
| 1823 | Vergleich | ggeldRechnung0: > → >= in „h.kids > 0 && h.land && h.land !== 'BY' ? [['ggeld.schulbuch']] : [], h.miete > 0 ? [['kdu.angemessen']] : [])“ |
| 1823 | Vergleich | ggeldRechnung0: > → >= in „h.kids > 0 && h.land && h.land !== 'BY' ? [['ggeld.schulbuch']] : [], h.miete > 0 ? [['kdu.angemessen']] : [])“ |
| 1828 | Vergleich | ggeldRechnung0: > → >= in „const pufferUnt = h.children > 1 ? Math.max(0, unterhaltAnrechenbar(h, false, freiLo) - unterhaltAnrechenbarMi“ |
| 1836 | Vergleich | kindDecktMit: > → >= in „const kindDecktMit = (frei) => h.children > 0 && (h.kindZahl \|\| 0) + Math.max(0, (h.kindEink \|\| 0) - frei) >= “ |
| 1836 | Vergleich | kindDecktMit: >= → > in „const kindDecktMit = (frei) => h.children > 0 && (h.kindZahl \|\| 0) + Math.max(0, (h.kindEink \|\| 0) - frei) >= “ |
| 1839 | Vergleich | ggeldRechnung0: > → >= in „const sofortTx = sofort > 0 ? [['ggeld.sofort', { sz: eur(R.sofortzuschlag) }]] : [];“ |
| 1841 | Vergleich | ggeldRechnung0: >= → > in „if (luecke >= R.grundsicherung.sicherAb) r = mk(id, 'ja', 'ja', bedarfTx('ja', bedarf).concat([bHi > bLo ? ['s“ |
| 1841 | Vergleich | ggeldRechnung0: > → >= in „if (luecke >= R.grundsicherung.sicherAb) r = mk(id, 'ja', 'ja', bedarfTx('ja', bedarf).concat([bHi > bLo ? ['s“ |
| 1842 | Vergleich | ggeldRechnung0: > → >= in „else if (luecke > -(R.grundsicherung.knappPuffer + mb.offen + (h.mehrAEhoch \|\| 0) - (h.mehrAE \|\| 0) + (h.egFre“ |
| 1883 | Vergleich | wegeLage: <= → < in „if (rente) return Object.defineProperty(r, 'lage', { value: d <= -P ? 'bUeblich' : 'wahl', configurable: true “ |
| 1885 | Vergleich | wegeLage: >= → > in „if (d >= P) lage = 'aVor';“ |
| 1886 | Vergleich | wegeLage: > → >= in „else if (d > -P) lage = 'unklar';“ |
| 1888 | Vergleich | wegeLage: > → >= in „else if (a.kzReicht && h.children > 0 && -d <= R.kiz.erweitert + P && haushaltsFreibetrag(h) >= R.kiz.erweiter“ |
| 1888 | Vergleich | wegeLage: <= → < in „else if (a.kzReicht && h.children > 0 && -d <= R.kiz.erweitert + P && haushaltsFreibetrag(h) >= R.kiz.erweiter“ |
| 1888 | Vergleich | wegeLage: >= → > in „else if (a.kzReicht && h.children > 0 && -d <= R.kiz.erweitert + P && haushaltsFreibetrag(h) >= R.kiz.erweiter“ |
| 1893 | Vergleich | wegeLage: > → >= in „const key = a.kzOffen ? (a.wg > 0 \|\| a.wgOffen ? 'ggeld.vorrang' : 'ggeld.vorrangKiz') : 'ggeld.vorrangWg';“ |
| 1910 | Vergleich | bildungTeilhabe: > → >= in „const nurJung = h.kids === 0 && h.young > 0;“ |
| 1916 | Vergleich | bildungTeilhabe: > → >= in „: h.young === 0 && h.kids > 0 && h.kidsU6 === h.kids ? ['but.inhaltKlein', { teil: eur(R.but.teilhabeMonat) }]“ |
| 1966 | Vergleich | uvgKarte: > → >= in „if (h.kids === 0) return mk(id, 'nein', 'keinKind', [[h.young > 0 ? 'uvg.volljaehrig' : 'uvg.keinKind']]);“ |
| 1970 | Vergleich | uvgKarte: > → >= in „if (!(h.waisen > 0)) return mk(id, 'nein', 'vorausFehlt', [['uvg.unterhalt']]);“ |
| 1985 | Vergleich | uvgKarte: > → >= in „const kindTx = h.kindEink > 0 && h.kids14 > 0 ? [['uvg.kindEink', { wk: eur(R.uvg.wk), az: eur(R.uvg.azubi) }]“ |
| 1985 | Vergleich | uvgKarte: > → >= in „const kindTx = h.kindEink > 0 && h.kids14 > 0 ? [['uvg.kindEink', { wk: eur(R.uvg.wk), az: eur(R.uvg.azubi) }]“ |
| 1991 | Vergleich | uvgKarte: > → >= in „if (h.kids === 1 && anr >= hoch) return mk(id, 'nein', 'vorausFehlt', [h.waisen > 0 ? ['uvg.genugW', { u: eur(“ |
| 1992 | Vergleich | uvgKarte: >= → > in „if (h.uvgKindAnr > 0 && anr + h.uvgKindAnr >= hoch) return mk(id, 'nein', 'vorausFehlt', [['uvg.kindEinkGenug'“ |
| 1998 | Vergleich | uvgKarte: > → >= in „const teil = anr > 0 ? [h.waisen > 0 ? ['uvg.teilW', { u: eur(anr) }] : ['uvg.teil', { u: eur(anr) }]] : [];“ |
| 2005 | Vergleich | uvgKarte: > → >= in „if (h.uvgKindAnr > 0 \|\| (kindTx.length && h.kids === 1 && h.kindEink > R.uvg.wk)) return mk(id, 'vielleicht', “ |
| 2029 | Vergleich | gsaEinkommen: > → >= in „const nettos = pers.map((x) => (h.liste ? x[2] : sumB > 0 ? h.netto * x[1] / sumB : h.netto / pers.length));“ |
| 2090 | Vergleich | hilfeLebensunterhalt: > → >= in „const rente2 = h.liste ? (h.pers \|\| []).some((x) => x[5] === 2 && x[0] === 'rente' && x[1] > 0) : h.art2 === '“ |
| 2108 | Vergleich | hilfeLebensunterhalt: < → <= in „kindEigen < R.regelbedarf.kind0 + h.miete / h.persons - R.grundsicherung.sicherAb;“ |
| 2116 | Vergleich | hilfeLebensunterhalt: < → <= in „if (base.level === 'nein' \|\| base.level === 'na') return mk(id, base.level, base.hl, base.tx.filter((t) => HLU“ |
| 2118 | Vergleich | hilfeLebensunterhalt: > → >= in „const extra = (ohneG ? [['hlu.keinG']] : []).concat(h.kids > 0 ? [['hlu.kinder']] : [], h.hhAndere === 'wg' ? “ |
| 2119 | Vergleich | ohneBetrag: < → <= in „const ohneBetrag = (key) => mk(id, 'vielleicht', 'vielleicht', [[lage]].concat(key ? [[key]] : [], base.tx.fil“ |
| 2127 | Vergleich | hilfeLebensunterhalt: < → <= in „const r = mk(id, 'vielleicht', 'vielleicht', [[lage]].concat(base.tx.filter((t) => HLU_WEG.indexOf(t[0]) < 0),“ |
| 2189 | Vergleich | grundsicherungAlter: > → >= in „const hatRente = (h.pers \|\| []).some((x) => x[0] === 'rente' && x[1] > 0);“ |
| 2199 | Vergleich | grundsicherungAlter: > → >= in „!eigen && h.miete > 0 ? [['kdu.angemessen']] : []);“ |
| 2213 | Vergleich | grundsicherungAlter: >= → > in „if (luecke >= R.grundsicherung.sicherAb) {“ |
| 2215 | Vergleich | grundsicherungAlter: >= → > in „const sch = offen ? ['schaetz.mind', { a: eur(lo) }] : hi - lo >= 10 && lo >= 10 ? ['schaetz.spanne', { a: eur“ |
| 2215 | Vergleich | grundsicherungAlter: >= → > in „const sch = offen ? ['schaetz.mind', { a: eur(lo) }] : hi - lo >= 10 && lo >= 10 ? ['schaetz.spanne', { a: eur“ |
| 2215 | Vergleich | grundsicherungAlter: >= → > in „const sch = offen ? ['schaetz.mind', { a: eur(lo) }] : hi - lo >= 10 && lo >= 10 ? ['schaetz.spanne', { a: eur“ |
| 2216 | Vergleich | grundsicherungAlter: >= → > in „const sicher = ja && lueckeN >= R.grundsicherung.sicherAb;“ |
| 2217 | Vergleich | grundsicherungAlter: >= → > in „r = mk(id, sicher ? 'ja' : 'vielleicht', sicher ? 'ja' : 'vielleicht', bedarfTx(lueckeN >= R.grundsicherung.si“ |
| 2218 | Vergleich | grundsicherungAlter: > → >= in „} else if (luecke > -(R.grundsicherung.knappPuffer + offen + pvOffen + (eigen \|\| h.kidsAlter ? 0 : Math.max(0,“ |
| 2225 | Vergleich | grundsicherungAlter: > → >= in „if (!eigen && h.adults === 2 && ((h.erwerb2 && h.brutto2 > 0) \|\| h.art2 === 'alg' \|\| h.young > 0 \|\| h.kids14 >“ |
| 2262 | Vergleich | bafZahl: >= → > in „const bafZahl = (bedarf, anr) => { const x = Math.round(bedarf - anr); return x >= BAF.minZahlung ? x : 0; };“ |
| 2265 | Vergleich | bafBedarf: >= → > in „const famMoeglich = !ich \|\| h.adults === 2 \|\| !(h.alterJahre >= 25);“ |
| 2276 | Vergleich | bafPers: > → >= in „return h.pers.map((x, i) => ({ art: x[0], b: x[1], n: h.brutto > 0 ? h.netto * x[1] / h.brutto : (i === 0 ? h.“ |
| 2300 | Vergleich | bafEink: >= → > in „if (L.indexOf(x) >= 0 \|\| x.art === 'ohne') return;“ |
| 2356 | Vergleich | bafSchaetz: < → <= in „if (max < BAF.minZahlung) return null;“ |
| 2357 | Vergleich | bafSchaetz: < → <= in „if (min < BAF.minZahlung) return ['schaetz.bis', { b: eur(b) }];“ |
| 2358 | Vergleich | bafSchaetz: >= → > in „return a >= b ? ['schaetz.eins', { a: eur(a) }] : ['schaetz.spanne', { a: eur(a), b: eur(b) }];“ |
| 2372 | Vergleich | bafAnrElternSpanne: <= → < in „for (let k = 0; k <= ns; k++) {“ |
| 2399 | Vergleich | bafSchaetzIch: >= → > in „const beginnAb30 = h.gruppe === '40-49' \|\| (ab30 && h.alterJahre >= 37);“ |
| 2418 | Vergleich | bafoeg0: <= → < in „if (e21.ja <= fb) return mk(id, 'ja', 'ja', [['bafoeg.kindJa', p]].concat(bafSchaetzKind(h)));“ |
| 2426 | Vergleich | bafoeg0: <= → < in „if (kleinste <= bafoegNullGrenze(R.bafoeg.bedarfMax)) {“ |
| 2446 | Vergleich | bafoeg0: > → >= in „if (vermUeber / R.bafoeg.bwzMonate > bafoegNullGrenze(bedarfIch)) return mk(id, 'nein', 'vermHoch', [['bafoeg.“ |
| 2450 | Vergleich | bafoeg0: > → >= in „if (vermUeber > 0) return mk(id, 'vielleicht', 'vielleicht', [['bafoeg.vermTeil', { verm: eur(vermGrenze), mon“ |
| 2525 | Vergleich | erwerbsminderungsrente: > → >= in „const hatRente = (h.pers \|\| []).some((x) => x[0] === 'rente' && x[1] > 0);“ |
| 2555 | Vergleich | emrenteJung: >= → > in „if (h.wfbm) return h.wfbmJahre >= 20 ? mk(id, 'ja', 'ja', [[art], ['emrente.wfbm20'], emHinzuTx(h)]) : mk(id, “ |
| 2569 | Vergleich | nettoSpanne: > → >= in „const nettoSpanne = (b, nettoIII) => [R.alg.netto[0], Math.max(b <= R.alg.kleinBis ? R.alg.nettoKlein : R.alg.“ |
| 2591 | Vergleich | hat: > → >= in „const pers = h.pers \|\| [], hat = (p) => pers.some((x, i) => x[0] === 'rente' && x[1] > 0 && (h.liste ? x[5] ==“ |
| 2598 | Vergleich | alg10: > → >= in „if (h.art1 === 'alg' \|\| (h.adults === 2 && h.art2 === 'alg') \|\| (h.pers \|\| []).some((x) => x[0] === 'alg' && x“ |
| 2623 | Vergleich | alg10: > → >= in „const algAlterOffen = h.adults === 2 && R.alg.dauer.some((r) => r[1] > 0 && h.algMonate >= r[0]);“ |
| 2623 | Vergleich | alg10: >= → > in „const algAlterOffen = h.adults === 2 && R.alg.dauer.some((r) => r[1] > 0 && h.algMonate >= r[0]);“ |
| 2625 | Vergleich | alg10: >= → > in „const row = R.alg.dauer.find((r) => h.algMonate >= r[0] && h.alterJahre >= r[1]);“ |
| 2628 | Vergleich | alg10: > → >= in „if (h.lohnVorher > 0) {“ |
| 2649 | Vergleich | alg10: >= → > in „tx.push(lo >= hi ? ['schaetz.eins', { a: eur(hi) }] : ['schaetz.spanne', { a: eur(lo), b: eur(hi) }]);“ |
| 2664 | Vergleich | krankengeld: > → >= in „if (h.art1 === 'kg' \|\| (h.adults === 2 && h.art2 === 'kg') \|\| (h.pers \|\| []).some((x) => x[0] === 'kg' && x[1]“ |
| 2670 | Vergleich | krankengeld: > → >= in „if (h.lohnVorher > 0 && h.lohnVorher <= h.minijob) return mk(id, 'nein', 'vorausFehlt', [['krank.minijob', { m“ |
| 2676 | Vergleich | krankengeld: > → >= in „const rente = (h.pers \|\| []).some((x, i) => x[0] === 'rente' && x[1] > 0 && (h.liste ? x[5] : i + 1) === 1);“ |
| 2677 | Vergleich | krankengeld: >= → > in „if (rente) tx.unshift([h.heute >= 2027 ? 'krank.rente27' : 'krank.rente']);“ |
| 2678 | Vergleich | krankengeld: >= → > in „if (h.heute >= 2027) tx.push(['krank.ende27']);“ |
| 2679 | Vergleich | krankengeld: > → >= in „if (h.lohnVorher > 0) {“ |
| 2701 | Vergleich | elterngeldBerechnen: < → <= in „if (n < E.grenzeUnten) q = Math.min(1, E.satz + Math.floor((E.grenzeUnten - n) / 2) * 0.001);“ |
| 2702 | Vergleich | elterngeldBerechnen: > → >= in „else if (n > E.grenzeOben) q = Math.max(E.satzHoch, E.satz - Math.floor((n - E.grenzeOben) / 2) * 0.001);“ |
| 2706 | Vergleich | elterngeldBerechnen: > → >= in „let kern = o.nach > 0 ? Math.min(E.max, q * Math.max(0, Math.min(n, E.deckel) - Math.max(0, o.nach - E.pausch)“ |
| 2731 | Vergleich | egNettoAmtlich: <= → < in „if (brutto <= P.uebergang) return netto;“ |
| 2737 | Vergleich | elterngeld: > → >= in „if ((h.pers \|\| []).some((x) => x[0] === 'eg' && x[1] > 0)) return mk(id, 'na', 'na', [['eg.na']]);“ |
| 2748 | Vergleich | elterngeld: > → >= in „if (!(jahrArbeit > R.eg.einkommenGrenze) \|\| (r.level !== 'ja' && r.level !== 'vielleicht')) return r;“ |
| 2758 | Vergleich | elterngeld0: > → >= in „if (kinder > 1) tx.push(['eg.mehrlingeOhne', mehr]);“ |
| 2765 | Vergleich | elterngeld0: > → >= in „const vor = egNettoAmtlich(h, h.egVor, false), nach = h.egNach > 0 ? egNettoAmtlich(h, h.egNach, true) : h.egN“ |
| 2771 | Vergleich | elterngeld0: > → >= in „if (h.egNach > 0) {“ |
| 2773 | Vergleich | elterngeld0: <= → < in „tx.push([kern <= R.eg.min ? 'eg.teilzeitMin' : 'eg.teilzeit', { nach: eur(h.egNach), deckel: eur(R.eg.deckel),“ |
| 2777 | Vergleich | elterngeld0: > → >= in „if (kinder > 1) tx.push([kinder >= 3 ? 'eg.mehrlingeDrei' : 'eg.mehrlinge', mehr]);“ |
| 2777 | Vergleich | elterngeld0: >= → > in „if (kinder > 1) tx.push([kinder >= 3 ? 'eg.mehrlingeDrei' : 'eg.mehrlinge', mehr]);“ |
| 2778 | Vergleich | elterngeld0: >= → > in „if (geschw >= 2) tx.push(['eg.geschwister', { min: eur(R.eg.bonusMin) }]);“ |
| 2801 | Vergleich | hilfeZurPflege: < → <= in „if (h.pflegegrad < 1 && !h.pflegeAntrag) return mk(id, 'nein', 'vorausFehlt', [['hzp.keine']]);“ |
| 2842 | Vergleich | mutterschaftsgeld: > → >= in „const lohn = pers.filter((x) => x[0] === 'lohn' && x[1] > 0 && !x[4]), selbst = pers.some((x) => x[0] === 'loh“ |
| 2842 | Vergleich | mutterschaftsgeld: > → >= in „const lohn = pers.filter((x) => x[0] === 'lohn' && x[1] > 0 && !x[4]), selbst = pers.some((x) => x[0] === 'loh“ |
| 2843 | Vergleich | mutterschaftsgeld: > → >= in „const alg = pers.some((x) => x[0] === 'alg' && x[1] > 0), kg = pers.some((x) => x[0] === 'kg' && x[1] > 0);“ |
| 2843 | Vergleich | mutterschaftsgeld: > → >= in „const alg = pers.some((x) => x[0] === 'alg' && x[1] > 0), kg = pers.some((x) => x[0] === 'kg' && x[1] > 0);“ |
| 2852 | Vergleich | mutterschaftsgeld: <= → < in „if (lohn.some((x) => x[1] <= h.minijob)) tx.push(['mu.minijob', p]);“ |
| 2864 | Vergleich | kinderkrankengeld: > → >= in „if (!pers.some((x) => x[0] === 'lohn' && x[1] > h.minijob)) return mk(id, 'nein', 'vorausFehlt', [['kkg.ohne']“ |
| 2867 | Vergleich | kinderkrankengeld: >= → > in „const T = h.heute >= 2027 ? R.kkg[2027] : R.kkg[2026];“ |
| 2895 | Vergleich | blindenhilfe: > → >= in „if (vermSGB12(h) > R.grundsicherung.schonAllein * h.adults + 500 * h.children) return mk(id, 'nein', 'vermHoch“ |
| 2897 | Vergleich | blindenhilfe: <= → < in „const tx = [h.netto <= grenze ? ['blh.unter', { grenze: eur(grenze) }] : ['blh.ueber', { grenze: eur(grenze), “ |
| 2903 | Vergleich | blindenhilfe: >= → > in „const nw60 = h.land === 'NW' && h.bhPerson !== 'erwVor25' && h.adults === 1 && h.alterJahre >= R.landBlind.nw.“ |
| 2957 | Vergleich | asylbewerber0: < → <= in „if (lueckeHoch < -R.grundsicherung.knappPuffer) return mk(id, 'nein', 'einkoHoch', tx);“ |
| 2959 | Vergleich | asylbewerber0: < → <= in „if (vermUeber > 0 \|\| h.netto > 0 \|\| luecke < R.grundsicherung.sicherAb) return mk(id, 'vielleicht', 'vielleich“ |
| 2975 | Vergleich | schwerbRente: >= → > in „if (!(j >= 1900 && j <= 2010) \|\| h.adults === 2) return mk(id, 'vielleicht', 'vielleicht', [['srente.allg', { “ |
| 2975 | Vergleich | schwerbRente: <= → < in „if (!(j >= 1900 && j <= 2010) \|\| h.adults === 2) return mk(id, 'vielleicht', 'vielleicht', [['srente.allg', { “ |
| 2976 | Vergleich | schwerbRente: <= → < in „const frei = j <= 1951 ? R.srente.bis1951 : j >= 1964 ? R.srente.frei : R.srente.frei - 2 + R.rag[j] / 12;“ |
| 2976 | Vergleich | schwerbRente: >= → > in „const frei = j <= 1951 ? R.srente.bis1951 : j >= 1964 ? R.srente.frei : R.srente.frei - 2 + R.rag[j] / 12;“ |
| 3024 | Vergleich | pauschbetrag: < → <= in „if (h.alter \|\| h.netto * 12 < gfbFuer(h.heute)) tx.push(['pausch.steuer']);“ |
| 3025 | Vergleich | pauschbetrag: < → <= in „if (g === 'H' && h.pflegegrad < 2) tx.push(['pflege.pauschbetrag', { betrag: eur(R.pflegePausch.H) }]);“ |
| 3027 | Vergleich | pauschbetrag: >= → > in „return !g && h.blind === 'blind' && !(h.pflegegrad >= 4) ? mk(id, 'vielleicht', 'vielleicht', tx) : mk(id, 'ja“ |
| 3052 | Vergleich | ausweis0: >= → > in „if (gdbEff(h) && g >= 30 && h.alter && h.adults === 1) return mk(id, 'nein', 'vorausFehlt', [['ausweis.niedrig“ |
| 3080 | Vergleich | blindengeld0: >= → > in „const fest = h.bhPerson === 'minder' ? LB.kind[h.land] : nwAlter ? (nwAlter >= LB.nw.alter ? LB.nw.ab60 : R.bl“ |
| 3092 | Vergleich | blindengeld0: >= → > in „return mk(id, 'ja', 'ja', [['blindengeld.landJa', { von: eur(R.landBlind.von), bis: eur(R.landBlind.bis) }], b“ |
| 3113 | Vergleich | je: <= → < in „const je = (b, ab) => { const o = {}; for (let g = 1; g <= 5; g++) o[g] = g >= ab ? (typeof b === 'object' ? b“ |
| 3113 | Vergleich | je: >= → > in „const je = (b, ab) => { const o = {}; for (let g = 1; g <= 5; g++) o[g] = g >= ab ? (typeof b === 'object' ? b“ |
| 3136 | Vergleich | pflegeFuer: >= → > in „pg = [1, 2, 3, 4, 5].indexOf(Number(pg)) >= 0 ? Number(pg) : 0;“ |
| 3137 | Vergleich | pflegeFuer: >= → > in „return pflegeLeistungen().filter((l) => pg >= l.ab && (pg > 0 \|\| l.ab === 0))“ |
| 3137 | Vergleich | pflegeFuer: > → >= in „return pflegeLeistungen().filter((l) => pg >= l.ab && (pg > 0 \|\| l.ab === 0))“ |
| 3160 | Vergleich | pflegeplus: >= → > in „if (h.wohnform === 'heim' && h.pflegegrad >= 2) return mk(id, 'vielleicht', 'vielleicht', [['pflege.wohnform',“ |
| 3221 | Vergleich | zuzahlung: >= → > in „if (gdbNum(h) >= 60 \|\| h.pflegegrad >= 3) tx.push(['zuzahl.chron']);“ |
| 3221 | Vergleich | zuzahlung: >= → > in „if (gdbNum(h) >= 60 \|\| h.pflegegrad >= 3) tx.push(['zuzahl.chron']);“ |
| 3224 | Vergleich | zuzahlung: >= → > in „if (gdbEff(h) === 'H' \|\| h.mzAG \|\| h.blind === 'blind' \|\| h.pflegegrad >= 3) tx.push(['zuzahl.fahrt']);“ |
| 3306 | Vergleich | stufenTx: <= → < in „const du = ST.find((x) => jahr <= gS(x[1])), vl = ST.find((x) => nachAbzug <= gS(x[1]));“ |
| 3309 | Vergleich | wbs: > → >= in „const gdS = gdbNum(h), pgS = h.pflegegrad > 0;“ |
| 3310 | Vergleich | wbs: >= → > in „const freiS = (gdS === 100 \|\| (gdS >= 80 && pgS) ? R.wbs.schwerbFreiHoch : gdS >= 50 && pgS ? R.wbs.schwerbFre“ |
| 3310 | Vergleich | wbs: >= → > in „const freiS = (gdS === 100 \|\| (gdS >= 80 && pgS) ? R.wbs.schwerbFreiHoch : gdS >= 50 && pgS ? R.wbs.schwerbFre“ |
| 3314 | Vergleich | wbs: > → >= in „const gdL = gdbNum(h), pgL = h.pflegegrad > 0;“ |
| 3315 | Vergleich | wbs: >= → > in „const freiL = (gdL === 100 \|\| (gdL >= 80 && pgL) ? R.wbs.schwerbFreiHoch : gdL >= 50 && pgL ? R.wbs.schwerbFre“ |
| 3315 | Vergleich | wbs: >= → > in „const freiL = (gdL === 100 \|\| (gdL >= 80 && pgL) ? R.wbs.schwerbFreiHoch : gdL >= 50 && pgL ? R.wbs.schwerbFre“ |
| 3316 | Vergleich | wbs: > → >= in „if (L.hoch && (jahr - wkW) * (1 - R.wbs.maxAbzug) - freiL > grenze * L.hoch * 1.05) return mk(id, 'nein', 'ein“ |
| 3320 | Vergleich | wbs: <= → < in „return jahr <= bund ? mk(id, 'ja', 'ja', [['wbs.landJa', { grenze: eur(bund) }], ['wbs.landStelle']]) : mk(id,“ |
| 3332 | Vergleich | wbs: >= → > in „const frei = (gd >= 50 ? R.wbs.byFreiGdb : 0) + (h.bhWeitere \|\| 0) * R.wbs.byFreiGdb + (h.uzTitel ? uzJahr : M“ |
| 3337 | Vergleich | wbs: <= → < in „if (netto <= grenze) return mk(id, 'vielleicht', 'vielleicht', [['wbs.rand', { grenze: eur(grenze) }], ['wbs.a“ |
| 3338 | Vergleich | wbs: <= → < in „if (netto <= max) return mk(id, 'vielleicht', 'vielleicht', [['wbs.gebiet', { grenze: eur(grenze), max: eur(ma“ |
| 3494 | Vergleich | uzHinweise: > → >= in „if (!(h.uzBetrag > 0)) return;“ |
| 3519 | Vergleich | zukunft: > → >= in „if (!(betrag > 0) && (krg.level === 'ja' \|\| krg.level === 'vielleicht') && (h.krankWochen === 'unter6' \|\| h.kr“ |
| 3519 | Vergleich | zukunft: > → >= in „if (!(betrag > 0) && (krg.level === 'ja' \|\| krg.level === 'vielleicht') && (h.krankWochen === 'unter6' \|\| h.kr“ |
| 3520 | Vergleich | zukunft: > → >= in „if (!(betrag > 0) && eg.level === 'ja' && h.baby === 'bald' && h.adults === 1 && h.egVor != null && !(h.egNach“ |
| 3520 | Vergleich | zukunft: > → >= in „if (!(betrag > 0) && eg.level === 'ja' && h.baby === 'bald' && h.adults === 1 && h.egVor != null && !(h.egNach“ |
| 3521 | Vergleich | zukunft: > → >= in „if (!quelle \|\| !(betrag > 0)) return null;“ |
| 3525 | Vergleich | zukunft: > → >= in „return { h: derive(inp2), quelle, betrag, ohneLohn: h.art1 === 'lohn' && b1 > 0 };“ |
| 3559 | Vergleich | kartenHinweise: >= → > in „else if (r.id === 'kindergeld' && h.heute >= 2027 && (r.level === 'ja' \|\| r.level === 'vielleicht' \|\| r.level “ |
| 3589 | Vergleich | besondere: > → >= in „if (h.autoWert > R.autoPruefen && !h.autoBraucht && (id === 'ggeld' \|\| id === 'kiz')) { kappe(r); zu(r, 'auto.“ |
| 3591 | Vergleich | besondere: > → >= in „if (h.autoWert > R.autoPruefen && !h.autoBraucht && !h.mzG && !h.mzAG && (id === 'gsa' \|\| id === 'hlu' \|\| id =“ |
| 3606 | Vergleich | besondere: > → >= in „if (id === 'ggeld' && ((h.adults === 1 && h.children > 0) \|\| h.uzBetrag > 0)) zu(r, 'ggeld.umgang');“ |
| 3606 | Vergleich | besondere: > → >= in „if (id === 'ggeld' && ((h.adults === 1 && h.children > 0) \|\| h.uzBetrag > 0)) zu(r, 'ggeld.umgang');“ |
| 3616 | Vergleich | bafUnsicher: < → <= in „if (i < 0) return tx;“ |
| 3620 | Vergleich | bafUnsicher: < → <= in „const neu = ps && ps[1].a.eur < b.eur ? ['schaetz.spanne', { a: ps[1].a, b }] : ps ? tx[i] : ['schaetz.bis', {“ |
| 3627 | Vergleich | evaluate: > → >= in „if (!(lv > 0 \|\| av > 0)) return out;“ |
| 3627 | Vergleich | evaluate: > → >= in „if (!(lv > 0 \|\| av > 0)) return out;“ |
| 3629 | Vergleich | evaluate: > → >= in „const p2 = lv > 0 ? evaluateKern(Object.assign({}, inp, ohne, { vermoegen: vm + lv })) : null;“ |
| 3630 | Vergleich | evaluate: > → >= in „const p3 = av > 0 ? evaluateKern(Object.assign({}, inp, ohne, { vermoegen: vm + lv + av })) : null;“ |
| 3709 | Vergleich | kizBezugAnwenden: > → >= in „if (gg.level === 'ja' && (!(rest > R.kiz.restSicher) \|\| vorrang)) { gg.level = 'vielleicht'; if (gg.hl === 'ja“ |
| 3753 | Vergleich | evaluateKern: > → >= in „const hK = kdu15 && h.miete > kdu15 ? Object.assign({}, h, { miete: kdu15 }) : h;“ |
| 3759 | Vergleich | evaluateKern: > → >= in „if (kdu && h.miete > kdu) { const ggK = grundsicherungsgeld(Object.assign({}, h, { miete: kdu })); lagen.push(“ |
| 3763 | Vergleich | evaluateKern: > → >= in „if (kdu && h.miete > kdu) {“ |
| 3779 | Vergleich | evaluateKern: >= → > in „pflegeplus(h), budgetArbeit(h), rundfunk(h, gg, gsa, { hzp, blh, baf, bab: babK, hlu }), zuzahlung(h), babK, w“ |
| 3797 | Vergleich | evaluateKern: >= → > in „const i = r.tx.findIndex((t) => HLU_VERWEIS.indexOf(t[0]) >= 0);“ |
| 3798 | Vergleich | evaluateKern: >= → > in „if (i >= 0) r.tx = r.tx.slice(0, i + 1).concat([['hlu.siehe']], r.tx.slice(i + 1));“ |
| 3806 | Vergleich | evaluateKern: >= → > in „if (zk) { const i = zus.findIndex((z) => ['z.grenzen', 'z.verfahren', 'z.stichtag'].indexOf(z[0]) >= 0); zus.s“ |
| 3806 | Vergleich | evaluateKern: < → <= in „if (zk) { const i = zus.findIndex((z) => ['z.grenzen', 'z.verfahren', 'z.stichtag'].indexOf(z[0]) >= 0); zus.s“ |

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
| KiZ Vermögensfreibetrag 2 Personen | – | F750 | F751 | ja |
| KiZ Vermögensfreibetrag 3 Personen | – | F752 | F753 | ja |
| KiZ Vermögensfreibetrag 4 Personen | – | F754 | F755 | ja |
| KiZ Vermögensfreibetrag 5 Personen | – | F756 | F757 | ja |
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
| WBS Baden-Württemberg Einkommensgrenze 1 Person | F600 | – | F601 | ja |
| WBS Baden-Württemberg Einkommensgrenze Paar | F602 | – | F603 | ja |
| WBS Baden-Württemberg Einkommensgrenze Paar mit 1 Kind | F604 | – | F605 | ja |
| WBS Bayern Einkommensgrenze (Art. 4 BayWoBindG) | F190 | – | F191 | ja |
| WBS Bayern Einkommensgrenze 1 Person | F684 | – | F685 | ja |
| WBS Bayern Einkommensgrenze Paar | F686 | – | F687 | ja |
| WBS Bayern Einkommensgrenze Paar mit 1 Kind | F688 | – | F689 | ja |
| WBS Bayern Höchstbetrag 28.300 € (Art. 11 BayWoFG) | F193 | – | F194 | ja |
| WBS Berlin Einkommensgrenze 1 Person | F606 | – | F607 | ja |
| WBS Berlin Einkommensgrenze Paar | F608 | – | F609 | ja |
| WBS Berlin Einkommensgrenze Paar mit 1 Kind | F610 | – | F611 | ja |
| WBS Berlin höchste Stufe WBS 220 1 Person | F698 | – | F699 | ja |
| WBS Brandenburg Einkommensgrenze 1 Person | F612 | – | F613 | ja |
| WBS Brandenburg Einkommensgrenze Paar | F614 | – | F615 | ja |
| WBS Brandenburg Einkommensgrenze Paar mit 1 Kind | F616 | – | F617 | ja |
| WBS Bremen Einkommensgrenze 1 Person | F618 | – | F619 | ja |
| WBS Bremen Einkommensgrenze Paar | F620 | – | F621 | ja |
| WBS Bremen Einkommensgrenze Paar mit 1 Kind | F622 | – | F623 | ja |
| WBS Bremen höchste Stufe eingeschränkter WBS 1 Person | F702 | – | F703 | ja |
| WBS Hamburg Einkommensgrenze 1 Person | F624 | – | F625 | ja |
| WBS Hamburg Einkommensgrenze Paar | F626 | – | F627 | ja |
| WBS Hamburg Einkommensgrenze Paar mit 1 Kind | F628 | – | F629 | ja |
| WBS Hamburg höchste Stufe 3. Förderweg 1 Person | F706 | – | F707 | ja |
| WBS Hessen Einkommensgrenze 1 Person | F630 | – | F631 | ja |
| WBS Hessen Einkommensgrenze Paar | F632 | – | F633 | ja |
| WBS Hessen Einkommensgrenze Paar mit 1 Kind | F634 | – | F635 | ja |
| WBS Mecklenburg-Vorpommern 2. Förderweg Paar | – | F807 | F808 | ja |
| WBS Mecklenburg-Vorpommern 2. Förderweg Paar mit 3 Kindern | – | F809 | F810 | ja |
| WBS Mecklenburg-Vorpommern Einkommensgrenze 1 Person | F636 | – | F637 | ja |
| WBS Mecklenburg-Vorpommern Einkommensgrenze Paar | F638 | – | F639 | ja |
| WBS Mecklenburg-Vorpommern Einkommensgrenze Paar mit 1 Kind | F640 | – | F641 | ja |
| WBS Mecklenburg-Vorpommern höchste Stufe 2. Förderweg 1 Person | F710 | – | F711 | ja |
| WBS NRW 23.540 € (1 Person) | F195 | – | – | **nein**, fehlt: genau darauf, darüber |
| WBS NRW Einkommensgruppe B (+40 %) | – | – | F196 | **nein**, fehlt: darunter, genau darauf |
| WBS Niedersachsen Einkommensgrenze 1 Person | F642 | – | F643 | ja |
| WBS Niedersachsen Einkommensgrenze Paar | F644 | – | F645 | ja |
| WBS Niedersachsen Einkommensgrenze Paar mit 1 Kind | F646 | – | F647 | ja |
| WBS Nordrhein-Westfalen Einkommensgrenze 1 Person | F648 | – | F649 | ja |
| WBS Nordrhein-Westfalen Einkommensgrenze Paar | F650 | – | F651 | ja |
| WBS Nordrhein-Westfalen Einkommensgrenze Paar mit 1 Kind | F652 | – | F653 | ja |
| WBS Rheinland-Pfalz Einkommensgrenze 1 Person | F654 | – | F655 | ja |
| WBS Rheinland-Pfalz Einkommensgrenze Paar | F656 | – | F657 | ja |
| WBS Rheinland-Pfalz Einkommensgrenze Paar mit 1 Kind | F658 | – | F659 | ja |
| WBS Saarland Landesgrenze § 9 Abs. 2 Nr. 1 WoFG SL 1 Person | F690 | – | F691 | ja |
| WBS Saarland Landesgrenze § 9 Abs. 2 Nr. 1 WoFG SL Paar | – | F692 | F693 | ja |
| WBS Saarland Landesgrenze § 9 Abs. 2 Nr. 1 WoFG SL Paar mit 1 Kind | – | F694 | F695 | ja |
| WBS Saarland Landesgrenze § 9 Abs. 2 Nr. 1 WoFG SL Paar mit 2 Kindern | – | F696 | F697 | ja |
| WBS Sachsen Einkommensgrenze 1 Person | F660 | – | F661 | ja |
| WBS Sachsen Einkommensgrenze Paar | F662 | – | F663 | ja |
| WBS Sachsen Einkommensgrenze Paar mit 1 Kind | F664 | – | F665 | ja |
| WBS Sachsen zweite Einkommensgrenze 1 Erwachsener + 2 Kinder | – | F804 | F805 | ja |
| WBS Sachsen zweite Einkommensgrenze 1 Person | – | F800 | F801 | ja |
| WBS Sachsen zweite Einkommensgrenze Paar | – | F802 | F803 | ja |
| WBS Sachsen-Anhalt Einkommensgrenze 1 Person | F666 | – | F667 | ja |
| WBS Sachsen-Anhalt Einkommensgrenze Paar | F668 | – | F669 | ja |
| WBS Sachsen-Anhalt Einkommensgrenze Paar mit 1 Kind | F670 | – | F671 | ja |
| WBS Schleswig-Holstein Einkommensgrenze 1 Person | F672 | – | F673 | ja |
| WBS Schleswig-Holstein Einkommensgrenze Paar | F674 | – | F675 | ja |
| WBS Schleswig-Holstein Einkommensgrenze Paar mit 1 Kind | F676 | – | F677 | ja |
| WBS Thüringen Einkommensgrenze 1 Person | F678 | – | F679 | ja |
| WBS Thüringen Einkommensgrenze Paar | F680 | – | F681 | ja |
| WBS Thüringen Einkommensgrenze Paar mit 1 Kind | F682 | – | F683 | ja |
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
| Wohnberechtigungsschein (wbs) | F190, F192, F195, F600, F602, F604, F606, F608, F610, F612, F614, F616, F618, F620, F622, F624, F626, F628, F630, F632, F634, F636, F638, F640, F642, F644, F646, F648, F650, F652, F654, F656, F658, F660, F662, F664, F666, F668, F670, F672, F674, F676, F678, F680, F682, F684, F686, F688, F690, F692, F694, F696, F817, F820, F821 | F191, F193, F601, F603, F605, F607, F609, F611, F613, F615, F617, F619, F621, F623, F625, F627, F629, F631, F633, F635, F637, F639, F641, F643, F645, F647, F649, F651, F653, F655, F657, F659, F661, F663, F665, F667, F669, F671, F673, F675, F677, F679, F681, F683, F685, F687, F689, F691, F693, F695, F697, F698, F699, F700, F702, F703, F704, F706, F707, F708, F710, F711, F712, F714, F800, F801, F802, F803, F804, F805, F807, F808, F809, F810, F812, F813, F814, F816, F818 | F110, F111, F142, F194, F196, F701, F705, F709, F713, F715, F806, F811, F815, F819 | F190, F192, F195, F600, F602, F604, F606, F608, F610, F612, F614, F616, F618, F620, F622, F624, F626, F628, F630, F632, F634, F636, F638, F640, F642, F644, F646, F648, F650, F652, F654, F656, F658, F660, F662, F664, F666, F668, F670, F672, F674, F676, F678, F680, F682, F684, F686, F688, F690, F692, F694, F696, F817, F820, F821 | F191, F193, F601, F603, F605, F607, F609, F611, F613, F615, F617, F619, F621, F623, F625, F627, F629, F631, F633, F635, F637, F639, F641, F643, F645, F647, F649, F651, F653, F655, F657, F659, F661, F663, F665, F667, F669, F671, F673, F675, F677, F679, F681, F683, F685, F687, F689, F691, F693, F695, F697, F698, F699, F700, F702, F703, F704, F706, F707, F708, F710, F711, F712, F714, F800, F801, F802, F803, F804, F805, F807, F808, F809, F810, F812, F813, F814, F816, F818 | F110, F111, F142, F194, F196, F701, F705, F709, F713, F715, F806, F811, F815, F819 | – | – | – |
| Kindergeld (kindergeld) | F133, F140, F404 | F110, F125, F142 | F141 | F133, F140, F404 | F110, F125, F142 | F141 | – | – | – |
| Kinderzuschlag (kiz) | F08, F09, F11, F118, F185, F186, F187, F188, F754 | F13, F16, F17, F116, F120, F121, F123, F124, F126, F750, F751, F752, F753, F755, F756, F757, F411, F413, F414, F415, F416 | F10, F12, F19, F20, F110, F115, F117, F119, F122, F125, F142, F189 | F08, F09, F11, F118, F185, F186, F187, F188, F754 | F13, F16, F17, F116, F120, F121, F123, F124, F126, F750, F751, F752, F753, F755, F756, F757, F411, F413, F414, F415, F416 | F10, F12, F19, F20, F110, F115, F117, F119, F122, F125, F142, F189 | – | – | – |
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
| Blindengeld (blindengeld) | F716, F717, F718, F719, F720, F721, F722, F723, F724, F725, F726, F727, F728, F729, F730, F731, F732, F733, F734, F735, F736, F737, F738, F739, F740, F741, F742, F743, F744, F745, F746, F747, F748, F749, F358, F360, F361, F362, F363 | F359 | **Lücke** | F716, F717, F718, F719, F720, F721, F722, F723, F724, F725, F726, F727, F728, F729, F730, F731, F732, F733, F734, F735, F736, F737, F738, F739, F740, F741, F742, F743, F744, F745, F746, F747, F748, F749, F358, F360, F361, F362, F363 | F359 | **Lücke** | F716, F717, F718, F719, F720, F721, F722, F723, F724, F725, F726, F727, F728, F729, F730, F731, F732, F733, F734, F735, F736, F737, F738, F739, F740, F741, F742, F743, F744, F745, F746, F747, F748, F749, F358, F360, F361, F362, F363 | F359 | **Lücke** |
| Blindenhilfe (blh) | **Lücke** | F716, F717, F718, F719, F720, F721, F722, F723, F724, F725, F726, F727, F728, F729, F730, F731, F733, F734, F735, F736, F737, F738, F739, F740, F741, F742, F743, F744, F745, F746, F747, F748, F749, F358, F361, F362, F363 | F360 | **Lücke** | F716, F717, F718, F719, F720, F721, F722, F723, F724, F725, F726, F727, F728, F729, F730, F731, F733, F734, F735, F736, F737, F738, F739, F740, F741, F742, F743, F744, F745, F746, F747, F748, F749, F358, F361, F362, F363 | F360 | **Lücke** | F716, F717, F718, F719, F720, F721, F722, F723, F724, F725, F726, F727, F728, F729, F730, F731, F733, F734, F735, F736, F737, F738, F739, F740, F741, F742, F743, F744, F745, F746, F747, F748, F749, F358, F361, F362, F363 | F360 |
| Pflege: weitere Leistungen (pflegeplus) | F301, F303 | F323 | F300 | F301, F303 | F323 | F300 | F301, F303 | F323 | F300, F321, F322 |
| Hilfen zur Arbeit (arbeit) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | – | – | – |
| Zuzahlungsbefreiung (zuzahl) | **Lücke** | F348, F396, F397 | F398 | **Lücke** | F348, F396, F397 | F398 | **Lücke** | F348, F396, F397 | F398 |
| Berufsausbildungsbeihilfe (bab) | **Lücke** | F394 | F395 | **Lücke** | F394 | F395 | – | – | – |

S = Start-Version, V = Vollversion, P = SoLo Pflege & Rente; wahrsc. = wahrscheinlich, möglic. = möglich, unwahr. = unwahrscheinlich.

