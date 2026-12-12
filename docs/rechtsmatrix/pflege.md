# Rechtsmatrix Pflege & Rente (bereinigt, Stand 24.11.2026)

Grundlage für künftige Aktualitätsprüfungen. Zusammengeführt aus zwei unabhängigen Prüfungen (Claude „pflege-rente“, Fable „fable-pflege-rente“) und der Korrektur vom 24.11.2026. Testfälle: `test/rechtsmatrix/pflege.json`, Läufer `test/test-rechtsmatrix-pflege.js` (Marke `[vp-pflege]`). Abruf aller Quellen: 24.11.2026, wenn nicht anders genannt.

## 1. Rechtsgrundlagen und Beträge

| Thema | Wert 2026 | Rechtsgrundlage | Quelle | Ort im Code |
|---|---|---|---|---|
| Pflegegeld PG 2–5 | 347 / 599 / 800 / 990 € | § 37 SGB XI | BMG Übersicht Leistungsbeträge 2026 (Stand 04.11.2025) | `R.pflege.geld` |
| Pflegesachleistung PG 2–5 | 796 / 1.497 / 1.859 / 2.299 € | § 36 SGB XI | BMG Übersicht 2026 | `R.pflegeSach` |
| Tages-/Nachtpflege PG 2–5 | 721 / 1.357 / 1.685 / 2.085 € | § 41 SGB XI | BMG Übersicht 2026 | `R.pflegeTages` |
| Entlastungsbetrag | 131 € | § 45b SGB XI | BMG Übersicht 2026 | `R.pflege.entlastung` |
| Gemeinsamer Jahresbetrag Verhinderungs-/Kurzzeitpflege | 3.539 € | § 42a SGB XI | BMG Übersicht 2026 | `R.entlastungsbudget` |
| Vollstationäre Pflege PG 1–5 | 131 (Zuschuss) / 805 / 1.319 / 1.855 / 2.096 € | § 43 SGB XI | BMG Übersicht 2026; BMG-Ratgeber „Vollstationäre Pflege im Heim“ (Stand 15.9.2026) | `R.pflegeHeim` |
| Leistungszuschlag Eigenanteil PG 2–5 | 15 % (bis 12 Mon.), 30 % (> 12), 50 % (> 24), 75 % (> 36) | § 43c SGB XI | BMG Übersicht 2026 | `R.pflegeHeimZuschlag` |
| Besondere Wohnform (Eingliederungshilfe) PG 2–5 | 15 % der Vergütung, höchstens 278 € | § 43a SGB XI | BMG Übersicht 2026 | `R.pflege43a` |
| Behinderten-Pauschbetrag | 384–2.840 €; 7.400 € für blinde, taubblinde, hilflose Menschen | § 33b Abs. 3 EStG | gesetze-im-internet.de/estg/__33b.html | `R.beh.pausch` |
| Pflegegrad 4/5 = Merkzeichen H (Steuer) | 7.400 €, auch ohne GdB | § 65 Abs. 2 Satz 2 EStDV | gesetze-im-internet.de/estdv_1955/__65.html; Finanzverwaltung NRW „Steuererleichterungen für Menschen mit einer Behinderung“ | `pauschbetrag` |
| Fahrtkostenpauschale | 900 € (GdB ≥ 80 oder ≥ 70 + G); 4.500 € (aG, Bl, TBl, H; PG 4/5 wie H) | § 33 Abs. 2a, Abs. 4 EStG mit § 65 EStDV | buzer.de/33_EStG.htm; Finanzverwaltung NRW | `pauschbetrag` |
| Pflege-Pauschbetrag | 600 / 1.100 / 1.800 € | § 33b Abs. 6 EStG | gesetze-im-internet.de | `R.pflegePausch` |
| Wertmarke ohne Eigenbeteiligung | blind, hilflos, Bezug SGB II / 3. und 4. Kap. SGB XII / SGB VIII / SGB XIV | § 228 Abs. 4 SGB IX | buzer.de/228_SGB_IX.htm | `ausweis0` |
| Kfz-Steuer-Befreiung | H, Bl, aG | § 3a Abs. 1 KraftStG | – | `ausweis0` |
| Krankenfahrten ambulant: Genehmigung gilt als erteilt | aG, Bl, H; PG 3 (mit dauerhafter Mobilitätseinschränkung), 4, 5 | § 60 Abs. 1 Satz 5 SGB V | buzer.de/60_SGB_V.htm | Text `t.zuzahl.fahrt` |
| Belastungsgrenze Zuzahlungen | 2 %, chronisch krank 1 % der Bruttoeinnahmen; für alle GKV-Versicherten | § 62 Abs. 1 SGB V | buzer.de/62_SGB_V.htm | `zuzahlung` |
| Hilfe zur Pflege bei PG 1 | nur Pflegehilfsmittel, Wohnumfeld, DiPA (+ Unterstützung), Entlastungsbetrag | § 63 Abs. 2 SGB XII | buzer.de/63_SGB_XII.htm | `hilfeZurPflege` |
| Sozialhilfe setzt ein | ab Kenntnis des Trägers (Tag, nicht Monat) | § 18 Abs. 1 SGB XII | buzer.de/18_SGB_XII.htm | Texte `s.hzp.tip`, `s.blh.tip` |
| Elternunterhalt | nur wenn ein Kind jeweils mehr als 100.000 € Gesamteinkommen (§ 16 SGB IV) hat; Vermutung darunter | § 94 Abs. 1a SGB XII | buzer.de/94_SGB_XII.htm | Texte `t.hzp.heim`, `s.gsa.tip`, `pfl.pi.heim.2`, Antragsmappe GSA (`src/formulare.js`: „mehr als“ statt „ab“, 24.11.2026) |
| Blindenhilfe | 951,92 € / unter 18: 476,78 € (ab 1.7.2026) | § 72 Abs. 2 SGB XII (Anpassung wie aktueller Rentenwert) | ZBFS-Infoblatt 7/2026 (809 € = 85 %), Hessen 818,65 € (= 86 %), Berlin 80 % = 761,54 €; betanet Stand 28.7.2026; Abruf 26.11.2026 | `R.blhBetrag` |
| Anrechnung Pflegegeld auf Blindenhilfe | PG 2: 50 % von PG-2-Pflegegeld; PG 3–5: 40 % von PG-3-Pflegegeld, höchstens 50 % der Blindenhilfe | § 72 Abs. 1 Satz 2 SGB XII | buzer.de/72_SGB_XII.htm | `blindenhilfe` |
| Bayerisches Blindengeld | 809 € / Sehbehinderte 242,70 €; Anrechnung PG 2: 46 % von PG-2-, PG 3–5: 33 % von PG-3-Pflegegeld, mind. 20 € | Art. 2, 4 BayBlindG | gesetze-bayern.de/Content/Document/BayBlindG-4 | `blindengeld0` |
| Landespflegegeld Bayern | 500 € im Jahr ab PG 2, Hauptwohnsitz Bayern | Art. 2 BayLPflGG | gesetze-bayern.de (Abruf 21.11.2026) | `landespflegegeld` |
| Rentenversicherung Pflegeperson | keine Beiträge bei Vollrente wegen Alters nach der Regelaltersgrenze (Teilrente: ja) | § 5 Abs. 4 Satz 1 Nr. 1 SGB VI, § 44 SGB XI | gesetze-im-internet.de | Text `t.pflege.renteAlt` |
| Grundsicherung bei Erwerbsminderung | nur bei dauerhafter voller Erwerbsminderung, ab 18 | § 41 Abs. 3, § 45 SGB XII | buzer.de/41_SGB_XII.htm | `grundsicherungAlter`, Text `t.gsa.emDauer` |
| Pflegegrad-Einschätzung Kinder bis 18 Monate | nur Module 3 und 5, statt Modul 4 nur 4.K (20 Einzelpunkte), aus Modul 1 nur KF 4.1.B (besondere Bedarfskonstellation: Pflegegrad 5 auch unter 70 Punkten); Grad eine Stufe höher | § 15 Abs. 4 und 7 SGB XI; Begutachtungs-Richtlinien des Medizinischen Dienstes Bund vom 26.08.2026 (in Kraft 01.10.2026), Kap. 6, 6.5.1/6.5.2/6.5.6, 6.6.1 | md-bund.de → Richtlinien/Publikationen → Pflegebegutachtung, rechtliche Grundlagen (Abruf 03.12.2026) | `erweiterungen/pflege.js` `rechne` |
| Besondere Bedarfskonstellation | Gebrauchsunfähigkeit beider Arme und Beine → PG 5 (einzige Konstellation; bindet auch die Gerichte) | § 15 Abs. 4 SGB XI; BRi 26.08.2026, 5.9.1 [F 4.1.B] und 5.10.1 (bis 30.09.2026: 4.9.1); BSG 22.02.2024, B 3 P 1/22 R | wie oben; bsg.bund.de (Abruf 03.12.2026) | `pflege-assistent.js` Schritt `bk` |
| Besondere Bedarfskonstellation bei Kindern bis 18 Monate | liegt auch vor, wenn bei Säuglingen keine Bewegungen der Extremitäten erkennbar sind; eigener Hinweis `bk.hinweisBaby` (dass ein Baby noch nicht stehen oder laufen kann, ist nicht gemeint) | BRi 26.08.2026, 6.5.1 [KF 4.1.B], 6.6.1 | wie oben | `pflege-assistent.js` Schritt `bk`, Test `[pflege-sonderregel]` |
| Selbsteinschätzung Bereich 5, Medikamente (5.1) | orale Medikamente, Augen-, Ohren- oder Nasentropfen bzw. -spray, Dosieraerosole, Zäpfchen, Pflaster; Nasentropfen und -spray neu seit 01.10.2026 | BRi 26.08.2026, 5.9.5 [F 4.5.1], 6.5.5 [KF 4.5.1] | wie oben | `pflege-fragen.js` `M5_TIPP['5.1']`, `pfl.m5Tipp.5.1` |
| Selbsteinschätzung Bereich 5, Diät und Vorschriften (5.16) | nur ärztlich angeordnete Diät oder Vorschrift zu vitalen Funktionen (vor allem Atmung, Herz-Kreislauf); bewertet wird die Einsicht und das Einhalten, nicht das Vorbereiten der Diät; nicht: gesunde Lebensführung | BRi 26.08.2026, 5.9.5 [F 4.5.16], 6.5.5 [KF 4.5.16]; BSG 12.12.2024, B 3 P 9/23 R (Diabetes Typ 1: 5.16 und 4.8 nebeneinander) | wie oben; bsg.bund.de (Abruf 03.12.2026) | `pflege-fragen.js` `M5_TIPP['5.16']`, `pfl.m5Tipp.5.16` |
| Renten-Netto (geprüft 26.11.2026) | KV 7,3 % + halber durchschnittlicher Zusatzbeitrag 2,9 % (= 8,75 %), PV allein getragen 3,6 %, kinderlos 4,2 %, je Kind unter 25 ab dem 2. Kind −0,25 (höchstens −1,0 → 2,6 %); bis BBG KV 5.812,50 €. Ohne Angabe zur Elterneigenschaft: Netto aus Brutto ohne Zuschlag (eher höheres Netto), Brutto aus Zahlbetrag ohne Kinder im Haushalt mit Zuschlag; Grundsicherung im Alter: „unwahrscheinlich“ erst, wenn es auch mit Zuschlag nicht reicht | § 247, § 249a SGB V; § 55 Abs. 1, 3, § 59 Abs. 1 SGB XI | BMG „Finanzierung der Pflegeversicherung“ (Stand 14.9.2026, Abruf 26.11.2026) | `nettoRente`, `bruttoAusNettoRente`, `grundsicherungAlter` (`pvOffen`) |
| Wohngeld: Rente nur als Zahlbetrag | Zahlbetrag ≈ 87,65 % Brutto → nach 10 % / 20 % Abzug ≈ 103 % / 91 % des Zahlbetrags | §§ 14, 16 WoGG | gesetze-im-internet.de | `R.wgAbzugAuszahlung.rente = [-0,04, 0,09]` |

## 2. Konstellationen mit Soll-Ergebnis

| Konstellation | Karte | Soll | Testfall |
|---|---|---|---|
| Pflegegrad 4 oder 5, ohne GdB | pausch | ja, 7.400 € + Fahrtkosten 4.500 € (`pausch.hilflos`) | C-BEH-01, F-pa-pg4, X-pausch-pg4 |
| Blind mit GdB 100 | pausch | ja, 7.400 € + 4.500 € | C-BEH-03, F-pa-bl-100 |
| Blind ohne GdB-Angabe | pausch | möglich, 7.400 € | F-pa-bl-0, X-pausch-blind0 |
| Pflegegrad 3 ohne GdB | pausch | nein | X-pausch-pg3 |
| GdB 80 mit aG | ausweis | ja, `ausweis.ag` (Kfz-Steuer frei, Wertmarke mit Eigenbeteiligung), kein `ausweis.frei` | F-aus-04, X-ausweis-ag |
| Kind unter 18, GdB 60 | ausweis | ja, `ausweis.schwerKind`, ohne Zusatzurlaub/Kündigungsschutz | X-ausweis-kind |
| allein, über Regelaltersgrenze, GdB 30/40 | ausweis | nein, `ausweis.niedrigRente` | X-ausweis-rente40 |
| Pflegegrad 1, kleine Rente | hzp | möglich, `hzp.pg1` | C-HZP-04, F-hzp-04, X-hzp-pg1 |
| Pflegegrad 3 ohne Bundesland | lpg | möglich, `lpg.ohneLand` | F-lpg-unbekannt, X-lpg-ohneLand |
| Blind ohne Bundesland | blindengeld | ja mit Spanne, Bayern nur Beispiel | F-bl-12, X-bg-ohneLand |
| Blind, PG 3, Bayern | blh | Rest 100,99 € | F-bl-11 |
| Blind, PG 2, Bayern | blh | Rest 129,04 € | X-blh-pg2 |
| Blind, PG 3, anderes Land | blh | kein Restbetrag | X-blh-pg3-nw |
| Rentnerin ohne Behinderung | zuzahl | möglich | F-zz-01, C-BEH-11 (korrigiert) |
| Junge Person ohne Behinderung | zuzahl | eher nicht, Text: Grenze gilt für alle | X-zz-jung |
| Besondere Wohnform, PG 3 | pflege, pflegeplus | möglich, 15 %, höchstens 278 € | C-PFL-10, X-pflege-heim |
| Rentnerhaushalt pflegt | pflege | Hinweis `pflege.renteAlt` | X-pflege-renteAlt |
| Voll erwerbsgemindert (Angabe), unter Altersgrenze | gsa | Hinweis `gsa.emDauer` | X-gsa-emDauer |
| Kind 10–12 Monate, Module 1/2/6 angekreuzt | NBA | 0 Punkte, kein Pflegegrad | C-NBA-07, F-nba-15 |
| Kind 10 Monate mit 4.K | NBA | Pflegegrad 3 | C-NBA-08 |
| Kind unter 18 Monate mit Gebrauchsunfähigkeit beider Arme und Beine | NBA | Pflegegrad 5 | X-nba-bk |
| Paar, ältere Person über Regelaltersgrenze, jüngere erwerbsgemindert | emrente, srente, ggeld | möglich (nicht „nein“) | C-EMR-03, F-em-08, F-sr-06 (schon in main, PR #189) |
| Kind unter 18 mit Werkstatt-Haken | gsa | nein, `gsa.kindU18` | F-gsa-23 (schon in main) |
| Rente nur als Zahlbetrag (Wohngeld) | wohngeld | untere Schätzung ≤ Schätzung mit Brutto | fest im Läufer |
| Rentnerin bezieht schon Wohngeld (Rente 1.100/968 €, Miete 480 €) | gsa, hlu | höchstens möglich, Hinweis `weg.wgBezug` vorn; nur statt Wohngeld (§ 7 Abs. 1 Satz 1 Nr. 5, 6, § 8 WoGG; § 2 Abs. 1 SGB XII; BSG B 8 SO 2/20 R; Abruf 05.12.2026) | VR-gsa-wgBezug, VR-gsa-ohneWgBezug, VR-hlu-wgBezug |
| Werkstatt, „5 Jahre eingezahlt“ bejaht | emrente | möglich mit `emrente.werkstatt`, nicht `emrente.ja`; ab 20 Werkstatt-Jahren wahrscheinlich mit `emrente.wfbm20` (§ 43 Abs. 2 Satz 1 Nr. 3, Abs. 6, § 50 Abs. 2 SGB VI, Abruf 05.12.2026) | VR-em-wfbm-em5, VR-em-wfbm-em5-10J, VR-em-wfbm-20J, VR-em-ohne-wfbm-em5 |
| Grundsicherung im Alter, Lohn 1.000 brutto / 800 netto, Miete 500 | gsa | ja, Spanne 500–540 € (§ 82 Abs. 3 SGB XII: Brutto-Lesart oben, Netto-Lesart unten) | R-GSA-AE1, R-GSA-AE2 |
| Rente 600 + Minijob 400 (brutto = netto) | gsa | ja, ein Betrag 130 € | R-GSA-AE3 |
| Rente 520 + Lohn 900/720, Miete 500 | gsa | möglich, Spanne bis 90 €, Text `bedarfRand` | R-GSA-AE4 |
| Rente nur brutto 1.300, keine Kinder, Miete 471 | gsa | möglich (Kinderlosen-Zuschlag offen); mit eingegebenem Netto: nein | R-PV-01, R-PV-02 |
| Renten-Netto 5 bzw. 7 Kinder | nettoRente | 886,50 € (PV 2,6 %) | R-PV-03, R-PV-04 |
| Brutto aus Zahlbetrag, ohne Kinder / 1 Kind | bruttoAusNettoRente | 1.000 € aus 870,50 € / 876,50 € | R-PV-05, R-PV-06 |
| Volle Erwerbsminderung unter der Altersgrenze (nicht Werkstatt) | gsa, hlu | Grundsicherung „wahrscheinlich“ mit Hinweis + Verweis; Hilfe zum Lebensunterhalt „möglich“ (nur bei befristeter Erwerbsminderung, § 19 Abs. 2, § 27, § 41 Abs. 3, 3a SGB XII), ohne doppelten Betrag; bei den Eltern Hinweis § 39 SGB XII (seit 25.11.2026) | HLU-P01 bis HLU-P05 |

### Zusatzfragen von SoLo Pflege & Rente (05.12.2026, Testfälle GR-*)

Die Angaben `pflegeOrt`, `emDauer` und `paarAlter` kommen zurzeit nur aus dem Fragepfad von SoLo Pflege & Rente. Ohne sie rechnet alles wie vorher. Quellen: gesetze-im-internet.de, Abruf 05.12.2026.

| Konstellation | Karte | Soll | Testfall |
|---|---|---|---|
| Dauerhaft im Pflegeheim, Pflegegrad 2 bis 5 | pflege, pflegeplus, hzp | Pflegegeld und Verhinderungspflege „nein“ (Voraussetzung nicht erfüllt) mit dem Betrag an das Heim 805 / 1.319 / 1.855 / 2.096 € (§ 37 Abs. 1, § 43 Abs. 2, § 45b Abs. 1, § 39 SGB XI); Hilfe zur Pflege „möglich“ mit Heimbetrag und Zuschlag 15 / 30 / 50 / 75 % (§ 43c SGB XI, § 65 SGB XII) | GR-heim-pg2 bis GR-heim-pg5, GR-heim-zuschlag, GR-heim-zuschlag-75 |
| Dauerhaft im Pflegeheim, Pflegegrad 1 | pflege | „nein“, Zuschuss 131 € (§ 43 Abs. 3 SGB XI) | GR-heim-pg1 |
| Dauerhaft im Pflegeheim | gsa, wohngeld | höchstens „möglich“, ohne Betrag (§ 27b Abs. 1 SGB XII; § 3 Abs. 1 Satz 2 Nr. 3, § 9 Abs. 3 Nr. 3 WoGG) | GR-heim-lebensunterhalt |
| Pflege zu Hause (Gegenprobe) | pflege, pflegeplus, gsa | wie ohne die Frage | GR-zuhause-pg3 |
| Volle Erwerbsminderung auf Dauer | gsa, hlu | Grundsicherung „wahrscheinlich“ ohne Hinweis „nur bei Dauer“; Hilfe zum Lebensunterhalt „nein“ (§ 41 Abs. 3 SGB XII) | GR-em-dauer |
| Volle Erwerbsminderung auf Zeit | gsa, hlu | Grundsicherung „nein“ (`gsa.emBefristet`); Hilfe zum Lebensunterhalt „möglich“ mit Betrag (§ 41 Abs. 3 SGB XII, § 8 Abs. 1 SGB II) | GR-em-zeit |
| Volle Erwerbsminderung, Dauer unbekannt | gsa | höchstens „möglich“ mit `gsa.emDauer` | GR-em-weiss, GR-em-ohne-frage (Gegenprobe ohne Frage) |
| Paar, beide über der Altersgrenze | gsa, ggeld, emrente | Grundsicherung „wahrscheinlich“ mit Betrag; Grundsicherungsgeld und Erwerbsminderungsrente „nein“ (§ 41 Abs. 2 SGB XII, § 7 Abs. 1 Satz 1 Nr. 1, § 7a SGB II) | GR-paar-beide-alt |
| Paar, eine Person unter der Altersgrenze | gsa, ggeld | Grundsicherung höchstens „möglich“ ohne Betrag (`ggeld.gemischt`), Grundsicherungsgeld „möglich“ | GR-paar-juenger |
| Paar, Alter der zweiten Person unbekannt | gsa | höchstens „möglich“ mit `gsa.paarWeiss` | GR-paar-weiss, GR-paar-ohne-frage (Gegenprobe ohne Frage) |
| Erwachsenes Kind mit Behinderung, heute über 25, Behinderung vor dem 25. Geburtstag | kgBeh | „möglich“ (§ 32 Abs. 4 Satz 1 Nr. 3 EStG); SoLo Pflege & Rente zeigt die Karte auch ohne „Kinder unter 25“ | GR-kgbeh-ueber25 |
| Unter der Altersgrenze, teilweise erwerbsgemindert, kleine Rente | ggeld | „wahrscheinlich“ oder „möglich“; SoLo Pflege & Rente zeigt statt der Karte den Hinweis auf das Jobcenter ohne Betrag | GR-teil-em-jobcenter |

## 3. Offen / zu klären (nicht als harte Erwartung im Test)

- Erwerbsminderungsrente „wahrscheinlich“ bei eigener Angabe „unter 3 Stunden“ (Z3 Claude).
- `nettoRente` ohne Kinderlosen-Zuschlag als Standard (Z4 Claude): bleibt (vorsichtig: eher höheres Netto); seit 26.11.2026 bei der Grundsicherung im Alter kein „unwahrscheinlich“ allein wegen des offenen Zuschlags. Genauer wäre eine Frage „Hast du Kinder (auch erwachsene)?“ – Entscheidung David.
- Digitale Pflegeanwendungen, § 92c-Zuschuss, Zuschüsse § 44a Abs. 1 in der Übersicht (Z5 Claude).
- Krankengeld als Zahlbetrag beim Wohngeld (`wgAbzugAuszahlung.kg`), gleiche Herleitung wie Rente, nicht geändert.
- Landesblindengeld SH, BW, MV, NI, RP: am 26.11.2026 geprüft, siehe Abschnitt 4 (erledigt). BB, HB, HH, SL, ST, TH am 26.11.2026 nach Fachseiten gesetzt (Vorgabe David); NW bleibt Spanne (altersabhängig) und der Gesetzestext SH in juris (nicht abrufbar).
- Regelbedarfe und Pflegebeträge 2027 erst nach Verkündung (Z8 Claude, K9 Fable).

## 4. Landesblindengeld aller Länder (Prüfung 26.11.2026, Rechtsstand 2026)

Erwachsene, häusliche Versorgung, ohne Pflegegrad. „In der App“: fester Betrag in `R.landBlind.land` (Karte `blindengeld`, Text `blindengeld.landBetrag`, Abzug in `blh.differenz`), sonst Spanne `R.landBlind.von`–`bis` (350–952 €, seit 26.11.2026 nur noch NW, wenn das Alter unbekannt ist). Abruf aller Quellen 26.11.2026. Werte, die erst 2027 gelten: keine gefunden.

| Land | Betrag Erwachsene (Kinder) | Rechtsgrundlage | Quelle / Fundstelle | In der App | Testfall |
|---|---|---|---|---|---|
| BW | 410 € (unter 18: 205 €); Heim 50 %; Anrechnung PG 2: 46 % PG-2-, PG 3–5: 33 % PG-3-Pflegegeld (Minderjährige halb) | §§ 2, 3 BliHG BW | lexaris.de (Gesetzestext BliHG); service-bw/Heidelberg, Stand 19.10.2026 („ab 01.07.2026 410,00 EUR“) | fest 410 € | B-blind-BW |
| BY | 809 € (alle Alter); Sehbehinderte 242,70 €; Anrechnung PG 2: 159,62 €, PG 3–5: 197,67 €, mind. 20 €; Heim höchstens 50 % Kürzung | Art. 2, 4 BayBlindG | ZBFS-Infoblatt Blindengeld Stand 1.7.2026 (zbfs.bayern.de/…/blindengeld_infoblatt_2026-07_comp.pdf) | fest 809 € mit Pflegegrad-Rechnung | B-blind-BY, F-bl-01 bis F-bl-07 |
| BE | 761,54 € (alle Alter) = 80 % der Blindenhilfe; blind und gehörlos 1.189 € | § 2 LPflGG Berlin | berlin.de/sen/soziales/soziale-sicherung/landespflegegeldgesetz/ (Stand 17.11.2025: „80 v.H. der Blindenhilfe“) × 951,92 € | fest 761,54 € (neu) | B-blind-BE, B-blh-BE |
| BB | 443,03 € (unter 18: 221,51 €; taubblind 886,05 €) = 425 € + Rentenanpassung 1.7.2026 | § 3 Abs. 1 LTeilhGG | bravors.brandenburg.de/gesetze/lteilhgg (amtlich, Abruf 12.12.2026: § 3 Abs. 1 425 € / 212,50 €, Anpassung zum 1.7. wie der aktuelle Rentenwert, erstmals 1.7.2026); DBSV-Länderseite (dbsv.org/blindengeld-in-…, Stand 1.7.2026); betanet (Stand 28.7.2026) | fest 443,03 € (neu, Vorgabe David 26.11.2026) | B-blind-BB |
| HB | 559,73 € (unter 18: 279,87 €; mit PG 2: 212,73 €) | Bremisches LPflGG | Amtlich: FIM-Leistung Bremen (fimportal.de …/S100003/S1000030000242380, freigegeben 29.06.2024, Abruf 12.12.2026): 517,61 € / 258,81 € (Stand 2024, mit Rentenanpassungen 2025/2026 = 559,73 €); DBSV-Länderseite (Stand 1.7.2026); betanet (Stand 28.7.2026) | fest 559,73 € (neu) | B-blind-HB |
| HH | 724,99 € (alle Alter; PG 2: 564,22 €, PG 3–5: 523,67 €; Heim mind. 362,50 €) | HmbBlinGG | DBSV-Länderseite (dbsv.org/blindengeld-in-…, Stand 1.7.2026); betanet (Stand 28.7.2026) (hamburg.de „Blindengeld beantragen“, Stand 11.12.2026, ohne Betrag). **Kein amtlicher Beleg des Betrags** (Suche 12.12.2026) | fest 724,99 € (neu) | B-blind-HH |
| HE | 818,65 € = 86 % der Blindenhilfe (Kinder 476,78 €); Sehbehinderte 245,60 €; taubblind 1.637,30 € | BliGG Hessen | betanet Stand 28.7.2026; Rechnung 0,86 × 951,92 € | fest 818,65 € | B-blind-HE |
| MV | 430 € (unter 18: 273,05 €); Sehbehinderte 107,50 € / 68,26 € | § 1 LBlGG M-V | FIM-Leistung MV (fimportal.de …/L100027/9576990); LT-Drs. 7/3853 (seit 2009 430 €); Haushaltsbegleitgesetz 2026/2027 (LT-Drs. 8/5199) ändert das LBlGG nicht | fest 430 € | B-blind-MV |
| NI | 450 € (alle Alter); Heim 225 €; Anrechnung PG 2: 135 €, PG 3–5: 165 € | §§ 2, 3 BlindGeldG Nds., geänd. durch Art. 10 G v. 13.12.2024 (Nds. GVBl. 2024 Nr. 118) | schure.de/2114102/blindgeldg.htm | fest 450 € | B-blind-NI, B-blh-NI |
| NW | unter 60: Höhe der Blindenhilfe (951,92 €); ab 60: 473 €; Sehbehinderte und Gehörlose 77 € | §§ 2, 4, 5 GHBG NRW | recht.nrw.de/system/files/BH/4675-20951.htm | Spanne; Obergrenze 952 € (korrigiert, vorher 950 €) | B-blind-NW, B-blind-spanne |
| RP | 410 € (unter 18: 205 €); Anrechnung PG 2: 159,62 €, PG 3–5: 197,67 €; Heim: ruht nach 4 Wochen | §§ 2–5 LBlindenGG RP | lexaris.de (Gesetzestext); Flyer Kreis Mainz-Bingen Stand 1.7.2026 | fest 410 € | B-blind-RP |
| SL | 460 € seit 1/2026 (unter 18: 327 €; taubblind 685 € / 486 €; Heim 230 €) | Saarländisches Landesteilhabegeld-/Blindengeldgesetz, zuletzt geänd. G v. 4.12.2024 (Amtsbl. I 2025 S. 108) | DBSV-Länderseite (dbsv.org/blindengeld-in-…, Stand 1.7.2026); betanet (Stand 28.7.2026); down-syndrom.org 29.1.2026. **Kein amtlicher Beleg des Betrags** (Suche 12.12.2026) | fest 460 € (neu) | B-blind-SL |
| SN | 380 € ab 14 Jahren (unter 14: 285 €); Sehbehinderte 100 €; Gehörlose 150 €; Anrechnung PG 2: 40 %, PG 3–5: 30 % der SGB-XI-Leistung, höchstens 50 % | §§ 2, 4, 5 LBlindG Sachsen (Fassung ab 1.1.2023) | revosax.sachsen.de/vorschrift/1537 | fest 380 € (neu) | B-blind-SN, B-blh-SN |
| ST | 479,96 € (unter 18: 333,32 €; PG 2: 320,34 €, PG 3–5: 282,29 €; Heim 239,98 €; Sehbehinderte/Gehörlose 69,32 €) | LBliGG Sachsen-Anhalt | Amtlich: FIM-Leistung Sachsen-Anhalt „Blindengeld beantragen“ (fimportal.de …/L100008/7292076, freigegeben 30.05.2025, Abruf 12.12.2026): bis 460,44 € / 319,76 € ab 1.7.2025; angepasst 1.7.2026 laut DBSV-Länderseite (Stand 1.7.2026) und betanet (Stand 28.7.2026) | fest 479,96 € (neu) | B-blind-ST |
| SH | 350 € ab 1.4.2026 (unter 18: 250 €; taubblind 450 €); Heim mind. 175 €; mit PG 2: 211,20 €, PG 3–5: 110,40 € Zahlbetrag | LBlGG SH (Bek. v. 12.5.1997) | **Kein amtlicher Beleg der 350 €** (Suche 12.12.2026): Landesseite schleswig-holstein.de 300 € (Stand 01.03.2024, veraltet); Landtag SH Drs. 20/2782 (11.12.2024, +25 € beschlossen); Plenarprotokoll 20/121 (18.06.2026: „zum 1. April dieses Jahres … erneut erhöht“, ohne Betrag). DBSV „Blindengeld in Schleswig-Holstein“ (Stand 1.7.2026); down-syndrom.org 29.1.2026 (+25 € ab 1.4.2026, Einmalzahlung 75 € für Jan.–März); SSW-PM 20.11.2025 (325 € seit 4/2025). Die Landesseite schleswig-holstein.de (300 €, „Letzte Aktualisierung 01.03.2024“) ist veraltet. Gesetzestext in gesetze-rechtsprechung.sh.juris.de technisch nicht abrufbar | fest 350 € (bestätigt) | B-blind-SH, B-blh-SH |
| TH | 472 € seit 1.7.2023 (alle Alter; taubblind 644 €; PG 2: 215,23 €, PG 3–5: 150,45 €; Heim 107,62 €). Die Fassung mit 400 € (lexaris, Stand 2023) ist durch das 8. Änderungsgesetz überholt | § 2 ThürSinnbGG | FIM-Leistungsbeschreibung Thüringen (amtlich: „Seit dem 1. Juli 2023 … 472 Euro“, fimportal.de …/L100038/354554); DBSV-Länderseite (dbsv.org/blindengeld-in-…, Stand 1.7.2026); betanet (Stand 28.7.2026); Ärzteblatt 16.3.2023 (Gesetzentwurf 472 €) | fest 472 € (neu) | B-blind-TH |

Blindenhilfe (§ 72 SGB XII): 951,92 € / unter 18: 476,78 € ab 1.7.2026; Landesblindengeld wird voll angerechnet (§ 72 Abs. 1 Satz 1), Pflegegeld nach Abs. 1 Satz 2 (s. o.). Die App rechnet den Rest nur ohne Pflegegrad außerhalb Bayerns (andere Anrechnungsregeln je Land) und nicht für Kinder.

Bayern mit Pflegegrad (bestätigt): Blindengeld PG 2: 809 − 159,62 = 649,38 €; PG 3–5: 809 − 197,67 = 611,33 €; Blindenhilfe-Rest PG 3: (951,92 − 239,60) − 611,33 = 100,99 €.

### Kinder und NRW nach Alter (Fable-Nachprüfung Nr. 7, umgesetzt 27.11.2026)

- Blindes Kind unter 18 (`bhPerson = 'minder'`): Kinderbetrag `R.landBlind.kind`, Text `blindengeld.landKind`. BW 205 €, BE 761,54 €, BB 221,51 €, HB 279,87 €, HH 724,99 €, HE 476,78 €, MV 273,05 €, NI 450 €, NW 476,78 €, RP 205 €, SL 327 €, ST 333,32 €, SH 250 €, TH 472 €. Quellen: Landesgesetze wie oben, DBSV-Länderseiten (Stand 1.7.2026), betanet (Stand 28.7.2026). Bayern unverändert 809 € (alle Alter). Testfälle B-blind-kind-*.
- Sachsen: unter 14 Jahren 285 € (75 %), ab 14 Jahren 380 € (§ 2 Abs. 1, 2 LBlindG). Das Alter des Kindes kennt die App nicht, daher beide Beträge (Text `blindengeld.landKindAlter`). Testfälle B-blind-kind-SN, B-blind-kind-SN-ab14.
- NRW: allein lebende erwachsene Person mit Geburtsjahr: unter 60 Höhe der Blindenhilfe 951,92 €, ab 60 473 € (§ 2 Abs. 1 GHBG); Blindenhilfe-Rest ab 60: 951,92 − 473 = 478,92 €, unter 60 kein Rest. Paar oder ohne Geburtsjahr (Alter der blinden Person unbekannt): Spanne. Testfälle B-blind-NW-ab60, B-blind-NW-u60, B-blind-NW-paar, B-blh-NW-ab60, C-BLI-06 (angepasst).
