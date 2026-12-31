# Werte 2027 – Stand 28.12.2026 (angelegt 3.12.2026; Gesetzesstand 19.12.2026, BGBl. 2026 I bis Nr. 389)

> **Nachtrag 19.12.2026:** SV-Rechengrößen verkündet und an, Wohngeldreform eingepflegt (beschlossen, nicht verkündet). Maßgeblich ist die Tabelle
> „Stand 19.12.2026“ in `docs/GESETZES-WAECHTER.md`.

Regel: Ein Wert 2027 wird nur eingebaut, wenn er amtlich feststeht (verkündet im BGBl. oder amtlich bekanntgemacht).
Sonst bleibt er mit Schalter `verkuendet: false` vorbereitet oder steht nur hier. Werte 2027 erscheinen erst ab 1.1.2027
(`heute >= 2027`). BGBl.-Stand dieser Liste: **BGBl. 2026 I bis Nr. 364 vom 30.11.2026** (Aktualitätendienst
gesetze-im-internet.de, abgerufen 3.12.2026; recht.bund.de war aus der Arbeitsumgebung nicht erreichbar).

Abkürzungen: BT = Bundestag, BR = Bundesrat, HBG 2027 = Haushaltsbegleitgesetz 2027 (BT-Drs. 21/7860, beschlossen in der
Fassung BT-Drs. 21/9408), ESt-Reform = Einkommensteuerreformgesetz 2027 (BT-Drs. 21/8235), PNOG = Pflegeneuordnungsgesetz (BT-Drs. 21/8869).

## 1. Werte-Gruppen

| Gruppe | 2026 (im Code) | 2027 | Quelle mit Abrufdatum | Stand im Code | offen bis |
|---|---|---|---|---|---|
| Mindestlohn / Minijob-Grenze (`minijob`, `minijob2027`) | 13,90 € / 603 € | **14,60 € / 633 €** (14,60 × 130 / 3 = 632,67, aufgerundet) | Fünfte Mindestlohnanpassungsverordnung vom 5.11.2025, BGBl. 2025 I Nr. 268, § 1 Nr. 2; § 8 Abs. 1a SGB IV (gesetze-im-internet.de/milov5, abgerufen 3.12.2026) | eingebaut, schaltet 1.1.2027 (`lohnParam`, `h.minijob`); **neu:** auch Bescheid-Check Kinderzuschlag (`erweiterungen/bescheid-kiz.js`, bisher fest 603 €) – dort nach dem Bemessungszeitraum (§ 6a Abs. 8 Satz 1 BKGG), nicht nach dem Prüftag: Bescheid bis Januar 2027 603 €, Februar bis Dezember 2027 Spanne 603–633 €, ab 2028 633 € | – (verkündet) |
| Übergangsbereich Midijob | bis 2.000 € | unverändert | § 20 Abs. 2 SGB IV | eingebaut | – |
| SV-Rechengrößen: BBG RV/KV, Bezugsgröße, Familienversicherung, Krankengeld-/ALG-/Kinderkrankengeld-Höchstwerte (`svrg2027`) | RV 8.450 €, KV 5.812,50 €, Bezugsgröße 3.955 € (→ 565 €), KKG höchstens 135,63 € | RV **8.850 €**, KV **6.375 €**, Bezugsgröße **4.130 €** (→ 590 €), KKG höchstens 148,75 € (6.375 / 30 × 0,7) | **Verkündet:** Sozialversicherungsrechengrößen-Verordnung 2027 vom 18.12.2026, BGBl. 2026 I Nr. 387 (https://www.recht.bund.de/bgbl/1/2026/387/VO.html, abgerufen 19.12.2026): § 1 Bezugsgröße, § 3 KV, § 5 RV; BR-Zustimmung 20.11.2026 (BR-Drs. 576/26) | eingebaut, schaltet 1.1.2027 (`svrg2027`, `verkuendet: true`) | – (verkündet) |
| GKV-Zusatzbeitrag (Durchschnitt) | 2,9 % | **2,9 %** (gleich) | BMG-Pressemitteilung „BMG legt durchschnittlichen Zusatzbeitragssatz auf 2,9 Prozent fest“ (30.10.2026), abgerufen 3.12.2026 | eingebaut (`kvz2027`) | – |
| Pflegeversicherung Beitragssatz / Kinderlosen-Zuschlag | 3,6 % / +0,6 | unverändert nach geltendem Recht; PNOG-Entwurf sieht höheren Kinderlosen-Zuschlag vor | § 55 Abs. 1 und 3 SGB XI (im Gesetz 3,4 %; 3,6 % durch Pflege-Beitragssatz-Anpassungsverordnung 2025 vom 20.12.2024, BGBl. 2024 I Nr. 446; gesetze-im-internet.de, abgerufen 3.12.2026); PNOG nicht beschlossen (s. Abschnitt 2) | 2026-Werte | BT 11.12. / BR 18.12.2026 |
| Kindergeld (`kindergeld`, `estr2027.kindergeld`) | 259 € | 259 € nach geltendem Recht; ESt-Reform-Entwurf: **267 €** | § 66 Abs. 1 EStG (geltend); BT-Drs. 21/8235 Art. 1 Nr. 9, Art. 4; BT-Textarchiv kw41 (Ausdruck 2.12.2026): 1. Lesung 8.10.2026, 2./3. Lesung nicht terminiert; abgerufen 3.12.2026 | **neu vorbereitet:** `estr2027 { verkuendet: false }`, `kindergeldFuer(heute)` überall im Check, P-Konto, Haushaltsbuch, Bescheid-Check Grundsicherungsgeld | BT-Beschluss + BR + Verkündung; Schalter nur zusammen mit UVG (Wächter-Test) |
| Antragsloses Kindergeld bei Geburt | – | neu ab 1.1.2027 | Gesetz vom 15.10.2026, BGBl. 2026 I Nr. 307 (Aktualitätendienst, abgerufen 3.12.2026) | eingebaut (`kg.antraglos` ab 2027) | – |
| Grundfreibetrag / Kinderfreibetrag / Tarif (`beh.grundfreibetrag`, `lohn.pap2026`) | 12.348 € / 9.756 € | 12.348 € nach geltendem Recht (§ 32a Abs. 1 „ab dem VZ 2026“); Entwurf: **12.564 € / 10.056 €**, neuer Tarif, AN-Pauschbetrag 1.430 € | § 32a EStG (gesetze-im-internet.de, abgerufen 3.12.2026); BT-Drs. 21/8235 Art. 1 Nr. 2–4 | **neu vorbereitet:** `estr2027.gfb` für Hinweistexte (`gfbFuer`); Lohnsteuer bleibt PAP 2026 | ESt-Reform verkündet **und** endgültiger PAP 2027 (BMF; Stand 3.12.2026 nur Entwurf 8.10.2026) |
| Arbeitnehmer-Pauschbetrag, § 35a Handwerker | 1.230 €; 20 %, max. 1.200 € | Entwurf: 1.430 €; 15 %, max. 900 € | BT-Drs. 21/8235 Art. 1 Nr. 2 und 5 | nur Daten in `estr2027` (anPausch, handwerkQuote, handwerkMax), nicht verdrahtet | mit ESt-Reform: `wgWerbung.lohn`, `uvg.wk`, `bafoeg.wkJahr`, `steuer.*` umstellen; `eg.pausch` erst Geburten ab 2028 |
| Unterhaltsvorschuss (`uvg`, `uvgSatz(heute)`) | 227 / 299 / 394 € | **238 / 312 / 410 €** (Mindestunterhalt 497 / 571 / 669 € − Kindergeld 259 €, § 2 UVG) | **Verkündet:** Mindestunterhalt 2027, BGBl. 2026 I Nr. 376 vom 14.12.2026 (abgerufen 19.12.2026, `docs/GESETZES-WAECHTER.md`) | eingebaut 19.12.2026 (`mindestunterhalt2027`), schaltet 1.1.2027 | Kindergeld 2027 (`estr2027`) |
| Kinderzuschlag Höchstbetrag (`kiz.max`, `kizMax(heute)`) | 297 € | **304 €** ab 1.1.2027, auch im laufenden Bewilligungszeitraum (§ 6a Abs. 7 BKGG) | § 6a Abs. 2 BKGG; 16. Existenzminimumbericht vom 7.12.2026, BT-Drs. 21/9545, Übersicht 4: Kinder 2027 6.852 €, davon Bildung und Teilhabe 396 € → (6.852 − 396) / 12 − 259 + 25 = 304 €; bestätigt: Familienportal des Bundes „bis zu 304 Euro“ und Vordrucke KG 1, KiZ 1-K „Stand Januar 2027“ (alles abgerufen 28.12.2026) | eingebaut 28.12.2026 (`kiz.ab2027`) | Kindergeld 2027 (`estr2027`): rechnet mit; bei 267 € mindestens 297 €. Rückwirkung dann am Gesetz prüfen |
| Kinderzuschlag Mindesteinkommen, Vermögen | 600 / 900 € | unverändert | § 6a Abs. 1 BKGG | eingebaut | – |
| Regelbedarfe Grundsicherungsgeld / SGB XII (`regelbedarf`) | 563 / 506 / 451 / 471 / 390 / 357 € | **unverändert** | Keine Regelbedarfsstufen-Fortschreibungsverordnung 2027 im BGBl. (bis Nr. 364); HBG 2027 Art. 10 (§ 134 SGB XII n. F.): Beträge vom 31.12.2026 gelten weiter bis 30.6.2028 (BT 27.11.2026, BT-Drs. 21/9408, abgerufen 3.12.2026) | 2026-Werte, kein Schalter nötig | BR 18.12.2026 / Verkündung HBG 2027 (ändert keine Beträge) |
| Mehrbedarfe (Prozent vom Regelbedarf) | 36 / 12 / 17 / 35 % usw. | unverändert | §§ 21 SGB II, 30 SGB XII | eingebaut | – |
| Sofortzuschlag § 72 SGB II | 25 € | unverändert | § 72 SGB II; HBG 2027 streicht nur den AsylbLG-Sofortzuschlag (letztmals Dezember 2026, § 16 AsylbLG n. F.; App rechnet ihn nicht) | eingebaut | – |
| BuT Schulbedarf (`but.schulbedarf`) / Teilhabe | 195 € (130 + 65) / 15 € | **unverändert**; nächste Fortschreibung 1.7.2028 | HBG 2027 Art. 10 (§ 34 Abs. 3a, § 134 Abs. 2 SGB XII n. F.), BT-Drs. 21/9408 | eingebaut | BR 18.12.2026 |
| Grundsicherung im Alter, Hilfe zur Pflege (§ 85), Grundrenten-Freibetrag | aus Regelbedarfsstufe 1 | unverändert (folgt Regelbedarf) | wie Regelbedarfe | eingebaut | – |
| Wohngeld (`HOECHST`, `KLIMA`, `HEIZ`, `WGF`, `wogg2027`) | Werte ab 1.1.2025 | Höchstbeträge, Klima- und Heizkostenkomponente, Formel **unverändert** (§ 43 Abs. 11 neu: keine Fortschreibung 2027); neu ab 1.1.2027: kein Wohngeld unter 15 €, höchstens die berücksichtigte Miete, Vermögen höchstens 120.000 €, Freibetrag nur bei GdB 100 oder ab Pflegegrad 3, neue Mietenstufen | Wohngeldreform, BR-Drs. 738/26, Bundesrat 18.12.2026, **beschlossen, nicht verkündet** (Stand 19.12.2026, `docs/GESETZES-WAECHTER.md`) | eingebaut, `beschlossen: true`, wirkt ab 1.1.2027 | Verkündung; Abgleich mit dem BGBl. am 4.1.2027 |
| Elterngeld (`eg`) | 300–1.800 €, 67/65 %, Grenze 175.000 € | unverändert | BEEG (keine Änderung zum 1.1.2027 verkündet); Elterngeldreform nur Kabinettsentwurf, Start laut Planung 1.11.2027 (gegen-hartz.de 28.11.2026 **[nur Fachseite]**) | eingebaut | – |
| BAföG (`bafoeg`) | Grund 475 €, Wohnen 380/59 €, Hinzuverdienst 389 € | Bedarfssätze unverändert am 1.1.2027 (Reform-Entwurf BT-Drs. 21/8405: Wohnpauschale 440 € erst ab 1.4.2027, Grundbedarf 503 € ab WS 2027/28); Hinzuverdienst § 23 Abs. 1 Nr. 1: neue Bekanntmachung zum 1.1.2027 steht aus | BMFTR-Kurzmeldung 12.8.2026 (Kabinett); studierenplus.de Stand 19.10.2026 **[nur Fachseite]**; § 23 Abs. 6 BAföG (gesetze-im-internet.de, abgerufen 3.12.2026) | 2026-Werte | Bekanntmachung § 23 Abs. 6 (BGBl.) – Formelwert nur zur Kontrolle: (633 − 102,50) × (1 − 0,223) = 412,20 → 413 €, **nicht eingebaut**; Reform: BT/BR offen |
| Pflegeleistungen SGB XI (`pflege`, `pflegeSach`, `pflegeTages`, `entlastungsbudget`, `pflegeHeim`, `pflegeHm`) | Beträge ab 1.1.2025 | unverändert nach geltendem Recht (nächste Dynamisierung 1.1.2028, § 30 Abs. 1 SGB XI); PNOG-Entwurf ändert Struktur ab 1.1.2027 | § 30 SGB XI (gesetze-im-internet.de, abgerufen 3.12.2026); PNOG s. Abschnitt 2 | 2026-Werte | BT 11.12. / BR 18.12.2026 |
| Kinderkrankengeld Tage (`kkg`) | 15 / 30, höchstens 35 / 70 | **10 / 20, höchstens 25 / 50** | § 45 Abs. 2 und 2a SGB V (Abs. 2a nur „Kalenderjahr 2026“), gesetze-im-internet.de, abgerufen 3.12.2026 | eingebaut (`kkg[2027]`) | – |
| Krankengeld-Regeln 2027 (Teilrente, Ende) | – | neu ab 1.1.2027 | GKV-Beitragssatzstabilisierungsgesetz vom 24.7.2026, BGBl. 2026 I Nr. 228 | eingebaut (`krank.rente27`, `krank.ende27`) | – |
| Pfändungsfreigrenzen (`pfaendung`) | 1.587,40 / 597,42 / 332,83 / 4.866,30 € | gelten bis 30.6.2027 | Pfändungsfreigrenzenbekanntmachung 2026, BGBl. 2026 I Nr. 80 | eingebaut (`gueltigBis`) | Bekanntmachung zum 1.7.2027 |
| Mutterschaftsgeld (`mutter`) | 13 €/Tag, BAS 210 € | unverändert | § 19 MuSchG, § 24i SGB V | eingebaut | – |
| Rente / Grundrente | Rentenwert ab 1.7.2026 (BGBl. 2026 I Nr. 178; App nutzt ihn nicht) | nächste Anpassung 1.7.2027 | – | – | – |
| Behinderten- und Pflege-Pauschbeträge (`beh.pausch`, `pflegePausch`) | § 33b EStG | unverändert (ESt-Reform-Entwurf ändert § 33b nicht) | BT-Drs. 21/8235 (kein § 33b) | eingebaut | – |
| Landesleistungen (Landesblindengeld, Blindenhilfe, BY Landespflegegeld, WBS-Grenzen) | Stand 7/2026 bzw. 2026 | Anpassungen meist zum 1.7.; WBS-Grenzen der Länder zum 1.1.2027 **nicht geprüft** | – | 2026-Werte | Vollprüfung 20.12.2026: Landesseiten WBS (BW, HE, RP, SN mit Jahreswerten) |

## 2. Strukturänderungen 2027 (nichts davon verkündet, nichts angezeigt)

| Vorhaben | Inhalt (Auszug) | Stand 3.12.2026 (Quelle, abgerufen 3.12.2026) | Folge für SoLo bei Verkündung |
|---|---|---|---|
| Einkommensteuerreformgesetz 2027 (BT-Drs. 21/8235) | Kindergeld 267 €, Grundfreibetrag 12.564 €, Kinderfreibetrag 10.056 €, neuer Tarif, AN-Pauschbetrag 1.430 €, Minijob-Pauschsteuer 5 % (§ 40a Abs. 2) | 1. Lesung 8.10.2026, Anhörung offen, 2./3. Lesung nicht terminiert (bundestag.de kw41; bundestakt.de **[nur Fachseite]**) | Schalter `estr2027`, dazu UVG, KiZ-Höchstbetrag, PAP 2027, abhängige Pauschbeträge |
| Haushaltsbegleitgesetz 2027 | Regelbedarfe bis 30.6.2028 eingefroren, Fortschreibung künftig 1.7.; AsylbLG-Sofortzuschlag endet; KiZ-Sofortzuschlag bleibt | BT 27.11.2026 (BT-Drs. 21/9408), BR 18.12.2026, nicht verkündet | keine Beträge ändern sich |
| Wohngeld-Reform (BT-Drs. 21/8284) | Aussetzung der Fortschreibung 2027, neue Mietenstufen (Art. 2); Heizkosten-Halbierung laut Koalition entfallen **[nur Fachseite]** | BT-Abstimmung geplant 11.12.2026 (bundestag.de kw41, Stand 3.12.2026) | Mietenstufen-Daten der Gemeinden und ggf. Formel prüfen |
| Pflegeneuordnungsgesetz (BT-Drs. 21/8869) | neue Budgets (Sachleistungs-, Entlastungs-, Sozialraumbudget), Entlastungsbetrag PG 1 und Pflegehilfsmittel 42 € entfallen, höherer Kinderlosen-Zuschlag | Anhörung 25.11.2026, BT geplant 11.12., BR 18.12.2026 (Einspruchsgesetz; dco-care.de Stand 2.12.2026 **[nur Fachseite]**) | große Umstellung Pflege-Karten, Pflege-Startkachel, SoLo Pflege & Rente; nur nach Verkündung mit Stichtag |
| BAföG-Reform (30. BAföGÄndG, BT-Drs. 21/8405) | Wohnpauschale 440 € ab 1.4.2027, Grundbedarf 503 € ab WS 2027/28 | 1. Lesung 15.10.2026, weiter offen | Werte mit Stichtag 1.4./1.8.2027 |
| Frühstart-Rente | 10 € im Monat für Kinder 6–18 ins Altersvorsorgedepot, ohne Antrag | BR-Zustimmung 20.11.2026, nicht verkündet (datev.de **[nur Fachseite]**; Nichtverkündung amtlich: Aktualitätendienst bis Nr. 364) | keine Karte nötig (ohne Antrag); höchstens Hinweis |
| Elterngeldreform, UVG-Reform | 4+6+4-Modell ab 1.11.2027; UVG-Einkommensgrenze ab 2029 | nur Kabinettsentwürfe (gegen-hartz.de 28.11.2026 **[nur Fachseite]**) | – |
| Mindestunterhaltsverordnung 2027 | Mindestunterhalt 2027 | **erlassen: BGBl. 2026 I Nr. 376 vom 14.12.2026** (497 / 571 / 669 €), eingebaut 19.12.2026 | UVG-Beträge, Unterhalts-Lücke (`src/rules.js` um Zeile 830) |
| Rechtskreiswechsel Ukraine (Leistungsrechtsanpassungsgesetz; Kabinett 19.11.2025, BR-Drs. 763/25) | Geflüchtete aus der Ukraine mit Einreise nach dem 1.4.2025 sollen statt Grundsicherungsgeld/Sozialhilfe Leistungen nach dem AsylbLG bekommen | Geltender § 1 AsylbLG (gesetze-im-internet.de/asylblg/__1.html, Abruf 3.12.2026) ohne Stichtag nach Einreise; Verkündung nicht feststellbar (bundesregierung.de, Stand 19.11.2025: nur Kabinettsentwurf) | Satz in `t.asyl.analog` am 3.12.2026 gestrichen (Funde Verbände). Bei Verkündung: eigene Auswahl oder Hinweis für § 24 AufenthG mit Einreisedatum, Karten Grundsicherungsgeld/Asylbewerberleistungen anpassen, Texte in allen Sprachen |

### PNOG: Folgen für SoLo bei Verkündung (Merkliste, Verbands-Funde 3.12.2026; nichts geändert)

| Stelle im Code | Was dann zu prüfen ist |
|---|---|
| Einstufung `GRAD_AB` (Pflege-Einschätzung) | Schwellen der Pflegegrade, falls das PNOG die Begutachtung ändert |
| `pflegeHeimZuschlag` | Leistungszuschläge im Heim (§ 43c SGB XI) neu |
| Teilrente bei Rentenbeiträgen der Pflegeperson (`t.pflege.renteAlt`, `sen.ang.rente.alt`) | ob der Ausweg „Teilrente“ bleibt |
| Umwandlung 40 % der Sachleistung (§ 45a Abs. 4 SGB XI) | Entfall oder neue Quote in den Budgets |
| Rest-Entlastungsbetrag (Übertrag ins Folgehalbjahr) | Übergangsregel für angesparte Entlastungsbeträge ab 2027 |
| Pflegehilfsmittel (`pflegeHm`, `beh.verbrauch`, `pflegeHmZuzahl`, `t.pflegeplus.frist`) | 42 € entfallen laut Entwurf; Fristen § 40 Abs. 7 und Zuzahlung § 40 Abs. 3 gegen neue Fassung |

### Beobachtung: 100.000-€-Grenze beim Elternunterhalt
Geplante Streichung bzw. Änderung der Jahreseinkommensgrenze (§ 94 Abs. 1a SGB XII) nur als Beobachtung; nach geltendem Recht gilt „mehr als 100.000 € Gesamteinkommen (§ 16 SGB IV)“. Texte: `t.hzp.heim`, `s.gsa.tip`, `pfl.pi.heim.2`, `t.gsa.eltern`. Nichts ändern vor Verkündung.

### Weitere Werte mit Stichtag aus den Verbands-Funden
- `witwenrente.frei/kind` (1.122,53 € / 238,11 €) gelten bis 30.6.2027 (`gueltigBis`); danach Werte der DRV zum 1.7.2027 eintragen (§ 97 Abs. 2 SGB VI: 26,4- bzw. 5,6-facher Rentenwert).
- EM-Hinzuverdienst (`emHinzu`) folgt der Bezugsgröße (`famvers.bezug2027`, nur mit `svrg2027.verkuendet`).

## 3. Im Code geändert (3.12.2026, Branch `claude/sg-werte-2027`)

- `src/rules.js`: neuer Schalter `estr2027 { verkuendet: false, kindergeld: 267, gfb: 12564, kfb: 10056, anPausch: 1430, handwerkQuote: 0.15, handwerkMax: 900 }`;
  `kindergeldFuer(heute)` (exportiert) und `gfbFuer(heute)` statt `R.kindergeld` / `R.beh.grundfreibetrag` an allen Rechenstellen. Mit Schalter aus ändert sich nichts.
- `src/haushalt.js`: Kindergeld aus `Rules.kindergeldFuer()`.
- `erweiterungen/bescheid-sgb2.js`: Kindergeld 2027 nur mit Schalter (`e.heute` optional).
- `erweiterungen/bescheid-kiz.js`: Minijob-Grenze nach dem Bemessungszeitraum (Datum des Bescheids `f.datum`, sonst `f.heute`, sonst jetzt): bis Januar 2027 603 €, Februar bis Dezember 2027 Spanne 603–633 € (gerechnet mit 603 €, Bescheid bis zum Ergebnis mit 633 € gilt als „passt“, Hinweis), ab 2028 633 €. `erweiterungen/vorschau.js` gibt das Bescheiddatum mit.
- `src/app.js`: Grenze „kann sich selbst unterhalten“ (bhSelbst, bhEinkHoch) über `Rules.gfbFuer` (exportiert) statt festem `beh.grundfreibetrag`.
- Tests: `test/test-faelle.js` (Kindergeld 2027 mit Schalter aus/an, Wächter UVG), `test/erweiterungen/test-kiz.js` (Minijob 2026/2027); `tools/mutationstest.js` angepasst.

## 4. Prüfliste (vom 20.12.2026, Stand 28.12.2026)

1. ☑ SV-Rechengrößenverordnung 2027: verkündet, BGBl. 2026 I Nr. 387, eingebaut 19.12.2026.
2. ESt-Reform beschlossen und verkündet? → Beträge gegen BGBl., dann `estr2027` + UVG + KiZ-Höchstbetrag (rechnet mit, `kizMax`) + abhängige Pauschbeträge + PAP 2027.
3. ☑ Mindestunterhalt 2027: verkündet, BGBl. 2026 I Nr. 376, Unterhaltsvorschuss eingebaut 19.12.2026.
4. Bekanntmachung BAföG-Hinzuverdienst (§ 23 Abs. 6) → eintragen mit `heute >= 2027`. (KiZ-Höchstbetrag 2027 ist eingebaut; er folgt unmittelbar aus § 6a Abs. 2 BKGG und braucht keine eigene Bekanntmachung.)
5. Wohngeld-Reform und PNOG: beschlossen, Bundesrat 18.12.2026, eingebaut als „beschlossen“. Offen: Verkündung und Abgleich mit dem BGBl. (4.1.2027, `docs/GESETZES-WAECHTER.md`).
6. HBG 2027 (BR 18.12.): keine Beträge, nur Fundstelle in den Kommentaren nachtragen.
7. WBS-Landesgrenzen mit Jahreswerten (BW, HE, RP, SN) auf Werte ab 1.1.2027 prüfen.
8. Vor dem Umlegen von `estr2027`: Text `t.kgBeh.pruefen` (alle Sprachen) nennt fest „im Jahr 2026“ neben `{gfb}`, ebenso `src/template.html` („2026: 12.348 €“) → Jahr als Platzhalter oder Text anpassen.
9. DA-KiZ 2027 (arbeitsagentur.de) abwarten: Nennt sie eine Regel für Bemessungszeiträume über den Jahreswechsel (603/633 €), Spanne im Bescheid-Check Kinderzuschlag danach schärfen.

## Prüfvermerk (3.12.2026)

Unabhängige Prüfung des Branchs `claude/sg-werte-2027` (Code-Durchsicht, Abgleich mit amtlichen Quellen, alle abgerufen 3.12.2026).
Verhaltensgleichheit: `src/rules.js` von `origin/main` und vom Branch mit 6.000 Zufallshaushalten × 6 Stichtagen (Nov. 2026 bis 2028) × mit/ohne Wege
plus P-Konto verglichen (72.009 Vergleiche): **0 Abweichungen** bei `estr2027.verkuendet: false`. `npm run test:rules` 65/65, `test-kiz` 24/24.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Bescheid-Check Kinderzuschlag stellte die Minijob-Grenze nach dem **Prüftag** um. Ein Bescheid aus 2026, im Januar 2027 geprüft, wäre mit 633 € gerechnet worden: falsches „zu wenig“ bis 13,50 € je Kind mit Lohn (45 % von 30 €). Maßgeblich ist das Einkommen der sechs Monate vor dem Bewilligungszeitraum. | hoch (falsche Zusage ab 1.1.2027) | Grenze nach Datum des Bescheids; im Übergang (Bescheid Feb.–Dez. 2027) Spanne 603–633 €, gerechnet mit 603 €, Bescheid innerhalb der Spanne „passt“, Hinweis in Einfacher Sprache. `vorschau.js` übergibt das Bescheiddatum. 5 neue Tests. | § 6a Abs. 3 und Abs. 8 Satz 1 BKGG (gesetze-im-internet.de/bkgg_1996/__6a.html); § 8 Abs. 1a SGB IV; MiLoV5 § 1 (13,90 € ab 1.1.2026, 14,60 € ab 1.1.2027); DA-KiZ Stand 20.02.2026 C.2.2.1 Abs. 3 Satz 9 (arbeitsagentur.de/datei/fw-bkgg_ba023130.pdf) – die DA regelt den Jahreswechsel nicht ausdrücklich, deshalb Spanne |
| Übersehene Stelle: `src/app.js` (bhSelbst, bhEinkHoch) verglich weiter mit festem `beh.grundfreibetrag`; nach dem Umlegen des Schalters hätten Grenze (12.348 €) und Hinweistext (12.564 €) nicht mehr zusammengepasst. | mittel (heute ohne Wirkung) | `gfbFuer` exportiert (Standard: jetzt), `app.js` nutzt `Rules.gfbFuer(heuteJahr())`; Wächter-Test gegen feste Werte neben den Funktionen | Code; § 32a Abs. 1 EStG („bis 12 348 Euro“, „Veranlagungszeitraum 2026“) |
| Übersehene Stelle: Begründungstext in `erweiterungen/bescheid-sgb2.js` nannte `R.kindergeld`, die Rechnung `kgJe`. | niedrig (heute ohne Wirkung) | Text nutzt `kgJe` | Code |
| Mutationstest: beide angepassten Muster passen zum neuen Code, nicht geschwächt. Für den neuen Schalter fehlte eine Mutation. | niedrig | Mutation „Kindergeld und Grundfreibetrag des Entwurfs ohne Verkündung“ ergänzt | `tools/mutationstest.js` |
| Werte `estr2027` stimmen mit dem Entwurf: Kindergeld 267 € (Art. 1 Nr. 9, BKGG Art. 4), Grundfreibetrag 12.564 € (Art. 1 Nr. 4), Kinderfreibetrag 2 × (3.564 + 1.464) = 10.056 € (Art. 1 Nr. 3), AN-Pauschbetrag 1.430 € (Art. 1 Nr. 2), Handwerker 15 %, höchstens 900 € (Art. 1 Nr. 5), Inkrafttreten 1.1.2027 (Art. 7 Abs. 1). Nur Regierungsentwurf; nicht im BGBl. bis Nr. 364. Schalter bleibt aus. | kein Fehler | – | BT-Drs. 21/8235 vom 28.9.2026 (dserver.bundestag.de/btd/21/082/2108235.pdf); Aktualitätendienst gesetze-im-internet.de; § 66 Abs. 1 EStG geltend „259 Euro“ |
| Pflegeversicherung: Quelle „§ 55 SGB XI“ ungenau, im Gesetz stehen 3,4 %. | niedrig | Verordnung als Quelle für 3,6 % ergänzt | § 55 Abs. 1 SGB XI; PBAV 2025, BGBl. 2024 I Nr. 446 |
| Nicht amtliche Belege (finanz.de, gegen-hartz.de, studierenplus.de, bundestakt.de, dco-care.de, datev.de) waren nur teilweise gekennzeichnet. Sie tragen keinen Wert im Code, nur Verfahrensstände. | niedrig | einheitlich **[nur Fachseite]** | – |
| Text `t.kgBeh.pruefen` und `src/template.html` nennen fest „2026“ neben dem Grundfreibetrag. | niedrig (erst mit Schalter) | nicht geändert (Sprachdateien), Punkt 8 der Prüfliste | `src/lang/de.json` |

Stichprobe Abschnitt 1 (10 Zeilen), alle bestätigt:

| Zeile | Ergebnis | Quelle |
|---|---|---|
| Minijob 603 / 633 € | bestätigt (14,60 × 130 / 3 = 632,67 → 633) | § 8 Abs. 1a SGB IV; MiLoV5 § 1 |
| Midijob bis 2.000 € | bestätigt | § 20 Abs. 2 SGB IV |
| Kindergeld 259 € geltend | bestätigt | § 66 Abs. 1 EStG |
| Antragsloses Kindergeld | bestätigt: BGBl. 2026 I Nr. 307 vom 15.10.2026 | Aktualitätendienst |
| Grundfreibetrag 12.348 € geltend | bestätigt | § 32a Abs. 1 EStG |
| Kinderzuschlag mindestens 297 € | bestätigt: mindestens Betrag des Vorjahres (Satz 3) plus 25 € (Satz 4); Streichung des Sofortzuschlags im HBG entfallen | § 6a Abs. 2 BKGG; BT-Drs. 21/9408 („ehemals Artikel 7 entfällt“) |
| Kinderzuschlag 2027: 304 € statt 297 € (28.12.2026) | berichtigt; der Bericht vom 7.12.2026 lag schon vor, die Zeile stand noch auf „Bekanntmachung steht aus“ | BT-Drs. 21/9545; Familienportal |
| Regelbedarfe unverändert | bestätigt: Anlage zu § 28 SGB XII endet mit „1. Januar 2026: 563 / 506 / 451 / 471 / 390 / 357“, keine Verordnung für 2027 verkündet; § 134 SGB XII n. F. (Entwurf) hält die Beträge vom 31.12.2026 bis 30.6.2028. Beschlussempfehlung vom 25.11.2026 selbst gelesen; BT-Beschluss 27.11.2026 nicht selbst belegt | gesetze-im-internet.de/sgb_12/anlage.html; BT-Drs. 21/9408 (dserver.bundestag.de) |
| Wohngeld keine Erhöhung ohne Verordnung | bestätigt: Fortschreibung „durch Rechtsverordnung mit Zustimmung des Bundesrates“ zum 1. Januar jedes zweiten Jahres; keine solche Verordnung im BGBl. bis Nr. 364 | § 43 Abs. 1 WoGG; Aktualitätendienst |
| Pflegeleistungen unverändert bis 2028 | bestätigt: +4,5 % zum 1.1.2025, nächste Stufe 1.1.2028 | § 30 Abs. 1 SGB XI |
| Kinderkrankengeld 10 / 20, höchstens 25 / 50 Tage | bestätigt: 15 / 30 und 35 / 70 nur „in dem Kalenderjahr 2026“ | § 45 Abs. 2 und 2a SGB V |

Offen: e2e-Test der Vorschau (`test/erweiterungen/e2e-vorschau.js`) lief hier nicht (kein Browser in der Arbeitsumgebung) → CI. Nicht geprüft: SV-Rechengrößen 2027, BAföG, UVG-Beträge, Landeswerte (nicht Teil der Stichprobe). recht.bund.de nicht abgerufen; BGBl.-Stand über den Aktualitätendienst.

## Rechtsprüfung Kinderzuschlag 2027 (28.12.2026): Freigabe JA

- 304 € ab 1.1.2027 und die Wirkung im laufenden Bewilligungszeitraum (§ 6a Abs. 7 Satz 3 BKGG) sind richtig.
- Der Existenzminimumbericht (BT-Drs. 21/9545) nennt den Kinderzuschlag nicht selbst; er liefert nur das Existenzminimum für die Rechnung. Amtliche Bestätigung des Betrags ist das Familienportal.
- Wohnkostenanteil der Eltern unverändert: § 6a Abs. 5 BKGG nennt den 12. Existenzminimumbericht.
- Bescheid-Prüfung: Es zählen die Monate im Bescheid, nicht sein Datum. Nur Monate ab Januar 2027: 297 € ist zu wenig. Auch Monate aus 2026: kein Alarm. Zeitraum unbekannt: „bitte prüfen“.
- **Bedingung vor dem Umlegen von `estr2027`:** Steigt das Kindergeld rückwirkend, darf der Höchstbetrag für 2027 nicht still auf 297 € sinken. § 6a Abs. 2 Satz 3 BKGG nimmt den Betrag „zu Beginn des Jahres“. Dann 297 bis 304 € als Spanne und nur „möglich“, bis Gesetz oder Familienkasse es klären (`kizMax` liefert heute eine Zahl; Check, Rechenweg und Bescheid-Prüfung brauchen dafür zwei).
