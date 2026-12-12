# Fallbibliothek – wie viele Fehler findet sie?

> Erzeugt von `node tools/fallbibliothek-abdeckung.js` – nicht von Hand ändern. Fälle: 30 (Stand 2026-12-12).

**Kurz erklärt:** Wir bauen absichtlich kleine Fehler in die Rechenregeln ein (eine Zahl um 1 verändert, „kleiner“ statt „kleiner oder gleich“ …) und schauen, ob die Fallbibliothek es merkt. Jeder Fehler, den sie nicht merkt („überlebt“), zeigt eine Lücke: Dafür fehlt ein Fall. Dazu zählen wir, welche Grenzen von beiden Seiten geprüft sind und welche Leistungskarte mit welcher Einstufung in welcher Fassung vorkommt.

## Übersicht

| Messung | Heute | Mindestwert | |
|---|---|---|---|
| Eingebaute Fehler aus dem Mutationstest (`tools/mutationstest.js`, nur `src/rules.js`) gefangen | 8 von 128 = **6,3 %** | 6,2 % | ok |
| Automatisch erzeugte Fehler (Werte ±1/×1,1, Vergleiche gedreht) gefangen | 63 von 1500 = **4,2 %** | 4,2 % | ok |
| Grenzen mit mindestens einem Fall | 0 | 0 | |
| Grenzen mit Fällen auf beiden Seiten | 0 | 0 | |
| Karte × Einstufung abgedeckt: Start-Version | 19 von 96 = 19,8 % | 19 | |
| Karte × Einstufung abgedeckt: Vollversion | 19 von 96 = 19,8 % | 19 | |
| Karte × Einstufung abgedeckt: SoLo Pflege & Rente | 9 von 48 = 18,8 % | 9 | |

Regel: **Jede überlebende Mutation wird ein Fall** (mit Beleg von außen, siehe `docs/PRUEFUNGEN.md`, Abschnitt „Fallbibliothek“). Mindestwerte stehen in `test/fallbibliothek/abdeckung-mindest.json` und werden nur erhöht.

## a) Eingebaute Fehler

Lauf: 1500 von 1812 möglichen eigenen Fehlern (1381 Wert-Änderungen, 431 Vergleiche; Stichprobe Seed 20261212, `FB_MUT_ANZAHL=1500`), Dauer 196 s.

| Art der eigenen Fehler | gefangen | geprüft | Quote |
|---|---|---|---|
| Wert ±1 | 24 | 605 | 4 % |
| Wert ×1,1 | 26 | 536 | 4,9 % |
| Vergleich | 13 | 359 | 3,6 % |

„Wert ±1“ fällt oft nur auf, wenn ein Fall genau auf der Grenze liegt; bei Beträgen mit Toleranz (z. B. ± 10 €) bleibt er unbemerkt. „Wert ×1,1“ zeigt, ob ein Wert überhaupt von einem Fall berührt wird.
Nicht jede überlebende Mutation ist eine echte Lücke: Manche Werte nutzt die App nur in Texten oder erst ab 2027, manche Vergleiche ändern das Ergebnis nie (z. B. `x > 0` bei ganzen Beträgen über 0). Solche Zeilen beim Abarbeiten kurz begründen.

### Überlebende je Bereich (eigene Fehler)

| Bereich (Tabelle R bzw. Funktion) | überlebt | geprüft |
|---|---|---|
| wbsLand | 163 | 163 |
| landBlind | 77 | 77 |
| lohn | 70 | 70 |
| alg | 57 | 57 |
| kiz | 55 | 61 |
| wbsStufen | 55 | 55 |
| bafoeg | 50 | 50 |
| wbs | 45 | 45 |
| beh | 43 | 43 |
| derive | 41 | 46 |
| eg | 40 | 40 |
| rag | 34 | 34 |
| kkg | 26 | 26 |
| wgAbzug | 20 | 21 |
| wgAbzugAuszahlung | 18 | 18 |
| mehr | 16 | 19 |
| estr2027 | 14 | 14 |
| kizRechnung0 | 14 | 17 |
| pflegePausch | 14 | 14 |
| grundsicherungAlter | 13 | 13 |
| uvg | 13 | 16 |
| wohngeld | 13 | 13 |
| emHinzu | 12 | 12 |
| krank | 12 | 12 |
| sgb2 | 12 | 12 |
| steuer | 12 | 12 |
| essenTag | 11 | 11 |
| ggeldRechnung | 11 | 11 |
| grundsicherung | 10 | 10 |
| pfaendung | 10 | 10 |
| sgb2Eigentum | 10 | 10 |
| wbsBund | 10 | 10 |
| alg10 | 9 | 9 |
| famgeld | 9 | 9 |
| mutter | 9 | 9 |
| pflegeTages | 9 | 9 |
| uvgKarte | 9 | 11 |
| wgHoechst | 9 | 9 |
| ggeldRechnung0 | 8 | 8 |
| pflegeHeim | 8 | 11 |
| pflegeHeimZuschlag | 8 | 8 |
| regelbedarf | 8 | 14 |
| zukunft | 8 | 8 |
| evaluateKern | 7 | 7 |
| grundrente | 7 | 7 |
| hilfeLebensunterhalt | 7 | 7 |
| krankengeld | 7 | 7 |
| lerzg | 7 | 7 |
| lohnsteuerMonat | 7 | 7 |
| wfbm | 7 | 7 |
| wohngeld0 | 7 | 7 |
| kap | 6 | 6 |
| offen | 6 | 6 |
| pauschbetrag | 6 | 6 |
| witwenrente | 6 | 6 |
| asylbewerber0 | 5 | 5 |
| bafoeg0 | 5 | 5 |
| blindengeld0 | 5 | 5 |
| blindenhilfe | 5 | 5 |
| famvers | 5 | 5 |
| gr | 5 | 5 |
| pflege43a | 5 | 5 |
| pflegeHmZuzahl | 5 | 5 |
| schwerbRente | 5 | 5 |
| uzWG | 5 | 5 |
| vorsorge | 5 | 5 |
| wegeLage | 5 | 5 |
| wgEinkommen | 5 | 5 |
| wgWerbung | 5 | 5 |
| asylblg | 4 | 4 |
| bildungTeilhabe | 4 | 4 |
| blhBetrag | 4 | 4 |
| bruttoAusNetto | 4 | 4 |
| elterngeld0 | 4 | 4 |
| evaluate | 4 | 4 |
| gsaArbeit | 4 | 4 |
| kizRechnung | 4 | 4 |
| srente | 4 | 4 |
| ausweis0 | 3 | 3 |
| bafSchaetz | 3 | 3 |
| besondere | 3 | 3 |
| bruttoAusNettoRente | 3 | 3 |
| egFrei | 3 | 3 |
| elterngeldFrei | 3 | 3 |
| entlastungsbudget | 3 | 3 |
| hzp | 3 | 3 |
| kindergeld | 3 | 4 |
| minijob | 3 | 3 |
| minijob2027 | 3 | 3 |
| nettosJe | 3 | 3 |
| pflege | 3 | 14 |
| pflegeHm | 3 | 3 |
| pflegeSach | 3 | 11 |
| schaetzNetto | 3 | 3 |
| schonUnterhalten | 3 | 3 |
| sgb2Freibetrag | 3 | 3 |
| sofortzuschlag | 3 | 3 |
| st56 | 3 | 3 |
| tarif | 3 | 3 |
| unterhaltAnrechenbar | 3 | 3 |
| versPauschale | 3 | 3 |
| wege | 3 | 3 |
| wgKindFrei | 3 | 3 |
| autoPruefen | 2 | 2 |
| bafEink | 2 | 2 |
| bafUnsicher | 2 | 2 |
| barbetragQuote | 2 | 2 |
| blh | 2 | 2 |
| egNettoAmtlich | 2 | 2 |
| elterngeldBerechnen | 2 | 2 |
| emrenteJung | 2 | 2 |
| je | 2 | 2 |
| nettoSpanne | 2 | 2 |
| pflegeFuer | 2 | 2 |
| pflegeplus | 2 | 2 |
| pflegeUnterst | 2 | 2 |
| sgb2Freibetrag2b | 2 | 2 |
| stufenTx | 2 | 2 |
| vermBald | 2 | 2 |
| vermGrenzen | 2 | 2 |
| wgUeber12 | 2 | 2 |
| wgVorsichtig | 2 | 2 |
| altersrenteMoeglich | 1 | 1 |
| anteilig | 1 | 1 |
| bafAnrElternSpanne | 1 | 1 |
| bafBedarf | 1 | 1 |
| bafEink21 | 1 | 1 |
| bafoegAlter | 1 | 1 |
| bafPers | 1 | 1 |
| bafSchaetzIch | 1 | 1 |
| bafZahl | 1 | 1 |
| elterngeld | 1 | 1 |
| erwerbsminderungsrente | 1 | 1 |
| est27 | 1 | 1 |
| euAusschluss | 1 | 1 |
| ggeldUvgOffen | 1 | 1 |
| gsaEinkommen | 1 | 1 |
| hatBeh | 1 | 1 |
| haushaltsFreibetrag | 1 | 2 |
| hilfeZurPflege | 1 | 1 |
| jahresSteuer | 1 | 1 |
| kartenHinweise | 1 | 1 |
| kinderkrankengeld | 1 | 1 |
| kindOhneKiz | 1 | 1 |
| kizBezugAnwenden | 1 | 1 |
| kizMinderungEltern | 1 | 1 |
| mutterschaftsgeld | 1 | 1 |
| nettoLohn | 1 | 1 |
| num | 1 | 1 |
| ohneVor | 1 | 1 |
| pfaendFreibetrag | 1 | 1 |
| pkonto | 1 | 1 |
| roh | 1 | 1 |
| sv27 | 1 | 1 |
| svMonat | 1 | 1 |
| uvgFormel | 1 | 1 |
| uzHinweise | 1 | 1 |
| vPauschAndere | 1 | 1 |
| wbsGrenze | 1 | 1 |
| wbsWerbung | 1 | 1 |
| wegA | 1 | 1 |
| wgCap | 1 | 1 |
| wgHeiz | 1 | 1 |
| wgMiete | 1 | 2 |
| zuzahlung | 1 | 1 |
| but | 0 | 6 |
| landespflegegeld | 0 | 1 |
| lpg | 0 | 2 |

### Überlebende Fehler aus dem Mutationstest

| Zeile `src/rules.js` | Fehler |
|---|---|
| 3486 | Miete: Angemessenheitsgrenze 20 % statt 10 % |
| 1180 | EU: Ausschluss auch nach 5 Jahren |
| 3510 | Auto: teures Auto im SGB XII ohne Rückstufung auf möglich |
| 3500 | Eigentum: Grundsicherungsgeld ohne Einschränkung |
| 2047 | Hilfe zum Lebensunterhalt: Kinder „wahrscheinlich“ ohne Prüfung des Kindeseinkommens |
| 2025 | Hilfe zum Lebensunterhalt: Altersrente vor der Regelaltersgrenze nicht erkannt |
| 1689 | Grenze: Schonvermögen schon genau auf der Grenze verbraucht |
| 1498 | Grenze: Mindesteinkommen Kinderzuschlag genau auf der Grenze nicht erreicht |
| 772 | Wohngeld: ausgezahlte Beträge der ausführlichen Version wie Brutto behandelt |
| 3478 | 2027: antragsloses Kindergeld schon vor dem Inkrafttreten |
| 521 | 2027: SV-Rechengrößen ohne Verkündung |
| 523 | 2027: Kindergeld und Grundfreibetrag des Entwurfs ohne Verkündung |
| 531 | 2027: Familienversicherungs-Grenze ohne Schalter |
| 3676 | Künftige Leistung: keine zweite Rechnung |
| 3439 | Künftige Leistung: Elterngeld auch bei Paaren |
| 3443 | Künftige Leistung: Lohn bleibt zusätzlich |
| 926 | Unterhalt: Abzug SGB II auch ohne Titel |
| 1123 | Unterhalt: kein Abzug SGB II |
| 335 | Unterhalt: Wohngeld-Höchstbetrag je Kind 300 € |
| 823 | Unterhalt: Wohngeld ohne Titel schon vorsichtig abgezogen |
| 2625 | Elterngeld: Untergrenze 65 % fehlt |
| 2624 | Elterngeld: 0,1 Punkte je 4 statt 2 € |
| 2631 | Elterngeld: Mindestbetrag 300 € fehlt |
| 2629 | Elterngeld: Teilzeit-Deckel 2.770 € fehlt |
| 2636 | Elterngeld: Mehrlingszuschlag fehlt |
| 2634 | Elterngeld: ElterngeldPlus ohne Obergrenze (§ 4a Abs. 2 Satz 2) |
| 2630 | Elterngeld: Mindestbeträge beim ElterngeldPlus nicht halbiert |
| 2676 | Elterngeld: 12 statt 14 Monate |
| 2379 | BAföG: Vermögensfreibetrag je Partner und Kind fehlt (§ 29 Abs. 1 Nr. 2, 3) |
| 2380 | BAföG: Kinderbetreuungszuschlag fehlt (§ 14b) |
| 2192 | BAföG: Mindestbetrag 10 € nicht beachtet (§ 51 Abs. 4) |
| 2192 | BAföG: Mindestbetrag ohne Rundung (§ 51 Abs. 3) |
| 2304 | BAföG: Elterneinkommen über dem Freibetrag voll statt zu 50 % angerechnet (Befund 10) |
| 3023 | Blindengeld Bayern: Pflegegrad 4 und 5 mit dem eigenen Pflegegeld (Befund 12) |
| 1996 | Grundsicherung im Alter: Grundrenten-Freibetrag aus der Netto-Rente (Befund 14) |
| 195 | Hilfe zur Pflege: Grenze 1,5 statt 2 Regelsätze |
| 195 | Hilfe zur Pflege: Familienzuschlag 80 % |
| 2810 | Blindenhilfe auch bei Sehbehinderung |
| 215 | Blindenhilfe: 60 % statt 40 % |
| 2817 | Blindenhilfe: Asyl ohne Hinweis |
| 1638 | Asyl: Grundsicherungsgeld nicht ausgeschlossen |
| 1639 | EU-Bürger: Grundsicherungsgeld nicht ausgeschlossen |
| 23 | KiZ: Wohnanteil Paar 2 Kinder 71,4 statt 71 % |
| 1473 | KiZ: Rentner allein mit Kindern unter 15 nicht ausgeschlossen (DA-KiZ D.2) |
| 1546 | KiZ: Kind evtl. 6 Jahre nicht beachtet |
| 296 | WBS: Berlin WBS 180 falsch (1,6 statt 1,8) |
| 3227 | WBS: erreichte Stufe nach Abzügen statt nach Brutto |
| 2621 | Elterngeld: Pauschbetrag § 2c BEEG fehlt |
| 193 | Elterngeld: Pauschbetrag 1.000 € (Schnellrechner) statt 1.230 € (§ 2c Abs. 1 Satz 4 BEEG) |
| 2629 | Elterngeld: Pauschbetrag beim Netto nach der Geburt fehlt (§ 2 Abs. 1 Satz 3 BEEG) |
| 1414 | Wohngeld: Mindesteinkommen ohne das Wohngeld selbst (Befund 1) |
| 1728 | Grundsicherungsgeld: Paar-Vermögen mit Freibetrag der ältesten Person für beide (Befund 2) |
| 1576 | Kinderzuschlag: Hilfebedürftigkeit mit vollem Netto statt bereinigtem Einkommen |
| 2073 | Asyl: Grundsicherung im Alter nicht ausgeschlossen |
| 1269 | Asyl: Wohngeld trotz Asylbewerberleistungen |
| 3204 | Asyl: Wohnberechtigungsschein nicht „unwahrscheinlich“ |
| 1879 | Asyl: Bildung und Teilhabe pauschal nein |
| 2188 | Asyl: BAföG ohne Deckel |
| 1467 | Asyl: Kinderzuschlag nicht ausgeschlossen |
| 3111 | Asyl: Rundfunk-Befreiung fehlt |
| 1232 | Asyl: Kindergeld sicher statt möglich |
| 2797 | Landespflegegeld auch außerhalb Bayerns |
| 1237 | Familiengeld-Hinweis auch außerhalb Bayerns |
| 2998 | Landesblindengeld außerhalb Bayerns wieder „schon vorhanden“ |
| 973 | Minijob-Grenze 2027 nicht umgestellt |
| 2790 | Kinderkrankentage 2027 nicht umgestellt |
| 245 | Mutterschaftsgeld 14 statt 13 € je Tag |
| 2772 | Mutterschaftsgeld auch ohne Arbeit |
| 229 | Landesblindengeld Hessen 800 statt 818,65 € |
| 239 | Blindenhilfe 900 statt 951,92 € |
| 286 | WBS NRW Grenze 25.000 statt 23.540 € |
| 3237 | WBS: falsches „nein“ ohne Reserve |
| 1853 | Kita-Hinweis auch ohne kleine Kinder |
| 1853 | Hort-Hinweis auch ohne Schulkind |
| 120 | ALG I: Sperrzeit 8 statt 12 Wochen |
| 120 | ALG I: Nebeneinkommen 100 statt 165 € |
| 1238 | Kindergeld: Hinweis 21/25 fehlt |
| 1309 | Wohngeld: Elterngeld 300 € zählt doch |
| 810 | Wohngeld: Elterngeld-Freibetrag bei Mehrlingen nicht vervielfacht (§ 10 Abs. 4 BEEG) |
| 780 | Grundsicherungsgeld: Mehrlingszuschlag gilt als Einkommen vor der Geburt (§ 10 Abs. 5 BEEG) |
| 308 | Wohngeld: Freibetrag Kindereinkommen fehlt |
| 1345 | Wohngeld: Lohn der Kinder ohne Arbeitnehmer-Pauschbetrag (§ 14 Abs. 1 WoGG, § 9a EStG) |
| 1349 | Wohngeld: vorsichtige Schätzung mit Pauschbetrag auch über der Minijob-Grenze (Auszahlung statt Brutto) |
| 1346 | Wohngeld: Freibetrag § 17 Nr. 4 WoGG nur einmal statt je Kind |
| 1351 | Wohngeld: Freibetrag der Kinder mindert den Unterhalt desselben Kindes nicht (amtlicher Rechner, Lauf 2612 Nr. 96) |
| 1351 | Wohngeld: Freibetrag der Kinder mindert auch das Einkommen der Eltern (ohne Deckel beim Kinder-Einkommen) |
| 1351 | Wohngeld: Freibetrag § 17 Nr. 4 WoGG höher als die eigenen Einnahmen des Kindes |
| 1996 | Grundsicherung: Grundrentenfreibetrag ohne Deckel |
| 1996 | Grundsicherung: Freibetrag für Betriebs-, Riester- oder private Rente fehlt |
| 1996 | Grundsicherung: Grundrentenfreibetrag auch auf die Betriebsrente |
| 1168 | Kinderzuschlag: anderes Elterneinkommen nur zu 45 % |
| 3123 | Rundfunk: Befreiung bei Blindenhilfe, Hilfe zur Pflege, BAföG fehlt |
| 947 | Grundsicherungsgeld: Versicherungspauschale neben Lohn |
| 947 | Grundsicherungsgeld: Versicherungspauschale über dem anderen Einkommen |
| 947 | Grundsicherungsgeld: kein Rest der Versicherungspauschale bei Lohn unter 30 € |
| 1166 | Kinderzuschlag: Versicherungspauschale des Werkstatt-Beschäftigten mindert das Arbeitslosengeld des Partners |
| 3439 | Künftige Leistung: Krankengeld ohne Betrag verhindert die Rechnung mit Elterngeld |
| 1300 | Wohngeld: Werbungskosten-Pauschbetrag je Einkommen statt je Person |
| 1305 | Wohngeld: § 16-Abzug für „möglich“ je Einkommen statt je Person |
| 1979 | Grundsicherung im Alter: Freibetrag für Arbeit je Einkommen statt je Person |
| 2521 | Arbeitslosengeld: als zweites Einkommen nicht als „beziehst du schon“ erkannt |
| 1957 | Grundsicherung: Freibetrag größer als die Rente |
| 934 | Grundsicherungsgeld: Elterngeld 300 € nicht frei |
| 1069 | Grundsicherungsgeld: Unterhalt ohne Deckel |
| 3023 | Blindengeld: Pflegegrad 2 mit 33 % |
| 3144 | Zuzahlung: chronisch schon ab GdB 50 |
| 2976 | Ausweis: Gleichstellung erst ab 40 |
| 1936 | UVG: Grenze ab 12 Jahren fehlt |
| 1929 | UVG: Waisenrente nicht angerechnet |
| 1914 | UVG: Heirat mit neuem Partner schließt nicht aus |
| 840 | UVG: Einkommen des Kindes ohne Halbierung |
| 98 | Lohn: KV-Arbeitnehmeranteil ermäßigt 7,0 % statt 7,3 % |
| 101 | Rente: Pflege 1,8 % (Arbeitnehmeranteil) statt 3,6 % allein |
| 3604 | Wohngeld läuft: Grundsicherung, Grundsicherungsgeld, Hilfe zum Lebensunterhalt bleiben „wahrscheinlich“ (wgBezugAnwenden) |
| 3689 | Wohngeld läuft: kein Hinweis „nur statt Wohngeld“ (wgBezugAnwenden fehlt) |
| 3628 | Kinderzuschlag läuft: Grundsicherungsgeld bleibt „wahrscheinlich“ (kizBezugAnwenden) |
| 3626 | Kinderzuschlag läuft: Höchstbetrag des Kinderzuschlags nicht abgezogen |
| 3626 | Kinderzuschlag läuft: Wohngeld-Schätzung nicht abgezogen |
| 2476 | Werkstatt: Erwerbsminderungsrente erst nach 21 statt 20 Jahren (ohne Angabe zur Arbeitszeit) |
| 2486 | Werkstatt: Erwerbsminderungsrente schon nach 19 Jahren (mit „weniger als 3 Stunden“) |

Nicht gezählt: 2027: „Ich ziehe aus“ Familienversicherung nach Kalenderjahr (nicht zuständig, src/app.js); Formulare: Anlage KDU fehlt bei Miete (nicht zuständig, src/formulare.js); Formulare: Vorname und Nachname vertauscht (nicht zuständig, src/formulare.js).

### Überlebende eigene Fehler

| Zeile `src/rules.js` | Art | Fehler |
|---|---|---|
| 14 | Wert ±1 | R.regelbedarf.alleinstehend: 563 → 564 |
| 14 | Wert ±1 | R.regelbedarf.kind0: 357 → 358 |
| 14 | Wert ±1 | R.regelbedarf.kind0: 357 → 356 |
| 14 | Wert ±1 | R.regelbedarf.kind14: 471 → 472 |
| 14 | Wert ±1 | R.regelbedarf.kind14: 471 → 470 |
| 14 | Wert ±1 | R.regelbedarf.jungErwachsener: 451 → 452 |
| 14 | Wert ±1 | R.regelbedarf.jungErwachsener: 451 → 450 |
| 14 | Wert ×1,1 | R.regelbedarf.jungErwachsener: 451 → 496 |
| 15 | Wert ±1 | R.kindergeld: 259 → 258 |
| 18 | Wert ±1 | R.kiz.restSicher: 100 → 99 |
| 18 | Wert ±1 | R.kiz.vermZwei: 55000 → 54999 |
| 18 | Wert ±1 | R.kiz.vermDrei: 70000 → 70001 |
| 18 | Wert ±1 | R.kiz.vermDrei: 70000 → 69999 |
| 18 | Wert ×1,1 | R.kiz.vermDrei: 70000 → 77000 |
| 18 | Wert ±1 | R.kiz.vermJeWeiteres: 15000 → 15001 |
| 18 | Wert ±1 | R.kiz.vermJeWeiteres: 15000 → 14999 |
| 18 | Wert ×1,1 | R.kiz.vermJeWeiteres: 15000 → 16500 |
| 18 | Wert ±1 | R.kiz.max: 297 → 298 |
| 18 | Wert ±1 | R.kiz.max: 297 → 296 |
| 18 | Wert ±1 | R.kiz.minAlleinerziehend: 600 → 601 |
| 18 | Wert ±1 | R.kiz.minAlleinerziehend: 600 → 599 |
| 18 | Wert ×1,1 | R.kiz.minAlleinerziehend: 600 → 660 |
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
| 23 | Wert ×1,1 | R.kiz.wohnAllein[1]: 0.77 → 0.7 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[2]: 0.63 → 0.693 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[2]: 0.63 → 0.572727 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[3]: 0.53 → 0.583 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[3]: 0.53 → 0.481818 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[4]: 0.46 → 0.506 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[4]: 0.46 → 0.418182 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[5]: 0.40 → 0.44 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[5]: 0.40 → 0.363636 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[6]: 0.36 → 0.396 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[6]: 0.36 → 0.327273 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[7]: 0.33 → 0.363 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[8]: 0.30 → 0.33 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[8]: 0.30 → 0.272727 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[9]: 0.27 → 0.297 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[9]: 0.27 → 0.245455 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[10]: 0.25 → 0.275 |
| 23 | Wert ×1,1 | R.kiz.wohnAllein[10]: 0.25 → 0.227273 |
| 23 | Wert ±1 | R.kiz.wohnPaar[0]: 1 → 0 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[2]: 0.71 → 0.781 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[4]: 0.55 → 0.605 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[4]: 0.55 → 0.5 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[5]: 0.50 → 0.55 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[5]: 0.50 → 0.454545 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[6]: 0.45 → 0.495 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[6]: 0.45 → 0.409091 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[7]: 0.41 → 0.372727 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[9]: 0.35 → 0.385 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[9]: 0.35 → 0.318182 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[10]: 0.33 → 0.363 |
| 23 | Wert ×1,1 | R.kiz.wohnPaar[10]: 0.33 → 0.3 |
| 26 | Wert ±1 | R.wohngeld.vermoegenErste: 60000 → 60001 |
| 26 | Wert ±1 | R.wohngeld.vermoegenErste: 60000 → 59999 |
| 27 | Wert ±1 | R.wohngeld.vermoegenJeWeitere: 30000 → 29999 |
| 27 | Wert ×1,1 | R.wohngeld.vermoegenJeWeitere: 30000 → 33000 |
| 35 | Wert ×1,1 | R.wohngeld.mindestAnteil: 0.8 → 0.88 |
| 35 | Wert ×1,1 | R.wohngeld.mindestAnteil: 0.8 → 0.727273 |
| 36 | Wert ±1 | R.wohngeld.freibetragBehinderungMonat: 150 → 151 |
| 36 | Wert ±1 | R.wohngeld.freibetragBehinderungMonat: 150 → 149 |
| 36 | Wert ×1,1 | R.wohngeld.freibetragBehinderungMonat: 150 → 165 |
| 37 | Wert ±1 | R.wohngeld.freibetragAlleinerzMonat: 110 → 109 |
| 37 | Wert ×1,1 | R.wohngeld.freibetragAlleinerzMonat: 110 → 121 |
| 38 | Wert ×1,1 | R.wohngeld.abzugMittel: 0.8 → 0.88 |
| 38 | Wert ×1,1 | R.wohngeld.abzugMittel: 0.8 → 0.727273 |
| 40 | Wert ±1 | R.grundsicherung.schonAllein: 10000 → 10001 |
| 40 | Wert ×1,1 | R.grundsicherung.schonAllein: 10000 → 11000 |
| 40 | Wert ±1 | R.grundsicherung.schonPaar: 20000 → 20001 |
| 40 | Wert ±1 | R.grundsicherung.schonPaar: 20000 → 19999 |
| 40 | Wert ×1,1 | R.grundsicherung.schonPaar: 20000 → 22000 |
| 40 | Wert ±1 | R.grundsicherung.knappPuffer: 100 → 101 |
| 40 | Wert ±1 | R.grundsicherung.knappPuffer: 100 → 99 |
| 40 | Wert ±1 | R.grundsicherung.sicherAb: 50 → 51 |
| 40 | Wert ±1 | R.grundsicherung.sicherAb: 50 → 49 |
| 40 | Wert ×1,1 | R.grundsicherung.sicherAb: 50 → 55 |
| 44 | Wert ±1 | R.sofortzuschlag: 25 → 26 |
| 44 | Wert ±1 | R.sofortzuschlag: 25 → 24 |
| 44 | Wert ×1,1 | R.sofortzuschlag: 25 → 28 |
| 48 | Wert ±1 | R.wege.puffer: 50 → 51 |
| 48 | Wert ±1 | R.wege.puffer: 50 → 49 |
| 48 | Wert ×1,1 | R.wege.puffer: 50 → 55 |
| 51 | Wert ±1 | R.sgb2.schon.: 10000 → 10001 |
| 51 | Wert ±1 | R.sgb2.schon.: 10000 → 9999 |
| 51 | Wert ±1 | R.sgb2.schon.<30: 5000 → 5001 |
| 51 | Wert ±1 | R.sgb2.schon.<30: 5000 → 4999 |
| 51 | Wert ×1,1 | R.sgb2.schon.<30: 5000 → 5500 |
| 51 | Wert ±1 | R.sgb2.schon.30-39: 10000 → 10001 |
| 51 | Wert ±1 | R.sgb2.schon.30-39: 10000 → 9999 |
| 51 | Wert ×1,1 | R.sgb2.schon.30-39: 10000 → 11000 |
| 51 | Wert ±1 | R.sgb2.schon.40-49: 12500 → 12501 |
| 51 | Wert ×1,1 | R.sgb2.schon.40-49: 12500 → 13750 |
| 51 | Wert ±1 | R.sgb2.schon.50+: 20000 → 19999 |
| 51 | Wert ×1,1 | R.sgb2.schon.50+: 20000 → 22000 |
| 54 | Wert ±1 | R.minijob: 603 → 604 |
| 54 | Wert ±1 | R.minijob: 603 → 602 |
| 54 | Wert ×1,1 | R.minijob: 603 → 663 |
| 56 | Wert ±1 | R.minijob2027: 633 → 634 |
| 56 | Wert ±1 | R.minijob2027: 633 → 632 |
| 56 | Wert ×1,1 | R.minijob2027: 633 → 696 |
| 70 | Wert ±1 | R.estr2027.kindergeld: 267 → 268 |
| 70 | Wert ±1 | R.estr2027.kindergeld: 267 → 266 |
| 70 | Wert ×1,1 | R.estr2027.kindergeld: 267 → 294 |
| 70 | Wert ±1 | R.estr2027.gfb: 12564 → 12565 |
| 70 | Wert ±1 | R.estr2027.gfb: 12564 → 12563 |
| 70 | Wert ±1 | R.estr2027.kfb: 10056 → 10057 |
| 70 | Wert ±1 | R.estr2027.kfb: 10056 → 10055 |
| 70 | Wert ×1,1 | R.estr2027.kfb: 10056 → 11062 |
| 70 | Wert ±1 | R.estr2027.anPausch: 1430 → 1429 |
| 70 | Wert ×1,1 | R.estr2027.handwerkQuote: 0.15 → 0.165 |
| 70 | Wert ×1,1 | R.estr2027.handwerkQuote: 0.15 → 0.136364 |
| 70 | Wert ±1 | R.estr2027.handwerkMax: 900 → 901 |
| 70 | Wert ±1 | R.estr2027.handwerkMax: 900 → 899 |
| 70 | Wert ×1,1 | R.estr2027.handwerkMax: 900 → 990 |
| 96 | Wert ±1 | R.lohn.pap2026.gfb: 12348 → 12347 |
| 96 | Wert ×1,1 | R.lohn.pap2026.gfb: 12348 → 13583 |
| 96 | Wert ±1 | R.lohn.pap2026.z2: 17800 → 17801 |
| 96 | Wert ±1 | R.lohn.pap2026.z2: 17800 → 17799 |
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
| 97 | Wert ±1 | R.lohn.pap2026.w2: 34939 → 34938 |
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
| 97 | Wert ×1,1 | R.lohn.pap2026.papBbgRV: 101400 → 111540 |
| 97 | Wert ±1 | R.lohn.pap2026.papBbgKV: 69750 → 69751 |
| 97 | Wert ×1,1 | R.lohn.pap2026.papBbgKV: 69750 → 76725 |
| 98 | Wert ×1,1 | R.lohn.pap2026.rvAn: 0.093 → 0.1023 |
| 98 | Wert ×1,1 | R.lohn.pap2026.rvAn: 0.093 → 0.084545 |
| 98 | Wert ×1,1 | R.lohn.pap2026.avAn: 0.013 → 0.011818 |
| 98 | Wert ×1,1 | R.lohn.pap2026.kvBasis: 0.07 → 0.077 |
| 98 | Wert ×1,1 | R.lohn.pap2026.kvBasis: 0.07 → 0.063636 |
| 98 | Wert ×1,1 | R.lohn.pap2026.kvAn: 0.073 → 0.0803 |
| 98 | Wert ×1,1 | R.lohn.pap2026.kvAn: 0.073 → 0.066364 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pv: 0.018 → 0.0198 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pv: 0.018 → 0.016364 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pvSachsen: 0.023 → 0.0253 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pvKinderlos: 0.006 → 0.0066 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pvKinderlos: 0.006 → 0.005455 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pvAbschlag: 0.0025 → 0.00275 |
| 98 | Wert ×1,1 | R.lohn.pap2026.pvAbschlag: 0.0025 → 0.002273 |
| 99 | Wert ±1 | R.lohn.bbg2026.rv: 8450 → 8451 |
| 99 | Wert ±1 | R.lohn.bbg2026.rv: 8450 → 8449 |
| 99 | Wert ×1,1 | R.lohn.bbg2026.rv: 8450 → 9295 |
| 99 | Wert ×1,1 | R.lohn.bbg2026.kv: 5812.5 → 6393.75 |
| 99 | Wert ×1,1 | R.lohn.bbg2026.kv: 5812.5 → 5284.090909 |
| 99 | Wert ±1 | R.lohn.bbg2027.rv: 8850 → 8851 |
| 99 | Wert ×1,1 | R.lohn.bbg2027.rv: 8850 → 9735 |
| 99 | Wert ±1 | R.lohn.bbg2027.kv: 6375 → 6376 |
| 99 | Wert ±1 | R.lohn.bbg2027.kv: 6375 → 6374 |
| 99 | Wert ×1,1 | R.lohn.bbg2027.kv: 6375 → 7013 |
| 100 | Wert ×1,1 | R.lohn.kvz2026: 2.9 → 3.19 |
| 100 | Wert ×1,1 | R.lohn.kvz2026: 2.9 → 2.636364 |
| 100 | Wert ×1,1 | R.lohn.kvz2027: 2.9 → 2.636364 |
| 100 | Wert ±1 | R.lohn.uebergangBis: 2000 → 2001 |
| 100 | Wert ±1 | R.lohn.uebergangBis: 2000 → 1999 |
| 100 | Wert ×1,1 | R.lohn.uebergangBis: 2000 → 2200 |
| 101 | Wert ×1,1 | R.lohn.rente.kvHalb: 0.073 → 0.0803 |
| 101 | Wert ×1,1 | R.lohn.rente.kvHalb: 0.073 → 0.066364 |
| 101 | Wert ×1,1 | R.lohn.rente.pv: 0.036 → 0.032727 |
| 111 | Wert ±1 | R.kap.freiSGB2Jahr: 100 → 101 |
| 111 | Wert ±1 | R.kap.freiSGB2Jahr: 100 → 99 |
| 111 | Wert ×1,1 | R.kap.freiSGB2Jahr: 100 → 110 |
| 111 | Wert ±1 | R.kap.freiWGJahr: 100 → 101 |
| 111 | Wert ±1 | R.kap.freiWGJahr: 100 → 99 |
| 111 | Wert ×1,1 | R.kap.freiWGJahr: 100 → 110 |
| 115 | Wert ±1 | R.famvers.bezug2026: 3955 → 3954 |
| 115 | Wert ×1,1 | R.famvers.bezug2026: 3955 → 4351 |
| 115 | Wert ±1 | R.famvers.bezug2027: 4130 → 4131 |
| 115 | Wert ±1 | R.famvers.bezug2027: 4130 → 4129 |
| 115 | Wert ×1,1 | R.famvers.bezug2027: 4130 → 4543 |
| 116 | Wert ×1,1 | R.pfaendung.grund: 1587.4 → 1746.14 |
| 116 | Wert ×1,1 | R.pfaendung.grund: 1587.4 → 1443.090909 |
| 116 | Wert ×1,1 | R.pfaendung.erste: 597.42 → 657.162 |
| 116 | Wert ×1,1 | R.pfaendung.erste: 597.42 → 543.109091 |
| 116 | Wert ×1,1 | R.pfaendung.weitere: 332.83 → 366.113 |
| 116 | Wert ×1,1 | R.pfaendung.weitere: 332.83 → 302.572727 |
| 116 | Wert ×1,1 | R.pfaendung.hoechst: 4866.3 → 5352.93 |
| 120 | Wert ±1 | R.alg.nebenFrei: 165 → 166 |
| 120 | Wert ±1 | R.alg.nebenFrei: 165 → 164 |
| 120 | Wert ×1,1 | R.alg.nebenFrei: 165 → 182 |
| 120 | Wert ±1 | R.alg.sperrWochen: 12 → 13 |
| 120 | Wert ±1 | R.alg.sperrWochen: 12 → 11 |
| 120 | Wert ×1,1 | R.alg.sperrWochen: 12 → 13 |
| 120 | Wert ×1,1 | R.alg.satz: 0.6 → 0.66 |
| 120 | Wert ×1,1 | R.alg.satz: 0.6 → 0.545455 |
| 120 | Wert ×1,1 | R.alg.satzKind: 0.67 → 0.609091 |
| 120 | Wert ±1 | R.alg.bbg: 8450 → 8451 |
| 120 | Wert ±1 | R.alg.bbg: 8450 → 8449 |
| 120 | Wert ±1 | R.alg.bbg2027: 8850 → 8851 |
| 120 | Wert ×1,1 | R.alg.bbg2027: 8850 → 9735 |
| 120 | Wert ×1,1 | R.alg.netto[0]: 0.6 → 0.66 |
| 120 | Wert ×1,1 | R.alg.netto[0]: 0.6 → 0.545455 |
| 120 | Wert ×1,1 | R.alg.netto[1]: 0.72 → 0.792 |
| 120 | Wert ×1,1 | R.alg.netto[1]: 0.72 → 0.654545 |
| 120 | Wert ×1,1 | R.alg.nettoKlein: 0.8 → 0.88 |
| 120 | Wert ×1,1 | R.alg.nettoKlein: 0.8 → 0.727273 |
| 120 | Wert ±1 | R.alg.kleinBis: 2000 → 1999 |
| 120 | Wert ×1,1 | R.alg.svPausch: 0.2 → 0.22 |
| 120 | Wert ×1,1 | R.alg.svPausch: 0.2 → 0.181818 |
| 120 | Wert ±1 | R.alg.dauer[0][0]: 48 → 47 |
| 120 | Wert ±1 | R.alg.dauer[0][1]: 58 → 59 |
| 120 | Wert ±1 | R.alg.dauer[0][1]: 58 → 57 |
| 120 | Wert ×1,1 | R.alg.dauer[0][1]: 58 → 64 |
| 120 | Wert ±1 | R.alg.dauer[0][2]: 24 → 25 |
| 120 | Wert ±1 | R.alg.dauer[0][2]: 24 → 23 |
| 120 | Wert ×1,1 | R.alg.dauer[0][2]: 24 → 26 |
| 120 | Wert ±1 | R.alg.dauer[1][1]: 55 → 54 |
| 120 | Wert ×1,1 | R.alg.dauer[1][1]: 55 → 61 |
| 120 | Wert ±1 | R.alg.dauer[1][2]: 18 → 19 |
| 120 | Wert ±1 | R.alg.dauer[1][2]: 18 → 17 |
| 120 | Wert ×1,1 | R.alg.dauer[1][2]: 18 → 20 |
| 120 | Wert ±1 | R.alg.dauer[2][0]: 30 → 31 |
| 120 | Wert ×1,1 | R.alg.dauer[2][0]: 30 → 33 |
| 120 | Wert ±1 | R.alg.dauer[2][2]: 15 → 14 |
| 120 | Wert ×1,1 | R.alg.dauer[2][2]: 15 → 17 |
| 120 | Wert ±1 | R.alg.dauer[3][0]: 24 → 23 |
| 120 | Wert ×1,1 | R.alg.dauer[3][0]: 24 → 26 |
| 120 | Wert ±1 | R.alg.dauer[3][1]: 0 → 1 |
| 120 | Wert ±1 | R.alg.dauer[3][2]: 12 → 13 |
| 120 | Wert ×1,1 | R.alg.dauer[3][2]: 12 → 13 |
| 120 | Wert ±1 | R.alg.dauer[4][0]: 20 → 19 |
| 120 | Wert ×1,1 | R.alg.dauer[4][0]: 20 → 22 |
| 120 | Wert ±1 | R.alg.dauer[4][1]: 0 → 1 |
| 120 | Wert ±1 | R.alg.dauer[4][2]: 10 → 9 |
| 120 | Wert ±1 | R.alg.dauer[5][0]: 16 → 17 |
| 120 | Wert ±1 | R.alg.dauer[5][0]: 16 → 15 |
| 120 | Wert ±1 | R.alg.dauer[5][1]: 0 → 1 |
| 120 | Wert ±1 | R.alg.dauer[5][2]: 8 → 9 |
| 120 | Wert ±1 | R.alg.dauer[6][0]: 12 → 13 |
| 120 | Wert ±1 | R.alg.dauer[6][0]: 12 → 11 |
| 120 | Wert ×1,1 | R.alg.dauer[6][0]: 12 → 13 |
| 120 | Wert ±1 | R.alg.dauer[6][1]: 0 → 1 |
| 120 | Wert ±1 | R.alg.dauer[6][2]: 6 → 7 |
| 120 | Wert ±1 | R.alg.dauer[6][2]: 6 → 5 |
| 124 | Wert ×1,1 | R.krank.satz: 0.7 → 0.77 |
| 124 | Wert ×1,1 | R.krank.satz: 0.7 → 0.636364 |
| 124 | Wert ×1,1 | R.krank.nettoMax: 0.9 → 0.99 |
| 124 | Wert ×1,1 | R.krank.nettoMax: 0.9 → 0.818182 |
| 124 | Wert ×1,1 | R.krank.bbg: 5812.5 → 6393.75 |
| 124 | Wert ×1,1 | R.krank.bbg: 5812.5 → 5284.090909 |
| 124 | Wert ±1 | R.krank.bbg2027: 6375 → 6376 |
| 124 | Wert ±1 | R.krank.bbg2027: 6375 → 6374 |
| 124 | Wert ×1,1 | R.krank.bbg2027: 6375 → 7013 |
| 124 | Wert ×1,1 | R.krank.abzug: 0.125 → 0.113636 |
| 124 | Wert ±1 | R.krank.wochen: 78 → 79 |
| 124 | Wert ±1 | R.krank.wochen: 78 → 77 |
| 126 | Wert ±1 | R.versPauschale: 30 → 31 |
| 126 | Wert ±1 | R.versPauschale: 30 → 29 |
| 126 | Wert ×1,1 | R.versPauschale: 30 → 33 |
| 128 | Wert ±1 | R.asylblg.vermFrei: 200 → 201 |
| 128 | Wert ±1 | R.asylblg.vermFrei: 200 → 199 |
| 128 | Wert ×1,1 | R.asylblg.lohnFrei: 0.25 → 0.275 |
| 128 | Wert ×1,1 | R.asylblg.lohnFrei: 0.25 → 0.227273 |
| 130 | Wert ±1 | R.elterngeldFrei: 300 → 301 |
| 130 | Wert ±1 | R.elterngeldFrei: 300 → 299 |
| 130 | Wert ×1,1 | R.elterngeldFrei: 300 → 330 |
| 135 | Wert ±1 | R.wfbm.afoeg: 52 → 51 |
| 135 | Wert ×1,1 | R.wfbm.afoeg: 52 → 57 |
| 135 | Wert ±1 | R.wfbm.achtel: 1 → 2 |
| 135 | Wert ±1 | R.wfbm.achtel: 1 → 0 |
| 135 | Wert ±1 | R.wfbm.achtel: 8 → 9 |
| 135 | Wert ×1,1 | R.wfbm.rest: 0.5 → 0.55 |
| 135 | Wert ×1,1 | R.wfbm.rest: 0.5 → 0.454545 |
| 135 | Wert ×1,1 | R.gsaArbeit.quote: 0.3 → 0.33 |
| 135 | Wert ×1,1 | R.gsaArbeit.quote: 0.3 → 0.272727 |
| 135 | Wert ×1,1 | R.gsaArbeit.max: 0.5 → 0.55 |
| 135 | Wert ×1,1 | R.gsaArbeit.max: 0.5 → 0.454545 |
| 138 | Wert ±1 | R.offen.essen: 90 → 91 |
| 138 | Wert ±1 | R.offen.essen: 90 → 89 |
| 138 | Wert ×1,1 | R.offen.essen: 90 → 99 |
| 138 | Wert ±1 | R.offen.elternKdu: 300 → 301 |
| 138 | Wert ±1 | R.offen.elternKdu: 300 → 299 |
| 138 | Wert ±1 | R.offen.heimKdu: 700 → 699 |
| 144 | Wert ±1 | R.essenTag.2026: 137 → 138 |
| 144 | Wert ±1 | R.essenTag.2026: 137 → 136 |
| 144 | Wert ×1,1 | R.essenTag.2026: 137 → 151 |
| 144 | Wert ±1 | R.essenTag.2026: 30 → 31 |
| 144 | Wert ±1 | R.essenTag.2026: 30 → 29 |
| 144 | Wert ×1,1 | R.essenTag.2026: 30 → 33 |
| 144 | Wert ±1 | R.essenTag.2027: 141 → 142 |
| 144 | Wert ±1 | R.essenTag.2027: 141 → 140 |
| 144 | Wert ±1 | R.essenTag.2027: 30 → 31 |
| 144 | Wert ±1 | R.essenTag.2027: 30 → 29 |
| 144 | Wert ×1,1 | R.essenTag.2027: 30 → 33 |
| 146 | Wert ×1,1 | R.mehr.aeJeKind: 0.12 → 0.132 |
| 146 | Wert ×1,1 | R.mehr.aeMax: 0.6 → 0.66 |
| 146 | Wert ×1,1 | R.mehr.aeMax: 0.6 → 0.545455 |
| 146 | Wert ×1,1 | R.mehr.teilhabe: 0.35 → 0.385 |
| 146 | Wert ×1,1 | R.mehr.teilhabe: 0.35 → 0.318182 |
| 146 | Wert ×1,1 | R.mehr.schwanger: 0.17 → 0.187 |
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
| 151 | Wert ±1 | R.pflegeSach.4: 1859 → 1860 |
| 151 | Wert ±1 | R.pflegeSach.4: 1859 → 1858 |
| 151 | Wert ×1,1 | R.pflegeSach.4: 1859 → 2045 |
| 151 | Wert ±1 | R.pflegeTages.2: 721 → 722 |
| 151 | Wert ±1 | R.pflegeTages.2: 721 → 720 |
| 151 | Wert ×1,1 | R.pflegeTages.2: 721 → 793 |
| 151 | Wert ±1 | R.pflegeTages.3: 1357 → 1358 |
| 151 | Wert ±1 | R.pflegeTages.3: 1357 → 1356 |
| 151 | Wert ×1,1 | R.pflegeTages.3: 1357 → 1493 |
| 151 | Wert ±1 | R.pflegeTages.4: 1685 → 1686 |
| 151 | Wert ±1 | R.pflegeTages.4: 1685 → 1684 |
| 151 | Wert ±1 | R.pflegeTages.5: 2085 → 2086 |
| 151 | Wert ±1 | R.entlastungsbudget: 3539 → 3540 |
| 151 | Wert ±1 | R.entlastungsbudget: 3539 → 3538 |
| 151 | Wert ×1,1 | R.entlastungsbudget: 3539 → 3893 |
| 156 | Wert ±1 | R.pflegeHeim.1: 131 → 132 |
| 156 | Wert ±1 | R.pflegeHeim.1: 131 → 130 |
| 156 | Wert ×1,1 | R.pflegeHeim.2: 805 → 886 |
| 156 | Wert ±1 | R.pflegeHeim.3: 1319 → 1320 |
| 156 | Wert ±1 | R.pflegeHeim.3: 1319 → 1318 |
| 156 | Wert ×1,1 | R.pflegeHeim.3: 1319 → 1451 |
| 156 | Wert ±1 | R.pflegeHeim.5: 2096 → 2097 |
| 156 | Wert ±1 | R.pflegeHeim.5: 2096 → 2095 |
| 156 | Wert ±1 | R.pflegeHeimZuschlag[0]: 15 → 16 |
| 156 | Wert ±1 | R.pflegeHeimZuschlag[0]: 15 → 14 |
| 156 | Wert ×1,1 | R.pflegeHeimZuschlag[1]: 30 → 33 |
| 156 | Wert ±1 | R.pflegeHeimZuschlag[2]: 50 → 51 |
| 156 | Wert ±1 | R.pflegeHeimZuschlag[2]: 50 → 49 |
| 156 | Wert ×1,1 | R.pflegeHeimZuschlag[2]: 50 → 55 |
| 156 | Wert ±1 | R.pflegeHeimZuschlag[3]: 75 → 74 |
| 156 | Wert ×1,1 | R.pflegeHeimZuschlag[3]: 75 → 83 |
| 156 | Wert ±1 | R.pflege43a.quote: 15 → 16 |
| 156 | Wert ±1 | R.pflege43a.quote: 15 → 14 |
| 156 | Wert ×1,1 | R.pflege43a.quote: 15 → 17 |
| 156 | Wert ±1 | R.pflege43a.max: 278 → 279 |
| 156 | Wert ±1 | R.pflege43a.max: 278 → 277 |
| 160 | Wert ±1 | R.pflegePausch.2: 600 → 601 |
| 160 | Wert ±1 | R.pflegePausch.2: 600 → 599 |
| 160 | Wert ×1,1 | R.pflegePausch.2: 600 → 660 |
| 160 | Wert ±1 | R.pflegePausch.3: 1100 → 1101 |
| 160 | Wert ±1 | R.pflegePausch.3: 1100 → 1099 |
| 160 | Wert ×1,1 | R.pflegePausch.3: 1100 → 1210 |
| 160 | Wert ±1 | R.pflegePausch.4: 1800 → 1801 |
| 160 | Wert ±1 | R.pflegePausch.4: 1800 → 1799 |
| 160 | Wert ×1,1 | R.pflegePausch.4: 1800 → 1980 |
| 160 | Wert ±1 | R.pflegePausch.5: 1800 → 1799 |
| 160 | Wert ×1,1 | R.pflegePausch.5: 1800 → 1980 |
| 160 | Wert ±1 | R.pflegePausch.H: 1800 → 1801 |
| 160 | Wert ±1 | R.pflegePausch.H: 1800 → 1799 |
| 160 | Wert ×1,1 | R.pflegePausch.H: 1800 → 1980 |
| 164 | Wert ±1 | R.pflegeHm: 42 → 43 |
| 164 | Wert ±1 | R.pflegeHm: 42 → 41 |
| 164 | Wert ×1,1 | R.pflegeHm: 42 → 46 |
| 164 | Wert ±1 | R.schonUnterhalten: 500 → 501 |
| 164 | Wert ±1 | R.schonUnterhalten: 500 → 499 |
| 164 | Wert ×1,1 | R.schonUnterhalten: 500 → 550 |
| 164 | Wert ×1,1 | R.steuer.quote: 0.2 → 0.22 |
| 164 | Wert ×1,1 | R.steuer.quote: 0.2 → 0.181818 |
| 164 | Wert ±1 | R.steuer.minijob: 510 → 511 |
| 164 | Wert ±1 | R.steuer.hnd: 4000 → 4001 |
| 164 | Wert ±1 | R.steuer.hnd: 4000 → 3999 |
| 164 | Wert ×1,1 | R.steuer.hnd: 4000 → 4400 |
| 164 | Wert ±1 | R.steuer.handwerk: 1200 → 1201 |
| 164 | Wert ±1 | R.steuer.handwerk: 1200 → 1199 |
| 164 | Wert ×1,1 | R.steuer.handwerk: 1200 → 1320 |
| 164 | Wert ±1 | R.steuer.anPausch: 1230 → 1231 |
| 164 | Wert ±1 | R.steuer.anPausch: 1230 → 1229 |
| 164 | Wert ×1,1 | R.steuer.anPausch: 1230 → 1353 |
| 167 | Wert ±1 | R.srente.frei: 65 → 64 |
| 167 | Wert ±1 | R.srente.frueher: 3 → 4 |
| 167 | Wert ×1,1 | R.srente.bis1951: 63 → 69 |
| 167 | Wert ×1,1 | R.srente.abschlag: 10.8 → 11.88 |
| 193 | Wert ±1 | R.eg.pausch: 1230 → 1231 |
| 193 | Wert ±1 | R.eg.pausch: 1230 → 1229 |
| 193 | Wert ×1,1 | R.eg.pausch: 1230 → 1353 |
| 193 | Wert ±1 | R.eg.pausch: 12 → 13 |
| 193 | Wert ±1 | R.eg.pausch: 12 → 11 |
| 193 | Wert ×1,1 | R.eg.pausch: 12 → 13 |
| 193 | Wert ×1,1 | R.eg.bonus: 0.1 → 0.11 |
| 193 | Wert ×1,1 | R.eg.bonus: 0.1 → 0.090909 |
| 193 | Wert ±1 | R.eg.bonusMin: 75 → 76 |
| 193 | Wert ±1 | R.eg.bonusMin: 75 → 74 |
| 193 | Wert ×1,1 | R.eg.bonusMin: 75 → 83 |
| 193 | Wert ±1 | R.eg.min: 300 → 301 |
| 193 | Wert ±1 | R.eg.min: 300 → 299 |
| 193 | Wert ×1,1 | R.eg.min: 300 → 330 |
| 193 | Wert ±1 | R.eg.max: 1800 → 1799 |
| 193 | Wert ×1,1 | R.eg.max: 1800 → 1980 |
| 193 | Wert ×1,1 | R.eg.satz: 0.67 → 0.737 |
| 193 | Wert ×1,1 | R.eg.satz: 0.67 → 0.609091 |
| 193 | Wert ×1,1 | R.eg.satzHoch: 0.65 → 0.715 |
| 193 | Wert ×1,1 | R.eg.satzHoch: 0.65 → 0.590909 |
| 193 | Wert ±1 | R.eg.grenzeUnten: 1000 → 1001 |
| 193 | Wert ×1,1 | R.eg.grenzeUnten: 1000 → 1100 |
| 193 | Wert ±1 | R.eg.grenzeOben: 1200 → 1201 |
| 193 | Wert ±1 | R.eg.grenzeOben: 1200 → 1199 |
| 193 | Wert ×1,1 | R.eg.grenzeOben: 1200 → 1320 |
| 193 | Wert ±1 | R.eg.partner: 2 → 3 |
| 193 | Wert ±1 | R.eg.partner: 2 → 1 |
| 193 | Wert ±1 | R.eg.einkommenGrenze: 175000 → 175001 |
| 193 | Wert ±1 | R.eg.einkommenGrenze: 175000 → 174999 |
| 193 | Wert ×1,1 | R.eg.einkommenGrenze: 175000 → 192500 |
| 193 | Wert ±1 | R.eg.deckel: 2770 → 2771 |
| 193 | Wert ±1 | R.eg.deckel: 2770 → 2769 |
| 193 | Wert ×1,1 | R.eg.deckel: 2770 → 3047 |
| 193 | Wert ±1 | R.eg.mehrling: 300 → 301 |
| 193 | Wert ±1 | R.eg.mehrling: 300 → 299 |
| 193 | Wert ×1,1 | R.eg.mehrling: 300 → 330 |
| 193 | Wert ×1,1 | R.eg.svPausch: 0.09 → 0.099 |
| 193 | Wert ×1,1 | R.eg.svPausch: 0.09 → 0.081818 |
| 193 | Wert ×1,1 | R.eg.svPausch: 0.10 → 0.11 |
| 193 | Wert ×1,1 | R.eg.svPausch: 0.02 → 0.022 |
| 195 | Wert ±1 | R.hzp.grund: 2 → 3 |
| 195 | Wert ±1 | R.hzp.grund: 2 → 1 |
| 195 | Wert ×1,1 | R.hzp.familie: 0.7 → 0.636364 |
| 198 | Wert ×1,1 | R.barbetragQuote: 0.27 → 0.297 |
| 198 | Wert ×1,1 | R.barbetragQuote: 0.27 → 0.245455 |
| 201 | Wert ±1 | R.pflegeHmZuzahl.quote: 10 → 11 |
| 201 | Wert ±1 | R.pflegeHmZuzahl.quote: 10 → 9 |
| 201 | Wert ×1,1 | R.pflegeHmZuzahl.quote: 10 → 11 |
| 201 | Wert ±1 | R.pflegeHmZuzahl.max: 25 → 26 |
| 201 | Wert ×1,1 | R.pflegeHmZuzahl.max: 25 → 28 |
| 204 | Wert ±1 | R.sgb2Eigentum.haus: 140 → 141 |
| 204 | Wert ±1 | R.sgb2Eigentum.haus: 140 → 139 |
| 204 | Wert ×1,1 | R.sgb2Eigentum.haus: 140 → 154 |
| 204 | Wert ±1 | R.sgb2Eigentum.wohnung: 130 → 131 |
| 204 | Wert ±1 | R.sgb2Eigentum.wohnung: 130 → 129 |
| 204 | Wert ×1,1 | R.sgb2Eigentum.wohnung: 130 → 143 |
| 204 | Wert ±1 | R.sgb2Eigentum.personen: 4 → 5 |
| 204 | Wert ±1 | R.sgb2Eigentum.personen: 4 → 3 |
| 204 | Wert ±1 | R.sgb2Eigentum.je: 20 → 19 |
| 204 | Wert ×1,1 | R.sgb2Eigentum.je: 20 → 22 |
| 208 | Wert ±1 | R.emHinzu.voll: 14 → 15 |
| 208 | Wert ±1 | R.emHinzu.voll: 14 → 13 |
| 208 | Wert ×1,1 | R.emHinzu.voll: 14 → 15 |
| 208 | Wert ±1 | R.emHinzu.voll: 3 → 4 |
| 208 | Wert ±1 | R.emHinzu.voll: 8 → 9 |
| 208 | Wert ±1 | R.emHinzu.teilMin: 14 → 15 |
| 208 | Wert ±1 | R.emHinzu.teilMin: 14 → 13 |
| 208 | Wert ×1,1 | R.emHinzu.teilMin: 14 → 15 |
| 208 | Wert ±1 | R.emHinzu.teilMin: 6 → 7 |
| 208 | Wert ±1 | R.emHinzu.teilMin: 6 → 5 |
| 208 | Wert ±1 | R.emHinzu.teilMin: 8 → 9 |
| 208 | Wert ±1 | R.emHinzu.teilMin: 8 → 7 |
| 212 | Wert ×1,1 | R.witwenrente.frei: 1122.53 → 1234.783 |
| 212 | Wert ×1,1 | R.witwenrente.frei: 1122.53 → 1020.481818 |
| 212 | Wert ×1,1 | R.witwenrente.kind: 238.11 → 261.921 |
| 212 | Wert ±1 | R.witwenrente.quote: 40 → 41 |
| 212 | Wert ±1 | R.witwenrente.quote: 40 → 39 |
| 212 | Wert ×1,1 | R.witwenrente.quote: 40 → 44 |
| 215 | Wert ×1,1 | R.blh.einsatzUeber: 0.4 → 0.44 |
| 215 | Wert ×1,1 | R.blh.einsatzUeber: 0.4 → 0.363636 |
| 229 | Wert ±1 | R.landBlind.von: 350 → 351 |
| 229 | Wert ±1 | R.landBlind.von: 350 → 349 |
| 229 | Wert ×1,1 | R.landBlind.von: 350 → 385 |
| 229 | Wert ±1 | R.landBlind.bis: 952 → 953 |
| 229 | Wert ±1 | R.landBlind.bis: 952 → 951 |
| 229 | Wert ±1 | R.landBlind.land.BW: 410 → 411 |
| 229 | Wert ±1 | R.landBlind.land.BW: 410 → 409 |
| 229 | Wert ×1,1 | R.landBlind.land.BW: 410 → 451 |
| 229 | Wert ×1,1 | R.landBlind.land.BE: 761.54 → 837.694 |
| 229 | Wert ×1,1 | R.landBlind.land.BB: 443.03 → 487.333 |
| 229 | Wert ×1,1 | R.landBlind.land.BB: 443.03 → 402.754545 |
| 229 | Wert ×1,1 | R.landBlind.land.HB: 559.73 → 615.703 |
| 229 | Wert ×1,1 | R.landBlind.land.HB: 559.73 → 508.845455 |
| 229 | Wert ×1,1 | R.landBlind.land.HH: 724.99 → 797.489 |
| 229 | Wert ×1,1 | R.landBlind.land.HH: 724.99 → 659.081818 |
| 229 | Wert ×1,1 | R.landBlind.land.HE: 818.65 → 900.515 |
| 229 | Wert ±1 | R.landBlind.land.MV: 430 → 431 |
| 229 | Wert ±1 | R.landBlind.land.MV: 430 → 429 |
| 229 | Wert ×1,1 | R.landBlind.land.MV: 430 → 473 |
| 229 | Wert ±1 | R.landBlind.land.NI: 450 → 451 |
| 229 | Wert ±1 | R.landBlind.land.NI: 450 → 449 |
| 229 | Wert ×1,1 | R.landBlind.land.NI: 450 → 495 |
| 229 | Wert ±1 | R.landBlind.land.RP: 410 → 409 |
| 229 | Wert ×1,1 | R.landBlind.land.RP: 410 → 451 |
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
| 233 | Wert ×1,1 | R.landBlind.kind.BW: 205 → 226 |
| 233 | Wert ×1,1 | R.landBlind.kind.BE: 761.54 → 837.694 |
| 233 | Wert ×1,1 | R.landBlind.kind.BE: 761.54 → 692.309091 |
| 233 | Wert ×1,1 | R.landBlind.kind.BB: 221.51 → 243.661 |
| 233 | Wert ×1,1 | R.landBlind.kind.HB: 279.87 → 254.427273 |
| 233 | Wert ×1,1 | R.landBlind.kind.HH: 724.99 → 659.081818 |
| 233 | Wert ×1,1 | R.landBlind.kind.HE: 476.78 → 524.458 |
| 233 | Wert ×1,1 | R.landBlind.kind.HE: 476.78 → 433.436364 |
| 233 | Wert ×1,1 | R.landBlind.kind.MV: 273.05 → 300.355 |
| 233 | Wert ×1,1 | R.landBlind.kind.MV: 273.05 → 248.227273 |
| 233 | Wert ±1 | R.landBlind.kind.NI: 450 → 449 |
| 233 | Wert ×1,1 | R.landBlind.kind.NI: 450 → 495 |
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
| 233 | Wert ×1,1 | R.landBlind.kind.TH: 472 → 519 |
| 234 | Wert ±1 | R.landBlind.kindSN.unter: 285 → 286 |
| 234 | Wert ±1 | R.landBlind.kindSN.unter: 285 → 284 |
| 234 | Wert ±1 | R.landBlind.kindSN.ab: 380 → 381 |
| 234 | Wert ±1 | R.landBlind.kindSN.ab: 380 → 379 |
| 234 | Wert ×1,1 | R.landBlind.kindSN.ab: 380 → 418 |
| 234 | Wert ±1 | R.landBlind.kindSN.alter: 14 → 15 |
| 234 | Wert ±1 | R.landBlind.kindSN.alter: 14 → 13 |
| 234 | Wert ×1,1 | R.landBlind.kindSN.alter: 14 → 15 |
| 236 | Wert ±1 | R.landBlind.nw.ab60: 473 → 474 |
| 236 | Wert ±1 | R.landBlind.nw.ab60: 473 → 472 |
| 236 | Wert ×1,1 | R.landBlind.nw.ab60: 473 → 520 |
| 236 | Wert ±1 | R.landBlind.nw.alter: 60 → 59 |
| 236 | Wert ×1,1 | R.landBlind.nw.alter: 60 → 66 |
| 239 | Wert ×1,1 | R.blhBetrag.erw: 951.92 → 1047.112 |
| 239 | Wert ×1,1 | R.blhBetrag.erw: 951.92 → 865.381818 |
| 239 | Wert ×1,1 | R.blhBetrag.kind: 476.78 → 524.458 |
| 239 | Wert ×1,1 | R.blhBetrag.kind: 476.78 → 433.436364 |
| 245 | Wert ±1 | R.mutter.tag: 13 → 14 |
| 245 | Wert ×1,1 | R.mutter.tag: 13 → 14 |
| 245 | Wert ±1 | R.mutter.bas: 210 → 211 |
| 245 | Wert ±1 | R.mutter.bas: 210 → 209 |
| 245 | Wert ×1,1 | R.mutter.bas: 210 → 231 |
| 245 | Wert ±1 | R.mutter.vor: 6 → 7 |
| 245 | Wert ±1 | R.mutter.vor: 6 → 5 |
| 245 | Wert ±1 | R.mutter.nach: 8 → 9 |
| 245 | Wert ±1 | R.mutter.nach: 8 → 7 |
| 249 | Wert ±1 | R.kkg.2026.tage: 15 → 16 |
| 249 | Wert ×1,1 | R.kkg.2026.tage: 15 → 17 |
| 249 | Wert ±1 | R.kkg.2026.ae: 30 → 31 |
| 249 | Wert ±1 | R.kkg.2026.ae: 30 → 29 |
| 249 | Wert ×1,1 | R.kkg.2026.ae: 30 → 33 |
| 249 | Wert ±1 | R.kkg.2026.max: 35 → 36 |
| 249 | Wert ±1 | R.kkg.2026.max: 35 → 34 |
| 249 | Wert ×1,1 | R.kkg.2026.max: 35 → 39 |
| 249 | Wert ±1 | R.kkg.2026.maxAe: 70 → 71 |
| 249 | Wert ±1 | R.kkg.2026.maxAe: 70 → 69 |
| 249 | Wert ×1,1 | R.kkg.2026.maxAe: 70 → 77 |
| 249 | Wert ±1 | R.kkg.2027.tage: 10 → 9 |
| 249 | Wert ±1 | R.kkg.2027.ae: 20 → 21 |
| 249 | Wert ×1,1 | R.kkg.2027.ae: 20 → 22 |
| 249 | Wert ±1 | R.kkg.2027.max: 25 → 26 |
| 249 | Wert ±1 | R.kkg.2027.max: 25 → 24 |
| 249 | Wert ×1,1 | R.kkg.2027.max: 25 → 28 |
| 249 | Wert ±1 | R.kkg.2027.maxAe: 50 → 51 |
| 249 | Wert ±1 | R.kkg.2027.maxAe: 50 → 49 |
| 249 | Wert ×1,1 | R.kkg.2027.maxAe: 50 → 55 |
| 249 | Wert ±1 | R.kkg.satz: 90 → 91 |
| 249 | Wert ±1 | R.kkg.satz: 90 → 89 |
| 249 | Wert ×1,1 | R.kkg.satz: 90 → 99 |
| 249 | Wert ×1,1 | R.kkg.hoechst: 135.63 → 149.193 |
| 249 | Wert ×1,1 | R.kkg.hoechst: 135.63 → 123.3 |
| 249 | Wert ×1,1 | R.kkg.hoechst2027: 148.75 → 135.227273 |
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
| 257 | Wert ×1,1 | R.lerzg.k1: 150 → 165 |
| 257 | Wert ±1 | R.lerzg.k2: 200 → 201 |
| 257 | Wert ×1,1 | R.lerzg.k2: 200 → 220 |
| 257 | Wert ±1 | R.lerzg.k3: 300 → 301 |
| 257 | Wert ×1,1 | R.lerzg.k3: 300 → 330 |
| 259 | Wert ±1 | R.wbsBund.ein: 12000 → 12001 |
| 259 | Wert ±1 | R.wbsBund.ein: 12000 → 11999 |
| 259 | Wert ±1 | R.wbsBund.zwei: 18000 → 17999 |
| 259 | Wert ×1,1 | R.wbsBund.zwei: 18000 → 19800 |
| 259 | Wert ±1 | R.wbsBund.weitere: 4100 → 4101 |
| 259 | Wert ±1 | R.wbsBund.weitere: 4100 → 4099 |
| 259 | Wert ×1,1 | R.wbsBund.weitere: 4100 → 4510 |
| 259 | Wert ±1 | R.wbsBund.kind: 500 → 501 |
| 259 | Wert ±1 | R.wbsBund.kind: 500 → 499 |
| 259 | Wert ×1,1 | R.wbsBund.kind: 500 → 550 |
| 278 | Wert ±1 | R.wbsLand.BW.ein: 60350 → 60351 |
| 278 | Wert ×1,1 | R.wbsLand.BW.ein: 60350 → 66385 |
| 278 | Wert ±1 | R.wbsLand.BW.zwei: 60350 → 60351 |
| 278 | Wert ±1 | R.wbsLand.BW.zwei: 60350 → 60349 |
| 278 | Wert ×1,1 | R.wbsLand.BW.zwei: 60350 → 66385 |
| 278 | Wert ±1 | R.wbsLand.BW.weitere: 9000 → 9001 |
| 278 | Wert ×1,1 | R.wbsLand.BW.weitere: 9000 → 9900 |
| 278 | Wert ±1 | R.wbsLand.BW.kind: 0 → 1 |
| 278 | Wert ±1 | R.wbsLand.BW.hoch: 0 → 1 |
| 279 | Wert ±1 | R.wbsLand.BE.ein: 16800 → 16801 |
| 279 | Wert ±1 | R.wbsLand.BE.ein: 16800 → 16799 |
| 279 | Wert ×1,1 | R.wbsLand.BE.ein: 16800 → 18480 |
| 279 | Wert ±1 | R.wbsLand.BE.zwei: 25200 → 25201 |
| 279 | Wert ×1,1 | R.wbsLand.BE.zwei: 25200 → 27720 |
| 279 | Wert ±1 | R.wbsLand.BE.weitere: 5740 → 5739 |
| 279 | Wert ×1,1 | R.wbsLand.BE.weitere: 5740 → 6314 |
| 279 | Wert ±1 | R.wbsLand.BE.kind: 700 → 701 |
| 279 | Wert ±1 | R.wbsLand.BE.kind: 700 → 699 |
| 279 | Wert ×1,1 | R.wbsLand.BE.kind: 700 → 770 |
| 279 | Wert ×1,1 | R.wbsLand.BE.hoch: 2.2 → 2.42 |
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
| 280 | Wert ×1,1 | R.wbsLand.BB.kind: 2000 → 2200 |
| 281 | Wert ±1 | R.wbsLand.HB.ein: 13200 → 13199 |
| 281 | Wert ×1,1 | R.wbsLand.HB.ein: 13200 → 14520 |
| 281 | Wert ±1 | R.wbsLand.HB.zwei: 19800 → 19801 |
| 281 | Wert ±1 | R.wbsLand.HB.zwei: 19800 → 19799 |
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
| 282 | Wert ±1 | R.wbsLand.HH.zwei: 28800 → 28799 |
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
| 283 | Wert ±1 | R.wbsLand.HE.zwei: 30565 → 30564 |
| 283 | Wert ×1,1 | R.wbsLand.HE.zwei: 30565 → 33622 |
| 283 | Wert ±1 | R.wbsLand.HE.weitere: 6948 → 6949 |
| 283 | Wert ±1 | R.wbsLand.HE.weitere: 6948 → 6947 |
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
| 284 | Wert ×1,1 | R.wbsLand.MV.kind: 1500 → 1650 |
| 284 | Wert ±1 | R.wbsLand.MV.hoch: 27000 → 27001 |
| 284 | Wert ±1 | R.wbsLand.MV.hoch: 27000 → 26999 |
| 284 | Wert ×1,1 | R.wbsLand.MV.hoch: 27000 → 29700 |
| 284 | Wert ±1 | R.wbsLand.MV.hoch: 25800 → 25801 |
| 284 | Wert ±1 | R.wbsLand.MV.hoch: 25800 → 25799 |
| 285 | Wert ±1 | R.wbsLand.NI.ein: 21250 → 21251 |
| 285 | Wert ±1 | R.wbsLand.NI.ein: 21250 → 21249 |
| 285 | Wert ×1,1 | R.wbsLand.NI.ein: 21250 → 23375 |
| 285 | Wert ±1 | R.wbsLand.NI.zwei: 28750 → 28751 |
| 285 | Wert ±1 | R.wbsLand.NI.zwei: 28750 → 28749 |
| 285 | Wert ×1,1 | R.wbsLand.NI.zwei: 28750 → 31625 |
| 285 | Wert ±1 | R.wbsLand.NI.weitere: 3750 → 3751 |
| 285 | Wert ±1 | R.wbsLand.NI.weitere: 3750 → 3749 |
| 285 | Wert ±1 | R.wbsLand.NI.kind: 3750 → 3749 |
| 285 | Wert ±1 | R.wbsLand.NI.hoch: 0 → 1 |
| 286 | Wert ±1 | R.wbsLand.NW.ein: 23540 → 23541 |
| 286 | Wert ±1 | R.wbsLand.NW.ein: 23540 → 23539 |
| 286 | Wert ×1,1 | R.wbsLand.NW.ein: 23540 → 25894 |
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
| 287 | Wert ×1,1 | R.wbsLand.RP.hoch: 1.6 → 1.454545 |
| 288 | Wert ×1,1 | R.wbsLand.SH.ein: 19945.94 → 18132.672727 |
| 288 | Wert ×1,1 | R.wbsLand.SH.zwei: 29918.91 → 27199.009091 |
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
| 288 | Wert ×1,1 | R.wbsLand.SH.hoch: 1.4 → 1.54 |
| 288 | Wert ×1,1 | R.wbsLand.SH.hoch: 1.4 → 1.272727 |
| 289 | Wert ±1 | R.wbsLand.SN.ein: 20520 → 20521 |
| 289 | Wert ±1 | R.wbsLand.SN.ein: 20520 → 20519 |
| 289 | Wert ±1 | R.wbsLand.SN.zwei: 30780 → 30781 |
| 289 | Wert ±1 | R.wbsLand.SN.zwei: 30780 → 30779 |
| 289 | Wert ×1,1 | R.wbsLand.SN.zwei: 30780 → 33858 |
| 289 | Wert ±1 | R.wbsLand.SN.weitere: 7011 → 7012 |
| 289 | Wert ±1 | R.wbsLand.SN.weitere: 7011 → 7010 |
| 289 | Wert ±1 | R.wbsLand.SN.kind: 855 → 856 |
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
| 290 | Wert ±1 | R.wbsLand.ST.kind: 500 → 501 |
| 290 | Wert ×1,1 | R.wbsLand.ST.kind: 500 → 550 |
| 290 | Wert ×1,1 | R.wbsLand.ST.hoch: 1.2 → 1.32 |
| 290 | Wert ×1,1 | R.wbsLand.ST.hoch: 1.2 → 1.090909 |
| 291 | Wert ±1 | R.wbsLand.TH.ein: 14400 → 14401 |
| 291 | Wert ×1,1 | R.wbsLand.TH.ein: 14400 → 15840 |
| 291 | Wert ±1 | R.wbsLand.TH.zwei: 21600 → 21601 |
| 291 | Wert ×1,1 | R.wbsLand.TH.zwei: 21600 → 23760 |
| 291 | Wert ±1 | R.wbsLand.TH.weitere: 5000 → 4999 |
| 291 | Wert ±1 | R.wbsLand.TH.kind: 1000 → 1001 |
| 291 | Wert ±1 | R.wbsLand.TH.kind: 1000 → 999 |
| 291 | Wert ×1,1 | R.wbsLand.TH.kind: 1000 → 1100 |
| 291 | Wert ×1,1 | R.wbsLand.TH.hoch: 1.4 → 1.54 |
| 296 | Wert ±1 | R.wbsStufen.BE[0][1]: 1 → 2 |
| 296 | Wert ±1 | R.wbsStufen.BE[0][1]: 1 → 0 |
| 296 | Wert ×1,1 | R.wbsStufen.BE[1][1]: 1.8 → 1.98 |
| 296 | Wert ×1,1 | R.wbsStufen.BE[1][1]: 1.8 → 1.636364 |
| 296 | Wert ×1,1 | R.wbsStufen.BE[1][1]: 1.4 → 1.54 |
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
| 298 | Wert ×1,1 | R.wbsStufen.HH[2][1]: 2.4 → 2.64 |
| 298 | Wert ×1,1 | R.wbsStufen.HH[2][1]: 2.4 → 2.181818 |
| 298 | Wert ×1,1 | R.wbsStufen.HH[2][1]: 1.6 → 1.76 |
| 298 | Wert ×1,1 | R.wbsStufen.HH[2][1]: 1.6 → 1.454545 |
| 299 | Wert ±1 | R.wbsStufen.MV[0][1]: 1 → 0 |
| 299 | Wert ±1 | R.wbsStufen.MV[1][1].ein: 27000 → 27001 |
| 299 | Wert ±1 | R.wbsStufen.MV[1][1].ein: 27000 → 26999 |
| 299 | Wert ×1,1 | R.wbsStufen.MV[1][1].ein: 27000 → 29700 |
| 299 | Wert ±1 | R.wbsStufen.MV[1][1].zwei: 40500 → 40501 |
| 299 | Wert ±1 | R.wbsStufen.MV[1][1].zwei: 40500 → 40499 |
| 299 | Wert ×1,1 | R.wbsStufen.MV[1][1].zwei: 40500 → 44550 |
| 299 | Wert ±1 | R.wbsStufen.MV[1][1].weitere: 9200 → 9201 |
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
| 308 | Wert ±1 | R.wgKindFrei: 100 → 101 |
| 308 | Wert ±1 | R.wgKindFrei: 100 → 99 |
| 308 | Wert ×1,1 | R.wgKindFrei: 100 → 110 |
| 310 | Wert ±1 | R.wgWerbung.lohn: 1230 → 1231 |
| 310 | Wert ±1 | R.wgWerbung.lohn: 1230 → 1229 |
| 310 | Wert ×1,1 | R.wgWerbung.lohn: 1230 → 1353 |
| 310 | Wert ±1 | R.wgWerbung.rente: 102 → 101 |
| 310 | Wert ×1,1 | R.wgWerbung.rente: 102 → 112 |
| 314 | Wert ×1,1 | R.wgAbzug.lohn[0]: 0.1 → 0.11 |
| 314 | Wert ×1,1 | R.wgAbzug.lohn[0]: 0.1 → 0.090909 |
| 314 | Wert ×1,1 | R.wgAbzug.rente[0]: 0.1 → 0.11 |
| 314 | Wert ×1,1 | R.wgAbzug.rente[0]: 0.1 → 0.090909 |
| 314 | Wert ×1,1 | R.wgAbzug.rente[1]: 0.2 → 0.22 |
| 314 | Wert ×1,1 | R.wgAbzug.rente[1]: 0.2 → 0.181818 |
| 314 | Wert ×1,1 | R.wgAbzug.kg[0]: 0.1 → 0.11 |
| 314 | Wert ×1,1 | R.wgAbzug.kg[0]: 0.1 → 0.090909 |
| 314 | Wert ×1,1 | R.wgAbzug.kg[1]: 0.2 → 0.22 |
| 314 | Wert ×1,1 | R.wgAbzug.kg[1]: 0.2 → 0.181818 |
| 314 | Wert ±1 | R.wgAbzug.alg[1]: 0 → 1 |
| 314 | Wert ±1 | R.wgAbzug.eg[0]: 0 → 1 |
| 314 | Wert ±1 | R.wgAbzug.eg[1]: 0 → 1 |
| 314 | Wert ±1 | R.wgAbzug.wfbm[0]: 0 → 1 |
| 314 | Wert ×1,1 | R.wgAbzug.wfbm[1]: 0.1 → 0.11 |
| 314 | Wert ×1,1 | R.wgAbzug.wfbm[1]: 0.1 → 0.090909 |
| 314 | Wert ±1 | R.wgAbzug.unt[0]: 0 → 1 |
| 314 | Wert ×1,1 | R.wgAbzug.unt[1]: 0.2 → 0.22 |
| 314 | Wert ×1,1 | R.wgAbzug.unt[1]: 0.2 → 0.181818 |
| 314 | Wert ±1 | R.wgAbzug.ohne[0]: 0 → 1 |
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
| 320 | Wert ×1,1 | R.wgAbzugAuszahlung.wfbm[1]: 0.05 → 0.045455 |
| 320 | Wert ×1,1 | R.wgAbzugAuszahlung.unt[1]: 0.2 → 0.22 |
| 320 | Wert ×1,1 | R.wgAbzugAuszahlung.unt[1]: 0.2 → 0.181818 |
| 320 | Wert ±1 | R.wgAbzugAuszahlung.ohne[0]: 0 → 1 |
| 320 | Wert ±1 | R.wgAbzugAuszahlung.ohne[1]: 0 → 1 |
| 322 | Wert ±1 | R.grundrente.sockel: 100 → 101 |
| 322 | Wert ±1 | R.grundrente.sockel: 100 → 99 |
| 322 | Wert ×1,1 | R.grundrente.sockel: 100 → 110 |
| 322 | Wert ×1,1 | R.grundrente.quote: 0.3 → 0.33 |
| 322 | Wert ×1,1 | R.grundrente.quote: 0.3 → 0.272727 |
| 322 | Wert ×1,1 | R.grundrente.max: 0.5 → 0.55 |
| 322 | Wert ×1,1 | R.grundrente.max: 0.5 → 0.454545 |
| 325 | Wert ±1 | R.vorsorge.sockel: 100 → 99 |
| 325 | Wert ×1,1 | R.vorsorge.sockel: 100 → 110 |
| 325 | Wert ×1,1 | R.vorsorge.quote: 0.3 → 0.33 |
| 325 | Wert ×1,1 | R.vorsorge.quote: 0.3 → 0.272727 |
| 325 | Wert ×1,1 | R.vorsorge.max: 0.5 → 0.454545 |
| 327 | Wert ±1 | R.rag.1947: 1 → 2 |
| 327 | Wert ±1 | R.rag.1947: 1 → 0 |
| 327 | Wert ±1 | R.rag.1948: 2 → 3 |
| 327 | Wert ±1 | R.rag.1948: 2 → 1 |
| 327 | Wert ±1 | R.rag.1949: 3 → 4 |
| 327 | Wert ±1 | R.rag.1949: 3 → 2 |
| 327 | Wert ±1 | R.rag.1950: 4 → 5 |
| 327 | Wert ±1 | R.rag.1950: 4 → 3 |
| 327 | Wert ±1 | R.rag.1951: 5 → 4 |
| 327 | Wert ±1 | R.rag.1952: 6 → 7 |
| 327 | Wert ±1 | R.rag.1952: 6 → 5 |
| 327 | Wert ±1 | R.rag.1953: 7 → 8 |
| 327 | Wert ±1 | R.rag.1954: 8 → 9 |
| 327 | Wert ±1 | R.rag.1954: 8 → 7 |
| 327 | Wert ±1 | R.rag.1955: 9 → 10 |
| 327 | Wert ±1 | R.rag.1955: 9 → 8 |
| 327 | Wert ±1 | R.rag.1956: 10 → 11 |
| 327 | Wert ±1 | R.rag.1956: 10 → 9 |
| 327 | Wert ×1,1 | R.rag.1956: 10 → 11 |
| 327 | Wert ±1 | R.rag.1957: 11 → 12 |
| 327 | Wert ±1 | R.rag.1957: 11 → 10 |
| 327 | Wert ×1,1 | R.rag.1957: 11 → 12 |
| 327 | Wert ±1 | R.rag.1958: 12 → 13 |
| 327 | Wert ×1,1 | R.rag.1958: 12 → 13 |
| 327 | Wert ±1 | R.rag.1959: 14 → 15 |
| 327 | Wert ×1,1 | R.rag.1959: 14 → 15 |
| 327 | Wert ±1 | R.rag.1961: 18 → 19 |
| 327 | Wert ±1 | R.rag.1961: 18 → 17 |
| 327 | Wert ×1,1 | R.rag.1961: 18 → 20 |
| 327 | Wert ±1 | R.rag.1962: 20 → 21 |
| 327 | Wert ±1 | R.rag.1962: 20 → 19 |
| 327 | Wert ±1 | R.rag.1963: 22 → 23 |
| 327 | Wert ±1 | R.rag.1963: 22 → 21 |
| 327 | Wert ×1,1 | R.rag.1963: 22 → 24 |
| 332 | Wert ±1 | R.uvg.bis11: 299 → 300 |
| 332 | Wert ±1 | R.uvg.bis11: 299 → 298 |
| 332 | Wert ×1,1 | R.uvg.bis11: 299 → 329 |
| 332 | Wert ±1 | R.uvg.bis17: 394 → 395 |
| 332 | Wert ×1,1 | R.uvg.bis17: 394 → 433 |
| 332 | Wert ±1 | R.uvg.min12: 600 → 601 |
| 332 | Wert ×1,1 | R.uvg.min12: 600 → 660 |
| 332 | Wert ×1,1 | R.uvg.wk: 102.5 → 112.75 |
| 332 | Wert ×1,1 | R.uvg.wk: 102.5 → 93.181818 |
| 332 | Wert ±1 | R.uvg.azubi: 100 → 101 |
| 332 | Wert ±1 | R.uvg.azubi: 100 → 99 |
| 332 | Wert ×1,1 | R.uvg.azubi: 100 → 110 |
| 332 | Wert ×1,1 | R.uvg.haelfte: 0.5 → 0.55 |
| 335 | Wert ±1 | R.uzWG.kind: 250 → 251 |
| 335 | Wert ±1 | R.uzWG.kind: 250 → 249 |
| 335 | Wert ×1,1 | R.uzWG.kind: 250 → 275 |
| 335 | Wert ±1 | R.uzWG.ex: 500 → 499 |
| 335 | Wert ×1,1 | R.uzWG.ex: 500 → 550 |
| 338 | Wert ±1 | R.autoPruefen: 15000 → 15001 |
| 338 | Wert ×1,1 | R.autoPruefen: 15000 → 16500 |
| 361 | Wert ±1 | R.bafoeg.freiAllein: 1690 → 1689 |
| 361 | Wert ×1,1 | R.bafoeg.freiAllein: 1690 → 1859 |
| 361 | Wert ±1 | R.bafoeg.freiPaar: 2540 → 2541 |
| 361 | Wert ±1 | R.bafoeg.freiPaar: 2540 → 2539 |
| 361 | Wert ±1 | R.bafoeg.jeKind: 770 → 771 |
| 361 | Wert ×1,1 | R.bafoeg.jeKind: 770 → 847 |
| 361 | Wert ×1,1 | R.bafoeg.anrechFrei: 0.5 → 0.55 |
| 361 | Wert ×1,1 | R.bafoeg.anrechFrei: 0.5 → 0.454545 |
| 361 | Wert ×1,1 | R.bafoeg.anrechFreiKind: 0.05 → 0.055 |
| 361 | Wert ×1,1 | R.bafoeg.anrechFreiKind: 0.05 → 0.045455 |
| 361 | Wert ×1,1 | R.bafoeg.bedarfMax: 1088 → 1197 |
| 361 | Wert ±1 | R.bafoeg.bwzMonate: 12 → 13 |
| 361 | Wert ±1 | R.bafoeg.bwzMonate: 12 → 11 |
| 361 | Wert ×1,1 | R.bafoeg.bwzMonate: 12 → 13 |
| 361 | Wert ±1 | R.bafoeg.vermBis29: 15000 → 15001 |
| 361 | Wert ×1,1 | R.bafoeg.vermBis29: 15000 → 16500 |
| 361 | Wert ±1 | R.bafoeg.vermAb30: 45000 → 45001 |
| 361 | Wert ±1 | R.bafoeg.vermAb30: 45000 → 44999 |
| 361 | Wert ×1,1 | R.bafoeg.vermAb30: 45000 → 49500 |
| 361 | Wert ±1 | R.bafoeg.vermJePerson: 2300 → 2301 |
| 361 | Wert ±1 | R.bafoeg.kindZuschlag: 160 → 161 |
| 361 | Wert ±1 | R.bafoeg.kindZuschlag: 160 → 159 |
| 361 | Wert ×1,1 | R.bafoeg.kindZuschlag: 160 → 176 |
| 361 | Wert ±1 | R.bafoeg.minZahlung: 10 → 11 |
| 361 | Wert ±1 | R.bafoeg.minZahlung: 10 → 9 |
| 361 | Wert ×1,1 | R.bafoeg.minZahlung: 10 → 11 |
| 362 | Wert ±1 | R.bafoeg.grund: 475 → 476 |
| 362 | Wert ±1 | R.bafoeg.grund: 475 → 474 |
| 362 | Wert ×1,1 | R.bafoeg.grund: 475 → 523 |
| 362 | Wert ±1 | R.bafoeg.wohnEltern: 59 → 60 |
| 362 | Wert ±1 | R.bafoeg.wohnEltern: 59 → 58 |
| 362 | Wert ×1,1 | R.bafoeg.wohnEltern: 59 → 65 |
| 362 | Wert ±1 | R.bafoeg.wohnAus: 380 → 381 |
| 362 | Wert ±1 | R.bafoeg.wohnAus: 380 → 379 |
| 362 | Wert ×1,1 | R.bafoeg.wohnAus: 380 → 418 |
| 362 | Wert ±1 | R.bafoeg.kvStud: 137 → 138 |
| 362 | Wert ×1,1 | R.bafoeg.kvStud: 137 → 151 |
| 362 | Wert ±1 | R.bafoeg.kvAb30: 233 → 234 |
| 362 | Wert ±1 | R.bafoeg.kvAb30: 233 → 232 |
| 362 | Wert ×1,1 | R.bafoeg.kvAb30: 233 → 256 |
| 362 | Wert ±1 | R.bafoeg.wkJahr: 1230 → 1231 |
| 362 | Wert ×1,1 | R.bafoeg.pausch: 0.223 → 0.2453 |
| 362 | Wert ×1,1 | R.bafoeg.pausch: 0.223 → 0.202727 |
| 362 | Wert ±1 | R.bafoeg.pauschMaxJahr: 17200 → 17199 |
| 362 | Wert ×1,1 | R.bafoeg.pauschMaxJahr: 17200 → 18920 |
| 362 | Wert ±1 | R.bafoeg.freiEigen: 389 → 390 |
| 362 | Wert ±1 | R.bafoeg.freiEigen: 389 → 388 |
| 362 | Wert ±1 | R.bafoeg.freiEigenPartner: 850 → 851 |
| 362 | Wert ±1 | R.bafoeg.freiEigenPartner: 850 → 849 |
| 362 | Wert ×1,1 | R.bafoeg.freiEigenPartner: 850 → 935 |
| 363 | Wert ±1 | R.pflege.geld.4: 800 → 801 |
| 363 | Wert ±1 | R.pflege.geld.4: 800 → 799 |
| 363 | Wert ×1,1 | R.pflege.geld.4: 800 → 880 |
| 375 | Wert ±1 | R.pflegeUnterst.wohngruppe: 224 → 225 |
| 375 | Wert ±1 | R.pflegeUnterst.wohngruppe: 224 → 223 |
| 379 | Wert ×1,1 | R.beh.pausch.20: 384 → 422 |
| 379 | Wert ±1 | R.beh.pausch.30: 620 → 621 |
| 379 | Wert ±1 | R.beh.pausch.30: 620 → 619 |
| 379 | Wert ×1,1 | R.beh.pausch.30: 620 → 682 |
| 379 | Wert ±1 | R.beh.pausch.40: 860 → 861 |
| 379 | Wert ±1 | R.beh.pausch.40: 860 → 859 |
| 379 | Wert ×1,1 | R.beh.pausch.40: 860 → 946 |
| 379 | Wert ±1 | R.beh.pausch.50: 1140 → 1141 |
| 379 | Wert ±1 | R.beh.pausch.50: 1140 → 1139 |
| 379 | Wert ×1,1 | R.beh.pausch.50: 1140 → 1254 |
| 379 | Wert ±1 | R.beh.pausch.60: 1440 → 1441 |
| 379 | Wert ±1 | R.beh.pausch.60: 1440 → 1439 |
| 379 | Wert ±1 | R.beh.pausch.70: 1780 → 1781 |
| 379 | Wert ×1,1 | R.beh.pausch.70: 1780 → 1958 |
| 379 | Wert ±1 | R.beh.pausch.80: 2120 → 2121 |
| 379 | Wert ±1 | R.beh.pausch.80: 2120 → 2119 |
| 379 | Wert ×1,1 | R.beh.pausch.80: 2120 → 2332 |
| 379 | Wert ±1 | R.beh.pausch.90: 2460 → 2459 |
| 379 | Wert ×1,1 | R.beh.pausch.90: 2460 → 2706 |
| 379 | Wert ±1 | R.beh.pausch.100: 2840 → 2841 |
| 379 | Wert ±1 | R.beh.pausch.100: 2840 → 2839 |
| 379 | Wert ×1,1 | R.beh.pausch.100: 2840 → 3124 |
| 379 | Wert ±1 | R.beh.pausch.H: 7400 → 7401 |
| 379 | Wert ±1 | R.beh.pausch.H: 7400 → 7399 |
| 380 | Wert ±1 | R.beh.grundfreibetrag: 12348 → 12349 |
| 380 | Wert ±1 | R.beh.grundfreibetrag: 12348 → 12347 |
| 380 | Wert ×1,1 | R.beh.grundfreibetrag: 12348 → 13583 |
| 381 | Wert ±1 | R.beh.blind.blind: 809 → 810 |
| 381 | Wert ±1 | R.beh.blind.blind: 809 → 808 |
| 381 | Wert ×1,1 | R.beh.blind.blind: 809 → 890 |
| 381 | Wert ×1,1 | R.beh.blind.hoch: 242.7 → 266.97 |
| 381 | Wert ×1,1 | R.beh.blind.hoch: 242.7 → 220.636364 |
| 381 | Wert ×1,1 | R.beh.blind.kuerzBlind: 159.62 → 175.582 |
| 381 | Wert ×1,1 | R.beh.blind.kuerzHoch: 159.62 → 175.582 |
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
| 387 | Wert ×1,1 | R.wbs.ein: 17500 → 19250 |
| 387 | Wert ±1 | R.wbs.zwei: 27500 → 27501 |
| 387 | Wert ±1 | R.wbs.zwei: 27500 → 27499 |
| 387 | Wert ×1,1 | R.wbs.zwei: 27500 → 30250 |
| 387 | Wert ±1 | R.wbs.weitere: 5000 → 5001 |
| 387 | Wert ±1 | R.wbs.weitere: 5000 → 4999 |
| 387 | Wert ×1,1 | R.wbs.weitere: 5000 → 5500 |
| 387 | Wert ±1 | R.wbs.kind: 1300 → 1301 |
| 387 | Wert ±1 | R.wbs.maxEin: 28300 → 28301 |
| 387 | Wert ±1 | R.wbs.maxEin: 28300 → 28299 |
| 387 | Wert ×1,1 | R.wbs.maxEin: 28300 → 31130 |
| 387 | Wert ±1 | R.wbs.maxZwei: 43200 → 43201 |
| 387 | Wert ±1 | R.wbs.maxZwei: 43200 → 43199 |
| 387 | Wert ±1 | R.wbs.maxWeitere: 10700 → 10701 |
| 387 | Wert ±1 | R.wbs.maxWeitere: 10700 → 10699 |
| 387 | Wert ×1,1 | R.wbs.maxWeitere: 10700 → 11770 |
| 387 | Wert ±1 | R.wbs.maxKind: 3200 → 3201 |
| 387 | Wert ±1 | R.wbs.maxKind: 3200 → 3199 |
| 387 | Wert ×1,1 | R.wbs.maxKind: 3200 → 3520 |
| 387 | Wert ×1,1 | R.wbs.maxAbzug: 0.3 → 0.33 |
| 387 | Wert ×1,1 | R.wbs.maxAbzug: 0.3 → 0.272727 |
| 390 | Wert ±1 | R.wbs.schwerbFreiHoch: 4500 → 4501 |
| 390 | Wert ×1,1 | R.wbs.schwerbFreiHoch: 4500 → 4950 |
| 390 | Wert ±1 | R.wbs.schwerbFreiPflege: 2100 → 2101 |
| 390 | Wert ±1 | R.wbs.schwerbFreiPflege: 2100 → 2099 |
| 390 | Wert ×1,1 | R.wbs.schwerbFreiPflege: 2100 → 2310 |
| 398 | Wert ±1 | R.wbs.byFreiGdb: 4000 → 4001 |
| 398 | Wert ±1 | R.wbs.byFreiGdb: 4000 → 3999 |
| 398 | Wert ×1,1 | R.wbs.byFreiGdb: 4000 → 4400 |
| 398 | Wert ±1 | R.wbs.byUntPerson: 4000 → 3999 |
| 398 | Wert ±1 | R.wbs.byUntEx: 6000 → 6001 |
| 398 | Wert ±1 | R.wbs.byUntEx: 6000 → 5999 |
| 398 | Wert ×1,1 | R.wbs.byUntEx: 6000 → 6600 |
| 422 | Vergleich | wgCap: <= → < in „return k <= 5 ? row[k - 1] + KLIMA[k - 1] : row[4] + (k - 5) * row[5] + KLIMA[4] + (k - 5) * KLIMA_WEITER;“ |
| 426 | Vergleich | wgHeiz: <= → < in „return k <= 5 ? HEIZ[k - 1] : HEIZ[4] + (k - 5) * HEIZ_WEITER;“ |
| 435 | Vergleich | wgHoechst: >= → > in „let st = (Array.isArray(o.stufen) ? o.stufen : []).map(Number).filter((x) => Number.isInteger(x) && x >= 1 && “ |
| 435 | Vergleich | wgHoechst: <= → < in „let st = (Array.isArray(o.stufen) ? o.stufen : []).map(Number).filter((x) => Number.isInteger(x) && x >= 1 && “ |
| 438 | Vergleich | wgHoechst: <= → < in „const klima = n <= 5 ? KLIMA[n - 1] : KLIMA[4] + (n - 5) * KLIMA_WEITER;“ |
| 439 | Vergleich | wgHoechst: > → >= in „const warm = Number(o.warm) > 0 ? Number(o.warm) : 0;“ |
| 440 | Vergleich | wgHoechst: > → >= in „const heiz = Number(o.heiz) > 0 && Number(o.heiz) < warm ? Number(o.heiz) : 0; // wie derive(): nur gültig, we“ |
| 440 | Vergleich | wgHoechst: < → <= in „const heiz = Number(o.heiz) > 0 && Number(o.heiz) < warm ? Number(o.heiz) : 0; // wie derive(): nur gültig, we“ |
| 443 | Vergleich | wgHoechst: > → >= in „let vergleich = kalt > bis ? 'drueber' : kalt <= von ? 'drunter' : 'moeglich';“ |
| 443 | Vergleich | wgHoechst: <= → < in „let vergleich = kalt > bis ? 'drueber' : kalt <= von ? 'drunter' : 'moeglich';“ |
| 444 | Vergleich | wgHoechst: <= → < in „if (sv === sb && geschaetzt && Math.abs(kalt - von) <= 0.1 * von) vergleich = 'nah'; // ±10 % um die Grenze (G“ |
| 472 | Vergleich | wgUeber12: > → >= in „return k > 0 && wg > 0 ? Math.min(wg + WG_MEHR_UEBER12 * k, M) : wg;“ |
| 472 | Vergleich | wgUeber12: > → >= in „return k > 0 && wg > 0 ? Math.min(wg + WG_MEHR_UEBER12 * k, M) : wg;“ |
| 481 | Vergleich | wgMiete: < → <= in „const kalt = Math.max(0, warm - (heizIst > 0 && heizIst < warm ? heizIst : heiz));“ |
| 496 | Vergleich | num: > → >= in „return isFinite(x) && x > 0 ? x : 0;“ |
| 521 | Vergleich | sv27: >= → > in „const sv27 = (heute) => heute >= 2027 && R.svrg2027.verkuendet === true;“ |
| 523 | Vergleich | est27: >= → > in „const est27 = (heute) => Number(heute) >= 2027 && R.estr2027.verkuendet === true;“ |
| 542 | Vergleich | tarif: < → <= in „else if (X < P.z2) { const y = ab6((X - P.gfb) / 10000); st = ab0((y * P.a2 + 1400) * y); }“ |
| 543 | Vergleich | tarif: < → <= in „else if (X < P.z3) { const y = ab6((X - (P.z2 - 1)) / 10000); st = ab0((y * P.a3 + 2397) * y + P.c3); }“ |
| 544 | Vergleich | tarif: < → <= in „else if (X < P.z4) st = ab0(X * 0.42 - P.c4);“ |
| 554 | Vergleich | st56: > → >= in „if (ZZX > P.w2) {“ |
| 556 | Vergleich | st56: > → >= in „if (ZZX > P.w3) { st = ab0(st + (P.w3 - P.w2) * 0.42); st = ab0(st + (ZZX - P.w3) * 0.45); }“ |
| 561 | Vergleich | st56: > → >= in „if (ZZX > P.w1) { const vergl = st; const hoch = ab0(up(P.w1) + (ZZX - P.w1) * 0.42); st = Math.min(hoch, verg“ |
| 568 | Vergleich | lohnsteuerMonat: >= → > in „const stkl = [1, 2, 3, 4, 5, 6].indexOf(o.stkl) >= 0 ? o.stkl : 1;“ |
| 583 | Vergleich | lohnsteuerMonat: < → <= in „if (stkl < 6 && ZRE4J > 0) anp = ZRE4J < 1230 ? auf0(ZRE4J) : 1230;“ |
| 583 | Vergleich | lohnsteuerMonat: > → >= in „if (stkl < 6 && ZRE4J > 0) anp = ZRE4J < 1230 ? auf0(ZRE4J) : 1230;“ |
| 583 | Vergleich | lohnsteuerMonat: < → <= in „if (stkl < 6 && ZRE4J > 0) anp = ZRE4J < 1230 ? auf0(ZRE4J) : 1230;“ |
| 584 | Vergleich | lohnsteuerMonat: < → <= in „const sap = stkl < 6 ? 36 : 0, efa = stkl === 2 ? 4260 : 0, kztab = stkl === 3 ? 2 : 1;“ |
| 585 | Vergleich | lohnsteuerMonat: <= → < in „const kfbJe = stkl === 4 ? P.kfb / 2 : stkl <= 3 ? P.kfb : 0;“ |
| 588 | Vergleich | jahresSteuer: < → <= in „if (zve < 1) zve = 0;“ |
| 597 | Vergleich | lohnsteuerMonat: > → >= in „const jbmg = kinder > 0 ? jahresSteuer(ab2(ztabfb + ab0(kinder * kfbJe))) : lstJahr;“ |
| 610 | Vergleich | svMonat: <= → < in „if (brutto <= P.minijob) return 0; // Minijob: wie bisher in der App ohne Abzüge (Befreiung von der Rentenvers“ |
| 625 | Vergleich | nettoLohn: <= → < in „const t = brutto <= P.minijob ? { lst: 0, soli: 0, kist: 0 } : lohnsteuerMonat(brutto, o);“ |
| 643 | Vergleich | bruttoAusNettoRente: > → >= in „o = Object.assign({}, o, { kinderlos: !((o && o.kinder) > 0) });“ |
| 645 | Vergleich | bruttoAusNettoRente: < → <= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoRente(m, o) < netto) lo = m;“ |
| 645 | Vergleich | bruttoAusNettoRente: < → <= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoRente(m, o) < netto) lo = m;“ |
| 653 | Vergleich | bruttoAusNetto: <= → < in „if (netto <= P.minijob) return netto;“ |
| 655 | Vergleich | bruttoAusNetto: < → <= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoLohn(m, o).netto < netto) lo“ |
| 655 | Vergleich | bruttoAusNetto: > → >= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoLohn(m, o).netto < netto) lo“ |
| 655 | Vergleich | bruttoAusNetto: < → <= in „for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoLohn(m, o).netto < netto) lo“ |
| 674 | Vergleich | schaetzNetto: > → >= in „const zwei = adults === 2 && teile.every((x) => x[0] === 'lohn' && x[1] > 0);“ |
| 677 | Vergleich | schaetzNetto: > → >= in „if (!(b > 0)) return a;“ |
| 680 | Vergleich | schaetzNetto: >= → > in „const st = [1, 2, 3, 4, 5, 6].indexOf(Number(inp['stkl' + (i + 1)])) >= 0 ? Number(inp['stkl' + (i + 1)]) : o.“ |
| 696 | Vergleich | pfaendFreibetrag: >= → > in „return Math.round((P.grund + (n >= 1 ? P.erste : 0) + Math.max(0, n - 1) * P.weitere) * 100) / 100;“ |
| 704 | Vergleich | pfaendung: > → >= in „let betrag = stufe > frei ? Math.round((stufe - frei) * quote * 100 + 1e-6) / 100 : 0;“ |
| 705 | Vergleich | pfaendung: > → >= in „if (netto > P.hoechst) betrag = Math.round((betrag + netto - P.hoechst) * 100) / 100;“ |
| 706 | Vergleich | pfaendung: > → >= in „return { pfaendbar: betrag, bleibt: Math.round((netto - betrag) * 100) / 100, frei, ueberHoechst: netto > P.ho“ |
| 712 | Vergleich | pkonto: >= → > in „const unterhalt = Math.round(((n >= 1 ? P.erste : 0) + Math.max(0, n - 1) * P.weitere) * 100) / 100;“ |
| 747 | Vergleich | derive: > → >= in „const nettoGiven = liste ? true : inp.netto !== '' && inp.netto != null && num(inp.netto) > 0;“ |
| 750 | Vergleich | derive: > → >= in „const nettoGeschaetzt = !liste && !nettoGiven && brutto > 0;“ |
| 758 | Vergleich | derive: > → >= in „const unterhalt = kids + young > 0 ? num(inp.unterhalt) : 0;“ |
| 768 | Vergleich | derive: >= → > in „const art1 = liste ? hauptArt(1) : ARTEN.indexOf(aSel(inp.art1)) >= 0 ? aSel(inp.art1) : (inp.nichtArbeit ? 'r“ |
| 769 | Vergleich | derive: >= → > in „const art2 = liste && adults === 2 ? hauptArt(2) : ARTEN.indexOf(aSel(inp.art2)) >= 0 ? aSel(inp.art2) : (inp.“ |
| 791 | Vergleich | derive: > → >= in „const egBonusMoegl = inp.baby === 'da' && kidsU6 > egMehr;“ |
| 795 | Vergleich | egFrei: > → >= in „if (!(b > 0)) return { sgbLo: 0, sgbHi: 0, wgLo: 0, wgHi: 0 };“ |
| 798 | Vergleich | egFrei: < → <= in „const plusSicher = art ? art === 'plus' : b < egOhneArbeit, basisSicher = art ? art === 'basis' : b > egPlusMa“ |
| 798 | Vergleich | egFrei: > → >= in „const plusSicher = art ? art === 'plus' : b < egOhneArbeit, basisSicher = art ? art === 'basis' : b > egPlusMa“ |
| 802 | Vergleich | ohneVor: <= → < in „const ohneVor = (plus) => b <= (plus ? thrBasis / 2 : thrBasis);“ |
| 819 | Vergleich | derive: >= → > in „const uzAn = ['k1', 'k2', 'k3', 'ex', 'exk'].indexOf(inp.uzAn) >= 0 ? inp.uzAn : '';“ |
| 825 | Vergleich | derive: > → >= in „const kindEink = kids + young > 0 ? num(inp.kindEink) : 0;“ |
| 828 | Vergleich | derive: > → >= in „const waisen = kids + young > 0 ? num(inp.waisen) : 0;“ |
| 831 | Vergleich | derive: >= → > in „const uvgPartner = adults === 2 && ['neu', 'ehe', 'eltern'].indexOf(inp.uvgPartner) >= 0 ? inp.uvgPartner : ''“ |
| 833 | Vergleich | derive: > → >= in „const uvgWechsel = kids > 0 && !!inp.uvgWechsel;“ |
| 863 | Vergleich | derive: > → >= in „const unterhaltDirekt = adults === 1 && kids > 0 && !blank(inp.unterhalt) && unterhalt < uvgHoch;“ |
| 863 | Vergleich | derive: < → <= in „const unterhaltDirekt = adults === 1 && kids > 0 && !blank(inp.unterhalt) && unterhalt < uvgHoch;“ |
| 865 | Vergleich | derive: > → >= in „const uvgGrund = kids > 0 && unterhaltFehlt && !(uvgWechsel && kids === 1);“ |
| 872 | Vergleich | uvgFormel: > → >= in „const mitte12 = !!inp.kinder12 && kids14 === 0 && mitte > 0 ? 1 : 0;“ |
| 875 | Vergleich | derive: < → <= in „const ab12raus = kinder12 && bruttoEigen < R.uvg.min12;“ |
| 879 | Vergleich | derive: > → >= in „if (uvgGrund && !inp.unterhaltFehlt && unterhalt > 0) {“ |
| 894 | Vergleich | derive: >= → > in „if (kidsU6 >= 1 \|\| (unter16 >= 2 && unter16 <= 3)) p = Math.max(p, R.mehr.ae36);“ |
| 894 | Vergleich | derive: <= → < in „if (kidsU6 >= 1 \|\| (unter16 >= 2 && unter16 <= 3)) p = Math.max(p, R.mehr.ae36);“ |
| 899 | Vergleich | derive: >= → > in „if (kidsU6 === 0 && (kids - kids14 >= 1 \|\| kids >= 2) && p < R.mehr.ae36) mehrAEhoch = Math.min(R.mehr.ae36, R“ |
| 899 | Vergleich | derive: >= → > in „if (kidsU6 === 0 && (kids - kids14 >= 1 \|\| kids >= 2) && p < R.mehr.ae36) mehrAEhoch = Math.min(R.mehr.ae36, R“ |
| 899 | Vergleich | derive: < → <= in „if (kidsU6 === 0 && (kids - kids14 >= 1 \|\| kids >= 2) && p < R.mehr.ae36) mehrAEhoch = Math.min(R.mehr.ae36, R“ |
| 914 | Vergleich | derive: >= → > in „if (jahr >= 1900 && jahr <= 2010) {“ |
| 914 | Vergleich | derive: <= → < in „if (jahr >= 1900 && jahr <= 2010) {“ |
| 915 | Vergleich | derive: >= → > in „const ragJahre = jahr < 1947 ? 65 : jahr >= 1964 ? 67 : 65 + R.rag[jahr] / 12;“ |
| 918 | Vergleich | derive: <= → < in „alterGrenz = !alter && jahr + ragJahre <= heute;“ |
| 920 | Vergleich | gr: < → <= in „const gr = (a) => (a < 30 ? '<30' : a < 40 ? '30-39' : a < 50 ? '40-49' : '50+'); // vollendete Lebensjahre“ |
| 920 | Vergleich | gr: < → <= in „const gr = (a) => (a < 30 ? '<30' : a < 40 ? '30-39' : a < 50 ? '40-49' : '50+'); // vollendete Lebensjahre“ |
| 920 | Vergleich | gr: < → <= in „const gr = (a) => (a < 30 ? '<30' : a < 40 ? '30-39' : a < 50 ? '40-49' : '50+'); // vollendete Lebensjahre“ |
| 947 | Vergleich | derive: > → >= in „return a + Math.min(anders, lohn > 0 ? Math.max(0, R.versPauschale - lohn) : R.versPauschale);“ |
| 949 | Vergleich | derive: > → >= in „: sumIf((a, b) => a !== 'lohn' && a !== 'ohne' && b > 0 ? Math.min(b, R.versPauschale) : 0),“ |
| 967 | Vergleich | derive: > → >= in „mieteGegeben: !blank(inp.miete) && num(inp.miete) > 0,“ |
| 969 | Vergleich | derive: > → >= in „heizkosten: num(inp.heizkosten) > 0 && num(inp.heizkosten) < num(inp.miete) ? num(inp.heizkosten) : 0,“ |
| 969 | Vergleich | derive: < → <= in „heizkosten: num(inp.heizkosten) > 0 && num(inp.heizkosten) < num(inp.miete) ? num(inp.heizkosten) : 0,“ |
| 971 | Vergleich | derive: >= → > in „algZeit: !!inp.algZeit, algMonate: [12, 16, 20, 24, 30, 36, 48].indexOf(Number(inp.algMonate)) >= 0 ? Number(i“ |
| 974 | Vergleich | derive: >= → > in „lohnVorher: num(inp.lohnVorher), alterJahre: jahr >= 1900 && jahr <= 2010 ? heute - jahr - 0.5 : 0,“ |
| 974 | Vergleich | derive: <= → < in „lohnVorher: num(inp.lohnVorher), alterJahre: jahr >= 1900 && jahr <= 2010 ? heute - jahr - 0.5 : 0,“ |
| 995 | Vergleich | derive: > → >= in „kidsAlter: !!inp.kidsAlter \|\| (kids > 0 && kidsU6 === kids),“ |
| 998 | Vergleich | derive: >= → > in „ausbildung: ['kind', 'kindBetrieb', 'ich'].indexOf(inp.ausbildung) >= 0 ? inp.ausbildung : '',“ |
| 1003 | Vergleich | derive: >= → > in „azubi2b: inp.ausbildung === 'ich' ? (jahr >= 1900 && jahr <= 2010 ? (heute - jahr - 0.5 < 25 ? 'ja' : '') : (g“ |
| 1003 | Vergleich | derive: <= → < in „azubi2b: inp.ausbildung === 'ich' ? (jahr >= 1900 && jahr <= 2010 ? (heute - jahr - 0.5 < 25 ? 'ja' : '') : (g“ |
| 1003 | Vergleich | derive: < → <= in „azubi2b: inp.ausbildung === 'ich' ? (jahr >= 1900 && jahr <= 2010 ? (heute - jahr - 0.5 < 25 ? 'ja' : '') : (g“ |
| 1008 | Vergleich | derive: >= → > in „bhPerson: ['minder', 'erwVor25', 'erwNach25'].indexOf(inp.bhPerson) >= 0 ? inp.bhPerson : '',“ |
| 1022 | Vergleich | derive: >= → > in „pflegeHeim: inp.pflegeOrt === 'heim' && pg >= 1,“ |
| 1024 | Vergleich | derive: >= → > in „paarAlter: adults === 2 && ['ja', 'nein', 'weiss'].indexOf(inp.paarAlter) >= 0 ? inp.paarAlter : '',“ |
| 1038 | Vergleich | sgb2Freibetrag: > → >= in „if (b > 100) f += 0.2 * (Math.min(b, 520) - 100);“ |
| 1039 | Vergleich | sgb2Freibetrag: > → >= in „if (b > 520) f += 0.3 * (Math.min(b, 1000) - 520);“ |
| 1040 | Vergleich | sgb2Freibetrag: > → >= in „if (b > 1000) f += 0.1 * (Math.min(b, cap) - 1000);“ |
| 1049 | Vergleich | sgb2Freibetrag2b: > → >= in „if (b > 520) f += 0.3 * (Math.min(b, 1000) - 520);“ |
| 1050 | Vergleich | sgb2Freibetrag2b: > → >= in „if (b > 1000) f += 0.1 * (Math.min(b, cap) - 1000);“ |
| 1071 | Vergleich | unterhaltAnrechenbar: > → >= in „const pauschaleSchon = (h.vPausch \|\| 0) > 0 \|\| (h.erwerb && h.brutto - (h.brutto2 \|\| 0) >= R.versPauschale);“ |
| 1071 | Vergleich | unterhaltAnrechenbar: >= → > in „const pauschaleSchon = (h.vPausch \|\| 0) > 0 \|\| (h.erwerb && h.brutto - (h.brutto2 \|\| 0) >= R.versPauschale);“ |
| 1072 | Vergleich | unterhaltAnrechenbar: > → >= in „return Math.max(0, anr - (kgUeber > 0 && !pauschaleSchon && !ohnePauschale ? Math.min(kgUeber, R.versPauschale“ |
| 1137 | Vergleich | anteilig: > → >= in „const anteilig = () => pers.map((x) => (sumB > 0 ? h.netto * x[1] / sumB : h.netto / pers.length));“ |
| 1138 | Vergleich | nettosJe: > → >= in „const iL = pers.findIndex((x) => x[0] === 'lohn' && x[1] > 0);“ |
| 1139 | Vergleich | nettosJe: < → <= in „if (pers.length !== 2 \|\| iL < 0 \|\| LOHNART[pers[1 - iL][0]] \|\| !(pers[1 - iL][1] > 0)) return anteilig();“ |
| 1139 | Vergleich | nettosJe: > → >= in „if (pers.length !== 2 \|\| iL < 0 \|\| LOHNART[pers[1 - iL][0]] \|\| !(pers[1 - iL][1] > 0)) return anteilig();“ |
| 1150 | Vergleich | vPauschAndere: > → >= in „if (!h.liste) return pers.reduce((a, x) => a + (!LOHNART[x[0]] && x[1] > 0 ? Math.min(x[1], R.versPauschale) :“ |
| 1168 | Vergleich | kizMinderungEltern: > → >= in „return andere > bedarf ? andere - bedarf + R.kiz.anrechnung * arbeit : R.kiz.anrechnung * Math.max(0, gesamt -“ |
| 1176 | Vergleich | vermBald: > → >= in „const vermBald = (verm, grenze) => (verm > grenze && verm <= grenze * 1.1 ? [['verm.bald', { g: eur(grenze) }]“ |
| 1176 | Vergleich | vermBald: <= → < in „const vermBald = (verm, grenze) => (verm > grenze && verm <= grenze * 1.1 ? [['verm.bald', { g: eur(grenze) }]“ |
| 1180 | Vergleich | euAusschluss: > → >= in „const euAusschluss = (h) => h.eu && !h.euJahre5 && !h.euArbeit && !h.selbst && !(h.erwerb && h.brutto > 0);“ |
| 1209 | Vergleich | haushaltsFreibetrag: >= → > in „if (!h.pers \|\| !(h.netto >= 0)) return f1 + f2;“ |
| 1216 | Vergleich | bafoegAlter: < → <= in „const bafoegAlter = (h) => (h.alterJahre ? h.alterJahre < 45 : (h.gruppe === '' \|\| h.gruppe === '<30' \|\| h.gru“ |
| 1237 | Vergleich | kindergeld: > → >= in „const bay = (!h.land \|\| h.land === 'BY') && h.kidsU6 > (h.babyDa \|\| 0) && h.heute < 2028;“ |
| 1237 | Vergleich | kindergeld: < → <= in „const bay = (!h.land \|\| h.land === 'BY') && h.kidsU6 > (h.babyDa \|\| 0) && h.heute < 2028;“ |
| 1250 | Vergleich | lerzg: > → >= in „if (!(h.kidsU6 > 0) \|\| h.land !== 'SN') return [];“ |
| 1318 | Vergleich | wgEinkommen: > → >= in „const wA = sumB > 0 ? yA / sumB : 0.9, wB = sumB > 0 ? yB / sumB : 0.7;“ |
| 1318 | Vergleich | wgEinkommen: > → >= in „const wA = sumB > 0 ? yA / sumB : 0.9, wB = sumB > 0 ? yB / sumB : 0.7;“ |
| 1325 | Vergleich | wgEinkommen: >= → > in „if (gdbNum(h) === 100 \|\| (gdbNum(h) >= 50 && h.pflegegrad > 0)) freib += R.wohngeld.freibetragBehinderungMonat“ |
| 1325 | Vergleich | wgEinkommen: > → >= in „if (gdbNum(h) === 100 \|\| (gdbNum(h) >= 50 && h.pflegegrad > 0)) freib += R.wohngeld.freibetragBehinderungMonat“ |
| 1349 | Vergleich | wgEinkommen: > → >= in „const kindAbzugPess = (h.kindEink \|\| 0) > h.minijob ? R.wgKindFrei : kindAbzug;“ |
| 1365 | Vergleich | wgVorsichtig: > → >= in „if (h.vermoegen > R.wohngeld.vermoegenErste + R.wohngeld.vermoegenJeWeitere * (h.persons - 1)) return 0;“ |
| 1369 | Vergleich | wgVorsichtig: >= → > in „return w >= WG_MIN_ROH ? wgUeber12(h.persons, w, M) : 0;“ |
| 1380 | Vergleich | wohngeld0: > → >= in „if (h.vermoegen > vermLimit) return mk(id, 'nein', 'vermHoch', [['wohngeld.verm', { n: h.persons, limit: eur(v“ |
| 1386 | Vergleich | wohngeld0: <= → < in „if (h.miete <= 0) return mk(id, 'nein', 'vorausFehlt', [['wohngeld.keineMiete']]);“ |
| 1395 | Vergleich | wohngeld0: > → >= in „if (yOpt > yMaxHi) return mk(id, 'nein', 'einkoHoch', [['wohngeld.hoch'], grenze].concat(unb));“ |
| 1397 | Vergleich | wohngeld0: <= → < in „let level = yPess <= yMaxLo ? 'ja' : 'vielleicht';“ |
| 1405 | Vergleich | roh: >= → > in „const roh = (y) => { const w = wgBetrag(h.persons, M, y); return w >= WG_MIN_ROH ? wgUeber12(h.persons, w, M) “ |
| 1407 | Vergleich | wohngeld0: < → <= in „if (b >= 10) sch = a >= 10 && a < b ? ['schaetz.spanne', { a: eur(a), b: eur(b) }] : a >= 10 ? ['schaetz.eins'“ |
| 1416 | Vergleich | wohngeld0: > → >= in „if (h.miete > 0 && mittel < mindest) {“ |
| 1416 | Vergleich | wohngeld0: < → <= in „if (h.miete > 0 && mittel < mindest) {“ |
| 1441 | Vergleich | altersrenteMoeglich: > → >= in „if (!(h.pers \|\| []).some((x) => x[0] === 'rente' && x[1] > 0)) return false;“ |
| 1487 | Vergleich | kizRechnung: <= → < in „const vermGrenze = h.persons <= 2 ? R.kiz.vermZwei : R.kiz.vermDrei + R.kiz.vermJeWeiteres * (h.persons - 3);“ |
| 1496 | Vergleich | kizRechnung: < → <= in „if (vermUeber > 0 && minBrutto < minEink) return vermNein();“ |
| 1497 | Vergleich | kizRechnung: < → <= in „if (minBrutto < minEink && h.selbst) return mk(id, 'vielleicht', 'vielleicht', [['kiz.minEinkSelbst', { min: e“ |
| 1498 | Vergleich | kizRechnung: < → <= in „if (minBrutto < minEink) return mk(id, 'nein', 'minEink', [['kiz.minEink', { min: eur(minEink) }]]);“ |
| 1511 | Vergleich | kizRechnung0: > → >= in „const pe = (h.pers \|\| []).filter((x) => x[1] > 0);“ |
| 1512 | Vergleich | kizRechnung0: > → >= in „const rentnerAllein = h.adults === 1 && h.alter && pe.length > 0 && pe.every((x) => x[0] === 'rente');“ |
| 1530 | Vergleich | kizRechnung0: > → >= in „const keEins = (h.kids14 \|\| 0) + (h.young \|\| 0) === 1 && (h.kindEink \|\| 0) > h.minijob“ |
| 1556 | Vergleich | kizRechnung0: > → >= in „if (kz > 0 && estMit(bemHoch, kzKnapp + keAnr) > 0) return mk(id, 'vielleicht', 'vielleicht', [['kiz.knappKind“ |
| 1556 | Vergleich | kizRechnung0: > → >= in „if (kz > 0 && estMit(bemHoch, kzKnapp + keAnr) > 0) return mk(id, 'vielleicht', 'vielleicht', [['kiz.knappKind“ |
| 1561 | Vergleich | kizRechnung0: > → >= in „if (ke > h.minijob) {“ |
| 1564 | Vergleich | kizRechnung0: > → >= in „if (estMit(bemHoch, kzKnapp + Math.max(0, ke - nErw * (h.minijob + frei))) > 0) return mk(id, 'vielleicht', 'v“ |
| 1567 | Vergleich | kizRechnung0: > → >= in „if (kz > 0 && estMit(bemHoch, keAnr) > 0) return mk(id, 'nein', 'einkoHoch', [['kiz.zuHoch'], ['kiz.kindEinkNe“ |
| 1567 | Vergleich | kizRechnung0: > → >= in „if (kz > 0 && estMit(bemHoch, keAnr) > 0) return mk(id, 'nein', 'einkoHoch', [['kiz.zuHoch'], ['kiz.kindEinkNe“ |
| 1578 | Vergleich | kizRechnung0: < → <= in „if (mitKiz + wgVorsichtig(h) + erweitert < gesamtBedarf) return mkE('vielleicht', 'einkoNiedrig', [['kiz.zuNie“ |
| 1582 | Vergleich | kizRechnung0: < → <= in „if (mitKiz < gesamtBedarf) return mkE('vielleicht', 'vielleicht', [['kiz.mitWg', { max: eur(R.kiz.max) }], sch“ |
| 1586 | Vergleich | kizRechnung0: > → >= in „const estU = h.uvgOffen > 0 ? estMit(bemessung, kindAnr + h.uvgOffen) : est;“ |
| 1587 | Vergleich | kizRechnung0: >= → > in „if (est >= R.kiz.ampelGruenAb && estU >= R.kiz.ampelGruenAb) return mkE('ja', 'ja', [['kiz.ja', { max: eur(R.k“ |
| 1587 | Vergleich | kizRechnung0: >= → > in „if (est >= R.kiz.ampelGruenAb && estU >= R.kiz.ampelGruenAb) return mkE('ja', 'ja', [['kiz.ja', { max: eur(R.k“ |
| 1604 | Vergleich | ggeldUvgOffen: > → >= in „if (r.level !== 'ja' \|\| !(h.uvgOffenGG > 0)) return r;“ |
| 1655 | Vergleich | ggeldRechnung: > → >= in „const nurRente = (h.pers \|\| []).length > 0 && h.pers.every((x) => x[0] === 'rente' \|\| !(x[1] > 0)) && h.art1 =“ |
| 1655 | Vergleich | ggeldRechnung: > → >= in „const nurRente = (h.pers \|\| []).length > 0 && h.pers.every((x) => x[0] === 'rente' \|\| !(x[1] > 0)) && h.art1 =“ |
| 1677 | Vergleich | ggeldRechnung: > → >= in „if (h.adults === 2 \|\| h.children > 0) return mk(id, 'vielleicht', 'vielleicht', [['ggeld.ausbildungFamilie'], “ |
| 1689 | Vergleich | ggeldRechnung: > → >= in „if (h.vermoegen > schon) return mk(id, 'nein', 'vermHoch', [['ggeld.verm', { schon: eur(schon) }]].concat(verm“ |
| 1700 | Vergleich | ggeldRechnung: < → <= in „const u25 = eltern && h.adults === 1 && h.children === 0 && h.alterJahre && h.alterJahre < 25;“ |
| 1707 | Vergleich | ggeldRechnung: > → >= in „const u25Ausn = eltern && h.adults === 1 && h.alterJahre && h.alterJahre < 25 && (h.schwanger \|\| h.baby === 'b“ |
| 1720 | Vergleich | ggeldRechnung: > → >= in „if (h.ausbildung === 'kind' && h.young > 0) r = hm(r, 'ggeld.kindStudium');“ |
| 1726 | Vergleich | ggeldRechnung: > → >= in „if ((h.kids > 0 \|\| h.young > 0) && (r.level === 'ja' \|\| r.level === 'vielleicht')) r = mk(r.id, r.level, r.hl,“ |
| 1726 | Vergleich | ggeldRechnung: > → >= in „if ((h.kids > 0 \|\| h.young > 0) && (r.level === 'ja' \|\| r.level === 'vielleicht')) r = mk(r.id, r.level, r.hl,“ |
| 1728 | Vergleich | ggeldRechnung: > → >= in „const r2 = vMin && h.vermoegen > vMin ? hoechstensMoeglich(r, h.adults === 2 ? 'ggeld.vermAlter' : 'ggeld.verm“ |
| 1736 | Vergleich | ggeldRechnung: > → >= in „const r3 = kindNurEM(h) && r2.level === 'nein' && r2.hl === 'einkoHoch' && (h.kindEink \|\| 0) > 0“ |
| 1748 | Vergleich | kindOhneKiz: > → >= in „const kindOhneKiz = (h) => sozialamtKind(h) \|\| (kindNurEM(h) && h.bhPerson === 'erwVor25' && h.young > 0);“ |
| 1764 | Vergleich | ggeldRechnung0: > → >= in „h.kids > 0 && h.land && h.land !== 'BY' ? [['ggeld.schulbuch']] : [], h.miete > 0 ? [['kdu.angemessen']] : [])“ |
| 1764 | Vergleich | ggeldRechnung0: > → >= in „h.kids > 0 && h.land && h.land !== 'BY' ? [['ggeld.schulbuch']] : [], h.miete > 0 ? [['kdu.angemessen']] : [])“ |
| 1769 | Vergleich | ggeldRechnung0: > → >= in „const pufferUnt = h.children > 1 ? Math.max(0, unterhaltAnrechenbar(h) - unterhaltAnrechenbarMin(h)) : 0;“ |
| 1777 | Vergleich | ggeldRechnung0: > → >= in „const kindDeckt = h.children > 0 && kindEigen >= (h.regel - h.regelElt) + h.miete * h.children / h.persons;“ |
| 1777 | Vergleich | ggeldRechnung0: >= → > in „const kindDeckt = h.children > 0 && kindEigen >= (h.regel - h.regelElt) + h.miete * h.children / h.persons;“ |
| 1779 | Vergleich | ggeldRechnung0: > → >= in „const sofortTx = sofort > 0 ? [['ggeld.sofort', { sz: eur(R.sofortzuschlag) }]] : [];“ |
| 1780 | Vergleich | ggeldRechnung0: >= → > in „if (luecke >= R.grundsicherung.sicherAb) r = mk(id, 'ja', 'ja', bedarfTx('ja', bedarf).concat([['schaetz.eins'“ |
| 1781 | Vergleich | ggeldRechnung0: > → >= in „else if (luecke > -(R.grundsicherung.knappPuffer + mb.offen + (h.mehrAEhoch \|\| 0) - (h.mehrAE \|\| 0) + (h.egFre“ |
| 1795 | Vergleich | wegA: > → >= in „const wr = wohngeld(h), kr = h.children > 0 ? kinderzuschlag(h) : null;“ |
| 1824 | Vergleich | wegeLage: >= → > in „if (d >= P) lage = 'aVor';“ |
| 1827 | Vergleich | wegeLage: > → >= in „else if (a.kzReicht && h.children > 0 && -d <= R.kiz.erweitert + P && haushaltsFreibetrag(h) >= R.kiz.erweiter“ |
| 1827 | Vergleich | wegeLage: <= → < in „else if (a.kzReicht && h.children > 0 && -d <= R.kiz.erweitert + P && haushaltsFreibetrag(h) >= R.kiz.erweiter“ |
| 1827 | Vergleich | wegeLage: >= → > in „else if (a.kzReicht && h.children > 0 && -d <= R.kiz.erweitert + P && haushaltsFreibetrag(h) >= R.kiz.erweiter“ |
| 1832 | Vergleich | wegeLage: > → >= in „const key = a.kzOffen ? (a.wg > 0 \|\| a.wgOffen ? 'ggeld.vorrang' : 'ggeld.vorrangKiz') : 'ggeld.vorrangWg';“ |
| 1849 | Vergleich | bildungTeilhabe: > → >= in „const nurJung = h.kids === 0 && h.young > 0;“ |
| 1853 | Vergleich | bildungTeilhabe: > → >= in „let betreuung = (h.kidsU6 > 0 ? [['but.kita']] : []).concat(h.kids > h.kidsU6 ? [['but.hort']] : []);“ |
| 1853 | Vergleich | bildungTeilhabe: > → >= in „let betreuung = (h.kidsU6 > 0 ? [['but.kita']] : []).concat(h.kids > h.kidsU6 ? [['but.hort']] : []);“ |
| 1855 | Vergleich | bildungTeilhabe: > → >= in „: h.young === 0 && h.kids > 0 && h.kidsU6 === h.kids ? ['but.inhaltKlein', { teil: eur(R.but.teilhabeMonat) }]“ |
| 1909 | Vergleich | uvgKarte: > → >= in „if (!(h.waisen > 0)) return mk(id, 'nein', 'vorausFehlt', [['uvg.unterhalt']]);“ |
| 1924 | Vergleich | uvgKarte: > → >= in „const kindTx = h.kindEink > 0 && h.kids14 > 0 ? [['uvg.kindEink', { wk: eur(R.uvg.wk), az: eur(R.uvg.azubi) }]“ |
| 1924 | Vergleich | uvgKarte: > → >= in „const kindTx = h.kindEink > 0 && h.kids14 > 0 ? [['uvg.kindEink', { wk: eur(R.uvg.wk), az: eur(R.uvg.azubi) }]“ |
| 1930 | Vergleich | uvgKarte: > → >= in „if (h.kids === 1 && anr >= hoch) return mk(id, 'nein', 'vorausFehlt', [h.waisen > 0 ? ['uvg.genugW', { u: eur(“ |
| 1931 | Vergleich | uvgKarte: > → >= in „if (h.uvgKindAnr > 0 && anr + h.uvgKindAnr >= hoch) return mk(id, 'nein', 'vorausFehlt', [['uvg.kindEinkGenug'“ |
| 1931 | Vergleich | uvgKarte: >= → > in „if (h.uvgKindAnr > 0 && anr + h.uvgKindAnr >= hoch) return mk(id, 'nein', 'vorausFehlt', [['uvg.kindEinkGenug'“ |
| 1937 | Vergleich | uvgKarte: > → >= in „const teil = anr > 0 ? [h.waisen > 0 ? ['uvg.teilW', { u: eur(anr) }] : ['uvg.teil', { u: eur(anr) }]] : [];“ |
| 1937 | Vergleich | uvgKarte: > → >= in „const teil = anr > 0 ? [h.waisen > 0 ? ['uvg.teilW', { u: eur(anr) }] : ['uvg.teil', { u: eur(anr) }]] : [];“ |
| 1944 | Vergleich | uvgKarte: > → >= in „if (h.uvgKindAnr > 0 \|\| (kindTx.length && h.kids === 1 && h.kindEink > R.uvg.wk)) return mk(id, 'vielleicht', “ |
| 1968 | Vergleich | gsaEinkommen: > → >= in „const nettos = pers.map((x) => (h.liste ? x[2] : sumB > 0 ? h.netto * x[1] / sumB : h.netto / pers.length));“ |
| 2029 | Vergleich | hilfeLebensunterhalt: > → >= in „const rente2 = h.liste ? (h.pers \|\| []).some((x) => x[5] === 2 && x[0] === 'rente' && x[1] > 0) : h.art2 === '“ |
| 2032 | Vergleich | hilfeLebensunterhalt: > → >= in „const kinder = (h.adults === 1 \|\| (h.adults === 2 && h.alter)) && h.kids > 0 && gsaOk && !kindNurEM(h);“ |
| 2047 | Vergleich | hilfeLebensunterhalt: < → <= in „kindEigen < R.regelbedarf.kind0 + h.miete / h.persons - R.grundsicherung.sicherAb;“ |
| 2055 | Vergleich | hilfeLebensunterhalt: < → <= in „if (base.level === 'nein' \|\| base.level === 'na') return mk(id, base.level, base.hl, base.tx.filter((t) => HLU“ |
| 2063 | Vergleich | hilfeLebensunterhalt: > → >= in „if (h.kids14 > 0 \|\| h.young > 0) return ohneBetrag('hlu.kind15');“ |
| 2063 | Vergleich | hilfeLebensunterhalt: > → >= in „if (h.kids14 > 0 \|\| h.young > 0) return ohneBetrag('hlu.kind15');“ |
| 2066 | Vergleich | hilfeLebensunterhalt: < → <= in „const r = mk(id, 'vielleicht', 'vielleicht', [[lage]].concat(base.tx.filter((t) => HLU_WEG.indexOf(t[0]) < 0),“ |
| 2100 | Vergleich | grundsicherungAlter: > → >= in „if (vermSGB12(h) > schon) return mk(id, 'nein', 'vermHoch', [['gsa.verm', { schon: eur(schon) }]].concat(vermB“ |
| 2128 | Vergleich | grundsicherungAlter: > → >= in „const hatRente = (h.pers \|\| []).some((x) => x[0] === 'rente' && x[1] > 0);“ |
| 2138 | Vergleich | grundsicherungAlter: > → >= in „!eigen && h.miete > 0 ? [['kdu.angemessen']] : []);“ |
| 2152 | Vergleich | grundsicherungAlter: >= → > in „if (luecke >= R.grundsicherung.sicherAb) {“ |
| 2154 | Vergleich | grundsicherungAlter: >= → > in „const sch = offen ? ['schaetz.mind', { a: eur(lo) }] : hi - lo >= 10 && lo >= 10 ? ['schaetz.spanne', { a: eur“ |
| 2154 | Vergleich | grundsicherungAlter: >= → > in „const sch = offen ? ['schaetz.mind', { a: eur(lo) }] : hi - lo >= 10 && lo >= 10 ? ['schaetz.spanne', { a: eur“ |
| 2154 | Vergleich | grundsicherungAlter: >= → > in „const sch = offen ? ['schaetz.mind', { a: eur(lo) }] : hi - lo >= 10 && lo >= 10 ? ['schaetz.spanne', { a: eur“ |
| 2155 | Vergleich | grundsicherungAlter: >= → > in „const sicher = ja && lueckeN >= R.grundsicherung.sicherAb;“ |
| 2156 | Vergleich | grundsicherungAlter: >= → > in „r = mk(id, sicher ? 'ja' : 'vielleicht', sicher ? 'ja' : 'vielleicht', bedarfTx(lueckeN >= R.grundsicherung.si“ |
| 2157 | Vergleich | grundsicherungAlter: > → >= in „} else if (luecke > -(R.grundsicherung.knappPuffer + offen + pvOffen + (eigen \|\| h.kidsAlter ? 0 : Math.max(0,“ |
| 2164 | Vergleich | grundsicherungAlter: > → >= in „if (!eigen && h.adults === 2 && ((h.erwerb2 && h.brutto2 > 0) \|\| h.art2 === 'alg' \|\| h.young > 0 \|\| h.kids14 >“ |
| 2164 | Vergleich | grundsicherungAlter: > → >= in „if (!eigen && h.adults === 2 && ((h.erwerb2 && h.brutto2 > 0) \|\| h.art2 === 'alg' \|\| h.young > 0 \|\| h.kids14 >“ |
| 2164 | Vergleich | grundsicherungAlter: > → >= in „if (!eigen && h.adults === 2 && ((h.erwerb2 && h.brutto2 > 0) \|\| h.art2 === 'alg' \|\| h.young > 0 \|\| h.kids14 >“ |
| 2201 | Vergleich | bafZahl: >= → > in „const bafZahl = (bedarf, anr) => { const x = Math.round(bedarf - anr); return x >= BAF.minZahlung ? x : 0; };“ |
| 2204 | Vergleich | bafBedarf: >= → > in „const famMoeglich = !ich \|\| h.adults === 2 \|\| !(h.alterJahre >= 25);“ |
| 2215 | Vergleich | bafPers: > → >= in „return h.pers.map((x, i) => ({ art: x[0], b: x[1], n: h.brutto > 0 ? h.netto * x[1] / h.brutto : (i === 0 ? h.“ |
| 2230 | Vergleich | bafEink: > → >= in „const L = ps.filter((x) => x.art === 'lohn' && !x.selbst && x.b > 0);“ |
| 2239 | Vergleich | bafEink: >= → > in „if (L.indexOf(x) >= 0 \|\| x.art === 'ohne') return;“ |
| 2264 | Vergleich | bafEink21: > → >= in „if (x.art === 'lohn' && !x.selbst && x.b > 0) {“ |
| 2295 | Vergleich | bafSchaetz: < → <= in „if (max < BAF.minZahlung) return null;“ |
| 2296 | Vergleich | bafSchaetz: < → <= in „if (min < BAF.minZahlung) return ['schaetz.bis', { b: eur(b) }];“ |
| 2297 | Vergleich | bafSchaetz: >= → > in „return a >= b ? ['schaetz.eins', { a: eur(a) }] : ['schaetz.spanne', { a: eur(a), b: eur(b) }];“ |
| 2311 | Vergleich | bafAnrElternSpanne: <= → < in „for (let k = 0; k <= ns; k++) {“ |
| 2338 | Vergleich | bafSchaetzIch: >= → > in „const beginnAb30 = h.gruppe === '40-49' \|\| (ab30 && h.alterJahre >= 37);“ |
| 2357 | Vergleich | bafoeg0: <= → < in „if (e21.ja <= fb) return mk(id, 'ja', 'ja', [['bafoeg.kindJa', p]].concat(bafSchaetzKind(h)));“ |
| 2365 | Vergleich | bafoeg0: <= → < in „if (kleinste <= bafoegNullGrenze(R.bafoeg.bedarfMax)) {“ |
| 2385 | Vergleich | bafoeg0: > → >= in „if (vermUeber / R.bafoeg.bwzMonate > bafoegNullGrenze(bedarfIch)) return mk(id, 'nein', 'vermHoch', [['bafoeg.“ |
| 2389 | Vergleich | bafoeg0: > → >= in „if (vermUeber > 0) return mk(id, 'vielleicht', 'vielleicht', [['bafoeg.vermTeil', { verm: eur(vermGrenze), mon“ |
| 2390 | Vergleich | bafoeg0: > → >= in „if (vermUeberMax > 0) return mk(id, 'vielleicht', 'vielleicht', [['bafoeg.vermEvtl', { verm: eur(vermBasis), m“ |
| 2430 | Vergleich | hatBeh: > → >= in „const hatBeh = (h) => !!(h.bhPerson \|\| gdbEff(h) \|\| h.gdbAntrag \|\| h.erwerbsgemindert \|\| h.pflegegrad > 0 \|\| h“ |
| 2464 | Vergleich | erwerbsminderungsrente: > → >= in „const hatRente = (h.pers \|\| []).some((x) => x[0] === 'rente' && x[1] > 0);“ |
| 2476 | Vergleich | emrenteJung: >= → > in „if (!h.emStd && h.wfbm) return h.wfbmJahre >= 20 ? mk(id, 'ja', 'ja', [['emrente.wfbm20']]) : mk(id, 'vielleic“ |
| 2486 | Vergleich | emrenteJung: >= → > in „if (h.wfbm) return h.wfbmJahre >= 20 ? mk(id, 'ja', 'ja', [[art], ['emrente.wfbm20'], emHinzuTx(h)]) : mk(id, “ |
| 2500 | Vergleich | nettoSpanne: <= → < in „const nettoSpanne = (b, nettoIII) => [R.alg.netto[0], Math.max(b <= R.alg.kleinBis ? R.alg.nettoKlein : R.alg.“ |
| 2500 | Vergleich | nettoSpanne: > → >= in „const nettoSpanne = (b, nettoIII) => [R.alg.netto[0], Math.max(b <= R.alg.kleinBis ? R.alg.nettoKlein : R.alg.“ |
| 2521 | Vergleich | alg10: > → >= in „if (h.art1 === 'alg' \|\| (h.adults === 2 && h.art2 === 'alg') \|\| (h.pers \|\| []).some((x) => x[0] === 'alg' && x“ |
| 2539 | Vergleich | alg10: > → >= in „if (h.lohnVorher > 0 && h.lohnVorher <= h.minijob) return mk(id, 'vielleicht', 'vielleicht', [['alg1.minijob',“ |
| 2539 | Vergleich | alg10: <= → < in „if (h.lohnVorher > 0 && h.lohnVorher <= h.minijob) return mk(id, 'vielleicht', 'vielleicht', [['alg1.minijob',“ |
| 2546 | Vergleich | alg10: > → >= in „const algAlterOffen = h.adults === 2 && R.alg.dauer.some((r) => r[1] > 0 && h.algMonate >= r[0]);“ |
| 2546 | Vergleich | alg10: >= → > in „const algAlterOffen = h.adults === 2 && R.alg.dauer.some((r) => r[1] > 0 && h.algMonate >= r[0]);“ |
| 2548 | Vergleich | alg10: >= → > in „const row = R.alg.dauer.find((r) => h.algMonate >= r[0] && h.alterJahre >= r[1]);“ |
| 2548 | Vergleich | alg10: >= → > in „const row = R.alg.dauer.find((r) => h.algMonate >= r[0] && h.alterJahre >= r[1]);“ |
| 2551 | Vergleich | alg10: > → >= in „if (h.lohnVorher > 0) {“ |
| 2572 | Vergleich | alg10: >= → > in „tx.push(lo >= hi ? ['schaetz.eins', { a: eur(hi) }] : ['schaetz.spanne', { a: eur(lo), b: eur(hi) }]);“ |
| 2587 | Vergleich | krankengeld: > → >= in „if (h.art1 === 'kg' \|\| (h.adults === 2 && h.art2 === 'kg') \|\| (h.pers \|\| []).some((x) => x[0] === 'kg' && x[1]“ |
| 2593 | Vergleich | krankengeld: > → >= in „if (h.lohnVorher > 0 && h.lohnVorher <= h.minijob) return mk(id, 'nein', 'vorausFehlt', [['krank.minijob', { m“ |
| 2593 | Vergleich | krankengeld: <= → < in „if (h.lohnVorher > 0 && h.lohnVorher <= h.minijob) return mk(id, 'nein', 'vorausFehlt', [['krank.minijob', { m“ |
| 2599 | Vergleich | krankengeld: > → >= in „const rente = (h.pers \|\| []).some((x, i) => x[0] === 'rente' && x[1] > 0 && (h.liste ? x[5] : i + 1) === 1);“ |
| 2600 | Vergleich | krankengeld: >= → > in „if (rente) tx.unshift([h.heute >= 2027 ? 'krank.rente27' : 'krank.rente']);“ |
| 2601 | Vergleich | krankengeld: >= → > in „if (h.heute >= 2027) tx.push(['krank.ende27']);“ |
| 2602 | Vergleich | krankengeld: > → >= in „if (h.lohnVorher > 0) {“ |
| 2624 | Vergleich | elterngeldBerechnen: < → <= in „if (n < E.grenzeUnten) q = Math.min(1, E.satz + Math.floor((E.grenzeUnten - n) / 2) * 0.001);“ |
| 2629 | Vergleich | elterngeldBerechnen: > → >= in „let kern = o.nach > 0 ? Math.min(E.max, q * Math.max(0, Math.min(n, E.deckel) - Math.max(0, o.nach - E.pausch)“ |
| 2649 | Vergleich | egNettoAmtlich: > → >= in „if (!(netto > 0)) return netto;“ |
| 2654 | Vergleich | egNettoAmtlich: <= → < in „if (brutto <= P.uebergang) return netto;“ |
| 2671 | Vergleich | elterngeld: > → >= in „if (!(jahrArbeit > R.eg.einkommenGrenze) \|\| (r.level !== 'ja' && r.level !== 'vielleicht')) return r;“ |
| 2688 | Vergleich | elterngeld0: > → >= in „const vor = egNettoAmtlich(h, h.egVor, false), nach = h.egNach > 0 ? egNettoAmtlich(h, h.egNach, true) : h.egN“ |
| 2694 | Vergleich | elterngeld0: > → >= in „if (h.egNach > 0) {“ |
| 2700 | Vergleich | elterngeld0: > → >= in „if (kinder > 1) tx.push([kinder >= 3 ? 'eg.mehrlingeDrei' : 'eg.mehrlinge', mehr]);“ |
| 2701 | Vergleich | elterngeld0: >= → > in „if (geschw >= 2) tx.push(['eg.geschwister', { min: eur(R.eg.bonusMin) }]);“ |
| 2724 | Vergleich | hilfeZurPflege: < → <= in „if (h.pflegegrad < 1 && !h.pflegeAntrag) return mk(id, 'nein', 'vorausFehlt', [['hzp.keine']]);“ |
| 2775 | Vergleich | mutterschaftsgeld: <= → < in „if (lohn.some((x) => x[1] <= h.minijob)) tx.push(['mu.minijob', p]);“ |
| 2787 | Vergleich | kinderkrankengeld: > → >= in „if (!pers.some((x) => x[0] === 'lohn' && x[1] > h.minijob)) return mk(id, 'nein', 'vorausFehlt', [['kkg.ohne']“ |
| 2818 | Vergleich | blindenhilfe: > → >= in „if (vermSGB12(h) > R.grundsicherung.schonAllein * h.adults + 500 * h.children) return mk(id, 'nein', 'vermHoch“ |
| 2820 | Vergleich | blindenhilfe: <= → < in „const tx = [h.netto <= grenze ? ['blh.unter', { grenze: eur(grenze) }] : ['blh.ueber', { grenze: eur(grenze), “ |
| 2826 | Vergleich | blindenhilfe: >= → > in „const nw60 = h.land === 'NW' && h.bhPerson !== 'erwVor25' && h.adults === 1 && h.alterJahre >= R.landBlind.nw.“ |
| 2833 | Vergleich | blindenhilfe: >= → > in „if (landB && h.bhPerson !== 'minder' && !(h.pflegegrad >= 2 && h.land !== 'BY')) {“ |
| 2844 | Vergleich | blindenhilfe: >= → > in „if (h.pflegegrad >= 2) tx.push(['blh.pflege']);“ |
| 2872 | Vergleich | asylbewerber0: > → >= in „const lohnNetto = h.erwerb \|\| h.erwerb2 ? (h.pers \|\| []).reduce((a, x) => a + (x[0] === 'lohn' ? (h.liste ? x[“ |
| 2880 | Vergleich | asylbewerber0: < → <= in „if (lueckeHoch < -R.grundsicherung.knappPuffer) return mk(id, 'nein', 'einkoHoch', tx);“ |
| 2882 | Vergleich | asylbewerber0: > → >= in „if (vermUeber > 0 \|\| h.netto > 0 \|\| luecke < R.grundsicherung.sicherAb) return mk(id, 'vielleicht', 'vielleich“ |
| 2882 | Vergleich | asylbewerber0: > → >= in „if (vermUeber > 0 \|\| h.netto > 0 \|\| luecke < R.grundsicherung.sicherAb) return mk(id, 'vielleicht', 'vielleich“ |
| 2882 | Vergleich | asylbewerber0: < → <= in „if (vermUeber > 0 \|\| h.netto > 0 \|\| luecke < R.grundsicherung.sicherAb) return mk(id, 'vielleicht', 'vielleich“ |
| 2891 | Vergleich | schwerbRente: >= → > in „if (!(gdbNum(h) >= 50) && !h.gdbAntrag) return keinBeh(id);“ |
| 2898 | Vergleich | schwerbRente: >= → > in „if (!(j >= 1900 && j <= 2010) \|\| h.adults === 2) return mk(id, 'vielleicht', 'vielleicht', [['srente.allg', { “ |
| 2898 | Vergleich | schwerbRente: <= → < in „if (!(j >= 1900 && j <= 2010) \|\| h.adults === 2) return mk(id, 'vielleicht', 'vielleicht', [['srente.allg', { “ |
| 2899 | Vergleich | schwerbRente: <= → < in „const frei = j <= 1951 ? R.srente.bis1951 : j >= 1964 ? R.srente.frei : R.srente.frei - 2 + R.rag[j] / 12;“ |
| 2899 | Vergleich | schwerbRente: >= → > in „const frei = j <= 1951 ? R.srente.bis1951 : j >= 1964 ? R.srente.frei : R.srente.frei - 2 + R.rag[j] / 12;“ |
| 2936 | Vergleich | pauschbetrag: >= → > in „const hilflos = g === 'H' \|\| h.blind === 'blind' \|\| h.pflegegrad >= 4;“ |
| 2946 | Vergleich | pauschbetrag: >= → > in „else if (gdbNum(h) >= 80 \|\| (gdbNum(h) >= 70 && h.mzG)) tx.push(['pausch.fahrt', { betrag: eur(900) }]);“ |
| 2946 | Vergleich | pauschbetrag: >= → > in „else if (gdbNum(h) >= 80 \|\| (gdbNum(h) >= 70 && h.mzG)) tx.push(['pausch.fahrt', { betrag: eur(900) }]);“ |
| 2947 | Vergleich | pauschbetrag: < → <= in „if (h.alter \|\| h.netto * 12 < gfbFuer(h.heute)) tx.push(['pausch.steuer']);“ |
| 2948 | Vergleich | pauschbetrag: < → <= in „if (g === 'H' && h.pflegegrad < 2) tx.push(['pflege.pauschbetrag', { betrag: eur(R.pflegePausch.H) }]);“ |
| 2950 | Vergleich | pauschbetrag: >= → > in „return !g && h.blind === 'blind' && !(h.pflegegrad >= 4) ? mk(id, 'vielleicht', 'vielleicht', tx) : mk(id, 'ja“ |
| 2964 | Vergleich | ausweis0: >= → > in „if (gdbEff(h) && g >= 50) {“ |
| 2975 | Vergleich | ausweis0: >= → > in „if (gdbEff(h) && g >= 30 && h.alter && h.adults === 1) return mk(id, 'nein', 'vorausFehlt', [['ausweis.niedrig“ |
| 2976 | Vergleich | ausweis0: >= → > in „if (gdbEff(h) && g >= 30) return mk(id, 'vielleicht', 'vielleicht', [['ausweis.gleich']]);“ |
| 3002 | Vergleich | blindengeld0: > → >= in „const nwAlter = h.land === 'NW' && h.bhPerson !== 'minder' && h.bhPerson !== 'erwVor25' && h.adults === 1 && h“ |
| 3003 | Vergleich | blindengeld0: >= → > in „const fest = h.bhPerson === 'minder' ? LB.kind[h.land] : nwAlter ? (nwAlter >= LB.nw.alter ? LB.nw.ab60 : R.bl“ |
| 3007 | Vergleich | blindengeld0: >= → > in „return mk(id, 'ja', 'ja', [t1].concat(h.pflegegrad >= 2 ? [['blindengeld.pflegeLand']] : []));“ |
| 3015 | Vergleich | blindengeld0: >= → > in „return mk(id, 'ja', 'ja', [['blindengeld.landJa', { von: eur(R.landBlind.von), bis: eur(R.landBlind.bis) }], b“ |
| 3021 | Vergleich | blindengeld0: >= → > in „if (h.pflegegrad >= 2) {“ |
| 3036 | Vergleich | je: <= → < in „const je = (b, ab) => { const o = {}; for (let g = 1; g <= 5; g++) o[g] = g >= ab ? (typeof b === 'object' ? b“ |
| 3036 | Vergleich | je: >= → > in „const je = (b, ab) => { const o = {}; for (let g = 1; g <= 5; g++) o[g] = g >= ab ? (typeof b === 'object' ? b“ |
| 3059 | Vergleich | pflegeFuer: >= → > in „pg = [1, 2, 3, 4, 5].indexOf(Number(pg)) >= 0 ? Number(pg) : 0;“ |
| 3060 | Vergleich | pflegeFuer: > → >= in „return pflegeLeistungen().filter((l) => pg >= l.ab && (pg > 0 \|\| l.ab === 0))“ |
| 3081 | Vergleich | pflegeplus: >= → > in „if (h.pflegegrad >= 2) tx.push(['pflegeplus.budget', { betrag: eur(R.entlastungsbudget) }]);“ |
| 3083 | Vergleich | pflegeplus: >= → > in „if (h.wohnform === 'heim' && h.pflegegrad >= 2) return mk(id, 'vielleicht', 'vielleicht', [['pflege.wohnform',“ |
| 3147 | Vergleich | zuzahlung: >= → > in „if (gdbEff(h) === 'H' \|\| h.mzAG \|\| h.blind === 'blind' \|\| h.pflegegrad >= 3) tx.push(['zuzahl.fahrt']);“ |
| 3178 | Vergleich | wbsWerbung: > → >= in „if (x[4] \|\| !(x[0] === 'lohn' \|\| x[0] === 'wfbm') \|\| !(x[1] > 0)) return;“ |
| 3191 | Vergleich | wbsGrenze: <= → < in „const basis = h.persons <= 1 ? ein : zwei + (h.persons - 2) * weitere;“ |
| 3213 | Vergleich | gr: <= → < in „let g = (h.persons <= 1 ? w.ein : w.zwei + (h.persons - 2) * w.weitere) + h.children * w.kind;“ |
| 3214 | Vergleich | gr: <= → < in „if (w.plus1 && h.persons <= 1) g += w.plus1; else if (w.plus2 && h.persons === 2) g += w.plus2;“ |
| 3227 | Vergleich | stufenTx: <= → < in „const du = ST.find((x) => jahr <= gS(x[1])), vl = ST.find((x) => nachAbzug <= gS(x[1]));“ |
| 3227 | Vergleich | stufenTx: <= → < in „const du = ST.find((x) => jahr <= gS(x[1])), vl = ST.find((x) => nachAbzug <= gS(x[1]));“ |
| 3230 | Vergleich | wbs: > → >= in „const gdS = gdbNum(h), pgS = h.pflegegrad > 0;“ |
| 3231 | Vergleich | wbs: >= → > in „const freiS = (gdS === 100 \|\| (gdS >= 80 && pgS) ? R.wbs.schwerbFreiHoch : gdS >= 50 && pgS ? R.wbs.schwerbFre“ |
| 3231 | Vergleich | wbs: >= → > in „const freiS = (gdS === 100 \|\| (gdS >= 80 && pgS) ? R.wbs.schwerbFreiHoch : gdS >= 50 && pgS ? R.wbs.schwerbFre“ |
| 3232 | Vergleich | wbs: <= → < in „if (jahr <= grenze) return mk(id, 'ja', 'ja', [['wbs.landGrenze', { land, grenze: eur(grenze), stand: L.stand “ |
| 3235 | Vergleich | wbs: > → >= in „const gdL = gdbNum(h), pgL = h.pflegegrad > 0;“ |
| 3236 | Vergleich | wbs: >= → > in „const freiL = (gdL === 100 \|\| (gdL >= 80 && pgL) ? R.wbs.schwerbFreiHoch : gdL >= 50 && pgL ? R.wbs.schwerbFre“ |
| 3236 | Vergleich | wbs: >= → > in „const freiL = (gdL === 100 \|\| (gdL >= 80 && pgL) ? R.wbs.schwerbFreiHoch : gdL >= 50 && pgL ? R.wbs.schwerbFre“ |
| 3241 | Vergleich | wbs: <= → < in „return jahr <= bund ? mk(id, 'ja', 'ja', [['wbs.landJa', { grenze: eur(bund) }], ['wbs.landStelle']]) : mk(id,“ |
| 3253 | Vergleich | wbs: >= → > in „const frei = (gd >= 50 ? R.wbs.byFreiGdb : 0) + (h.bhWeitere \|\| 0) * R.wbs.byFreiGdb + (h.uzTitel ? uzJahr : M“ |
| 3258 | Vergleich | wbs: <= → < in „if (netto <= grenze) return mk(id, 'vielleicht', 'vielleicht', [['wbs.rand', { grenze: eur(grenze) }], ['wbs.a“ |
| 3259 | Vergleich | wbs: <= → < in „if (netto <= max) return mk(id, 'vielleicht', 'vielleicht', [['wbs.gebiet', { grenze: eur(grenze), max: eur(ma“ |
| 3413 | Vergleich | uzHinweise: > → >= in „if (!(h.uzBetrag > 0)) return;“ |
| 3437 | Vergleich | zukunft: > → >= in „if (a1.level === 'ja' && h.arbeitSit === 'arbeitslos' && h.lohnVorher > 0) { quelle = 'alg'; art = 'alg'; betr“ |
| 3438 | Vergleich | zukunft: > → >= in „if (!(betrag > 0) && (krg.level === 'ja' \|\| krg.level === 'vielleicht') && (h.krankWochen === 'unter6' \|\| h.kr“ |
| 3438 | Vergleich | zukunft: > → >= in „if (!(betrag > 0) && (krg.level === 'ja' \|\| krg.level === 'vielleicht') && (h.krankWochen === 'unter6' \|\| h.kr“ |
| 3439 | Vergleich | zukunft: > → >= in „if (!(betrag > 0) && eg.level === 'ja' && h.baby === 'bald' && h.adults === 1 && h.egVor != null && !(h.egNach“ |
| 3439 | Vergleich | zukunft: > → >= in „if (!(betrag > 0) && eg.level === 'ja' && h.baby === 'bald' && h.adults === 1 && h.egVor != null && !(h.egNach“ |
| 3440 | Vergleich | zukunft: > → >= in „if (!quelle \|\| !(betrag > 0)) return null;“ |
| 3442 | Vergleich | zukunft: > → >= in „const netto1 = h.adults === 1 ? h.netto : h.brutto > 0 ? nettosJe(h)[0] : 0;“ |
| 3444 | Vergleich | zukunft: > → >= in „return { h: derive(inp2), quelle, betrag, ohneLohn: h.art1 === 'lohn' && b1 > 0 };“ |
| 3478 | Vergleich | kartenHinweise: >= → > in „else if (r.id === 'kindergeld' && h.heute >= 2027 && (r.level === 'ja' \|\| r.level === 'vielleicht' \|\| r.level “ |
| 3508 | Vergleich | besondere: > → >= in „if (h.autoWert > R.autoPruefen && !h.autoBraucht && (id === 'ggeld' \|\| id === 'kiz')) { kappe(r); zu(r, 'auto.“ |
| 3525 | Vergleich | besondere: > → >= in „if (id === 'ggeld' && ((h.adults === 1 && h.children > 0) \|\| h.uzBetrag > 0)) zu(r, 'ggeld.umgang');“ |
| 3525 | Vergleich | besondere: > → >= in „if (id === 'ggeld' && ((h.adults === 1 && h.children > 0) \|\| h.uzBetrag > 0)) zu(r, 'ggeld.umgang');“ |
| 3535 | Vergleich | bafUnsicher: < → <= in „if (i < 0) return tx;“ |
| 3539 | Vergleich | bafUnsicher: < → <= in „const neu = ps && ps[1].a.eur < b.eur ? ['schaetz.spanne', { a: ps[1].a, b }] : ps ? tx[i] : ['schaetz.bis', {“ |
| 3546 | Vergleich | evaluate: > → >= in „if (!(lv > 0 \|\| av > 0)) return out;“ |
| 3546 | Vergleich | evaluate: > → >= in „if (!(lv > 0 \|\| av > 0)) return out;“ |
| 3548 | Vergleich | evaluate: > → >= in „const p2 = lv > 0 ? evaluateKern(Object.assign({}, inp, ohne, { vermoegen: vm + lv })) : null;“ |
| 3549 | Vergleich | evaluate: > → >= in „const p3 = av > 0 ? evaluateKern(Object.assign({}, inp, ohne, { vermoegen: vm + lv + av })) : null;“ |
| 3565 | Vergleich | vermGrenzen: > → >= in „const unsicher = h.gruppe === '' \|\| h.adults > 1 \|\| !!h.gruppeAlt;“ |
| 3572 | Vergleich | vermGrenzen: <= → < in „kiz: h.persons <= 2 ? R.kiz.vermZwei : R.kiz.vermDrei + R.kiz.vermJeWeiteres * (h.persons - 3) };“ |
| 3628 | Vergleich | kizBezugAnwenden: > → >= in „if (gg.level === 'ja' && (!(rest > R.kiz.restSicher) \|\| vorrang)) { gg.level = 'vielleicht'; if (gg.hl === 'ja“ |
| 3672 | Vergleich | evaluateKern: > → >= in „const hK = kdu15 && h.miete > kdu15 ? Object.assign({}, h, { miete: kdu15 }) : h;“ |
| 3682 | Vergleich | evaluateKern: > → >= in „if (kdu && h.miete > kdu) {“ |
| 3698 | Vergleich | evaluateKern: >= → > in „pflegeplus(h), budgetArbeit(h), rundfunk(h, gg, gsa, { hzp, blh, baf, bab: babK, hlu }), zuzahlung(h), babK, w“ |
| 3716 | Vergleich | evaluateKern: >= → > in „const i = r.tx.findIndex((t) => HLU_VERWEIS.indexOf(t[0]) >= 0);“ |
| 3717 | Vergleich | evaluateKern: >= → > in „if (i >= 0) r.tx = r.tx.slice(0, i + 1).concat([['hlu.siehe']], r.tx.slice(i + 1));“ |
| 3725 | Vergleich | evaluateKern: >= → > in „if (zk) { const i = zus.findIndex((z) => ['z.grenzen', 'z.verfahren', 'z.stichtag'].indexOf(z[0]) >= 0); zus.s“ |
| 3725 | Vergleich | evaluateKern: < → <= in „if (zk) { const i = zus.findIndex((z) => ['z.grenzen', 'z.verfahren', 'z.stichtag'].indexOf(z[0]) >= 0); zus.s“ |

## b) Grenzen

Je Fall die Felder `"grenze"` (kurzer Name, z. B. „KiZ Mindesteinkommen Paar“) und `"seite"` (`unter`, `auf` oder `über`); mehrere Grenzen: `"grenzen": [{ "grenze": …, "seite": … }]`. Eine Grenze ist erst gut geprüft, wenn es Fälle auf beiden Seiten gibt (am besten genau darauf und knapp daneben).

Noch kein Fall mit Feld „grenze“.

Grenzfälle ohne Feld „grenze“ (nur Freitext „grenzfall“): F06, F07, F10, F12, F16, F17, F18, F23, F26, F30.

## c) Leistungskarten × Einstufung × Fassung

Zelle: Fälle, in denen die App für diese Karte diese Einstufung zeigt und der Sollwert stimmt. **Lücke** = kein Fall, – = Karte gibt es in dieser Fassung nicht.
Start-Version und Vollversion zeigen dieselben Karten (siehe `test/fallbibliothek/pruefe.js`), deshalb sind ihre Spalten gleich.

| Karte | S wahrsc. | S möglic. | S unwahr. | V wahrsc. | V möglic. | V unwahr. | P wahrsc. | P möglic. | P unwahr. |
|---|---|---|---|---|---|---|---|---|---|
| Wohngeld (wohngeld) | F01, F02, F03, F04, F05, F16 | F06, F14 | F07 | F01, F02, F03, F04, F05, F16 | F06, F14 | F07 | F01, F02, F03, F04, F05, F16 | F06, F14 | F07 |
| Grundsicherungsgeld (ggeld) | F14, F15, F17, F19, F29 | F16, F18, F30 | F20 | F14, F15, F17, F19, F29 | F16, F18, F30 | F20 | – | – | – |
| Rundfunkbeitrag-Befreiung (rundfunk) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** |
| Wohnberechtigungsschein (wbs) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | – | – | – |
| Kindergeld (kindergeld) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | – | – | – |
| Kinderzuschlag (kiz) | F08, F09, F11 | F13, F16, F17 | F10, F12, F19, F20 | F08, F09, F11 | F13, F16, F17 | F10, F12, F19, F20 | – | – | – |
| Bildung und Teilhabe (but) | F08, F19 | **Lücke** | F20 | F08, F19 | **Lücke** | F20 | – | – | – |
| Unterhaltsvorschuss (uvg) | F19 | **Lücke** | **Lücke** | F19 | **Lücke** | **Lücke** | – | – | – |
| Grundsicherung im Alter (gsa) | F21, F22 | F23 | **Lücke** | F21, F22 | F23 | **Lücke** | F21, F22 | F23 | **Lücke** |
| Hilfe zum Lebensunterhalt (hlu) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** |
| BAföG (bafoeg) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | – | – | – |
| Pflegegeld (pflege) | F24, F25, F26, F28 | **Lücke** | F27 | F24, F25, F26, F28 | **Lücke** | F27 | F24, F25, F26, F28 | **Lücke** | F27 |
| Arbeitslosengeld (alg1) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | – | – | – |
| Krankengeld (krankengeld) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | – | – | – |
| Elterngeld (elterngeld) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | – | – | – |
| Mutterschaftsgeld (mutter) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | – | – | – |
| Kinderkrankengeld (kkg) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | – | – | – |
| Hilfe zur Pflege (hzp) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** |
| Landespflegegeld (lpg) | F24 | **Lücke** | F26 | F24 | **Lücke** | F26 | F24 | **Lücke** | F26 |
| Asylbewerberleistungen (asylblg) | **Lücke** | F30 | **Lücke** | **Lücke** | F30 | **Lücke** | – | – | – |
| Kindergeld für erwachsene Kinder mit Behinderung (kgBeh) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** |
| Erwerbsminderungsrente (emrente) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** |
| Schwerbehinderten-Altersrente (srente) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** |
| Eingliederungshilfe (eingl) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | – | – | – |
| Behinderten-Pauschbetrag (pausch) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** |
| Schwerbehindertenausweis (ausweis) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** |
| Blindengeld (blindengeld) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** |
| Blindenhilfe (blh) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** |
| Pflege: weitere Leistungen (pflegeplus) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** |
| Hilfen zur Arbeit (arbeit) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | – | – | – |
| Zuzahlungsbefreiung (zuzahl) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** |
| Berufsausbildungsbeihilfe (bab) | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | **Lücke** | – | – | – |

S = Start-Version, V = Vollversion, P = SoLo Pflege & Rente; wahrsc. = wahrscheinlich, möglic. = möglich, unwahr. = unwahrscheinlich.

