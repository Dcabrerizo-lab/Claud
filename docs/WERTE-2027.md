# Werte 2027 – Stand 3.12.2026 (für die Vollprüfung am 20.12.2026)

Regel: Ein Wert 2027 wird nur eingebaut, wenn er amtlich feststeht (verkündet im BGBl. oder amtlich bekanntgemacht).
Sonst bleibt er mit Schalter `verkuendet: false` vorbereitet oder steht nur hier. Werte 2027 erscheinen erst ab 1.1.2027
(`heute >= 2027`). BGBl.-Stand dieser Liste: **BGBl. 2026 I bis Nr. 364 vom 30.11.2026** (Aktualitätendienst
gesetze-im-internet.de, abgerufen 3.12.2026; recht.bund.de war aus der Arbeitsumgebung nicht erreichbar).

Abkürzungen: BT = Bundestag, BR = Bundesrat, HBG 2027 = Haushaltsbegleitgesetz 2027 (BT-Drs. 21/7860, beschlossen in der
Fassung BT-Drs. 21/9408), ESt-Reform = Einkommensteuerreformgesetz 2027 (BT-Drs. 21/8235), PNOG = Pflegeneuordnungsgesetz (BT-Drs. 21/8869).

## 1. Werte-Gruppen

| Gruppe | 2026 (im Code) | 2027 | Quelle mit Abrufdatum | Stand im Code | offen bis |
|---|---|---|---|---|---|
| Mindestlohn / Minijob-Grenze (`minijob`, `minijob2027`) | 13,90 € / 603 € | **14,60 € / 633 €** (14,60 × 130 / 3 = 632,67, aufgerundet) | Fünfte Mindestlohnanpassungsverordnung vom 5.11.2025, BGBl. 2025 I Nr. 268, § 1 Nr. 2; § 8 Abs. 1a SGB IV (gesetze-im-internet.de/milov5, abgerufen 3.12.2026) | eingebaut, schaltet 1.1.2027 (`lohnParam`, `h.minijob`); **neu:** auch Bescheid-Check Kinderzuschlag (`erweiterungen/bescheid-kiz.js`, bisher fest 603 €) | – (verkündet) |
| Übergangsbereich Midijob | bis 2.000 € | unverändert | § 20 Abs. 2 SGB IV | eingebaut | – |
| SV-Rechengrößen: BBG RV/KV, Bezugsgröße, Familienversicherung, Krankengeld-/ALG-/Kinderkrankengeld-Höchstwerte (`svrg2027`) | RV 8.450 €, KV 5.812,50 €, Bezugsgröße 3.955 € (→ 565 €), KKG höchstens 135,63 € | RV **8.850 €**, KV **6.375 €**, Bezugsgröße **4.130 €** (→ 590 €), KKG höchstens 148,75 € (6.375 / 30 × 0,7) | BMAS-Seite „Sozialversicherungs-Rechengrößenverordnung 2027“ (Werte), DRV-Meldung 20.11.2026: BR-Zustimmung 20.11.2026 (BR-Drs. 576/26), **nicht verkündet** bis BGBl. I Nr. 364 (abgerufen 3.12.2026) | vorbereitet, `svrg2027.verkuendet: false` | Verkündung (erwartet Dezember) → Fundstelle eintragen, Schalter `true` |
| GKV-Zusatzbeitrag (Durchschnitt) | 2,9 % | **2,9 %** (gleich) | BMG-Pressemitteilung „BMG legt durchschnittlichen Zusatzbeitragssatz auf 2,9 Prozent fest“ (30.10.2026), abgerufen 3.12.2026 | eingebaut (`kvz2027`) | – |
| Pflegeversicherung Beitragssatz / Kinderlosen-Zuschlag | 3,6 % / +0,6 | unverändert nach geltendem Recht; PNOG-Entwurf sieht höheren Kinderlosen-Zuschlag vor | § 55 SGB XI; PNOG nicht beschlossen (s. Abschnitt 2) | 2026-Werte | BT 11.12. / BR 18.12.2026 |
| Kindergeld (`kindergeld`, `estr2027.kindergeld`) | 259 € | 259 € nach geltendem Recht; ESt-Reform-Entwurf: **267 €** | § 66 Abs. 1 EStG (geltend); BT-Drs. 21/8235 Art. 1 Nr. 9, Art. 4; BT-Textarchiv kw41 (Ausdruck 2.12.2026): 1. Lesung 8.10.2026, 2./3. Lesung nicht terminiert; abgerufen 3.12.2026 | **neu vorbereitet:** `estr2027 { verkuendet: false }`, `kindergeldFuer(heute)` überall im Check, P-Konto, Haushaltsbuch, Bescheid-Check Grundsicherungsgeld | BT-Beschluss + BR + Verkündung; Schalter nur zusammen mit UVG (Wächter-Test) |
| Antragsloses Kindergeld bei Geburt | – | neu ab 1.1.2027 | Gesetz vom 15.10.2026, BGBl. 2026 I Nr. 307 (Aktualitätendienst, abgerufen 3.12.2026) | eingebaut (`kg.antraglos` ab 2027) | – |
| Grundfreibetrag / Kinderfreibetrag / Tarif (`beh.grundfreibetrag`, `lohn.pap2026`) | 12.348 € / 9.756 € | 12.348 € nach geltendem Recht (§ 32a Abs. 1 „ab dem VZ 2026“); Entwurf: **12.564 € / 10.056 €**, neuer Tarif, AN-Pauschbetrag 1.430 € | § 32a EStG (gesetze-im-internet.de, abgerufen 3.12.2026); BT-Drs. 21/8235 Art. 1 Nr. 2–4 | **neu vorbereitet:** `estr2027.gfb` für Hinweistexte (`gfbFuer`); Lohnsteuer bleibt PAP 2026 | ESt-Reform verkündet **und** endgültiger PAP 2027 (BMF; Stand 3.12.2026 nur Entwurf 8.10.2026) |
| Arbeitnehmer-Pauschbetrag, § 35a Handwerker | 1.230 €; 20 %, max. 1.200 € | Entwurf: 1.430 €; 15 %, max. 900 € | BT-Drs. 21/8235 Art. 1 Nr. 2 und 5 | nur Daten in `estr2027` (anPausch, handwerkQuote, handwerkMax), nicht verdrahtet | mit ESt-Reform: `wgWerbung.lohn`, `uvg.wk`, `bafoeg.wkJahr`, `steuer.*` umstellen; `eg.pausch` erst Geburten ab 2028 |
| Unterhaltsvorschuss (`uvg`) | 227 / 299 / 394 € | offen: Mindestunterhalt 2027 nicht festgesetzt; Betrag = Mindestunterhalt − Kindergeld (§ 2 UVG) | finanz.de 24.10./23.11.2026: Mindestunterhaltsverordnung 2027 steht aus (keine amtliche Quelle gefunden); BGBl. bis Nr. 364 ohne Verordnung | 2026-Werte, kein Schalter (Werte unbekannt) | Mindestunterhaltsverordnung 2027 (BMJV) + Kindergeld 2027 |
| Kinderzuschlag Höchstbetrag (`kiz.max`) | 297 € | **mindestens 297 €** (§ 6a Abs. 2 Satz 3: mindestens Vorjahr; Sofortzuschlag 25 € bleibt, Streichung im HBG entfallen) | § 6a Abs. 2 BKGG (gesetze-im-internet.de, abgerufen 3.12.2026); BT-Drs. 21/9408 S. 51 und „Die Änderung des Bundeskindergeldgesetzes (ehemals Artikel 7) entfällt“ | 297 € (sichere Untergrenze) | Bekanntmachung des Höchstbetrags 2027 (hängt an Existenzminimum und Kindergeld 2027) |
| Kinderzuschlag Mindesteinkommen, Vermögen | 600 / 900 € | unverändert | § 6a Abs. 1 BKGG | eingebaut | – |
| Regelbedarfe Grundsicherungsgeld / SGB XII (`regelbedarf`) | 563 / 506 / 451 / 471 / 390 / 357 € | **unverändert** | Keine Regelbedarfsstufen-Fortschreibungsverordnung 2027 im BGBl. (bis Nr. 364); HBG 2027 Art. 10 (§ 134 SGB XII n. F.): Beträge vom 31.12.2026 gelten weiter bis 30.6.2028 (BT 27.11.2026, BT-Drs. 21/9408, abgerufen 3.12.2026) | 2026-Werte, kein Schalter nötig | BR 18.12.2026 / Verkündung HBG 2027 (ändert keine Beträge) |
| Mehrbedarfe (Prozent vom Regelbedarf) | 36 / 12 / 17 / 35 % usw. | unverändert | §§ 21 SGB II, 30 SGB XII | eingebaut | – |
| Sofortzuschlag § 72 SGB II | 25 € | unverändert | § 72 SGB II; HBG 2027 streicht nur den AsylbLG-Sofortzuschlag (letztmals Dezember 2026, § 16 AsylbLG n. F.; App rechnet ihn nicht) | eingebaut | – |
| BuT Schulbedarf (`but.schulbedarf`) / Teilhabe | 195 € (130 + 65) / 15 € | **unverändert**; nächste Fortschreibung 1.7.2028 | HBG 2027 Art. 10 (§ 34 Abs. 3a, § 134 Abs. 2 SGB XII n. F.), BT-Drs. 21/9408 | eingebaut | BR 18.12.2026 |
| Grundsicherung im Alter, Hilfe zur Pflege (§ 85), Grundrenten-Freibetrag | aus Regelbedarfsstufe 1 | unverändert (folgt Regelbedarf) | wie Regelbedarfe | eingebaut | – |
| Wohngeld (`HOECHST`, `KLIMA`, `HEIZ`, `WGF`) | Werte ab 1.1.2025 | **unverändert zum 1.1.2027**: Fortschreibung nach § 43 WoGG braucht eine Verordnung mit Zustimmung des BR, keine verkündet; WoGG-Entwurf (BT-Drs. 21/8284) will sie aussetzen | § 43 Abs. 1 WoGG (gesetze-im-internet.de, abgerufen 3.12.2026); BT-Textarchiv kw41 „Wohngeldgesetz“ (Stand 3.12.2026): Abstimmung im BT geplant **11.12.2026** | 2026-Werte, kein Datumsschalter | BT 11.12. / BR 18.12.2026: nur dann neue Mietenstufen (Art. 2 Entwurf) oder Formeländerung prüfen |
| Elterngeld (`eg`) | 300–1.800 €, 67/65 %, Grenze 175.000 € | unverändert | BEEG (keine Änderung zum 1.1.2027 verkündet); Elterngeldreform nur Kabinettsentwurf, Start laut Planung 1.11.2027 (gegen-hartz.de 28.11.2026, nicht amtlich) | eingebaut | – |
| BAföG (`bafoeg`) | Grund 475 €, Wohnen 380/59 €, Hinzuverdienst 389 € | Bedarfssätze unverändert am 1.1.2027 (Reform-Entwurf BT-Drs. 21/8405: Wohnpauschale 440 € erst ab 1.4.2027, Grundbedarf 503 € ab WS 2027/28); Hinzuverdienst § 23 Abs. 1 Nr. 1: neue Bekanntmachung zum 1.1.2027 steht aus | BMFTR-Kurzmeldung 12.8.2026 (Kabinett); studierenplus.de Stand 19.10.2026; § 23 Abs. 6 BAföG (gesetze-im-internet.de, abgerufen 3.12.2026) | 2026-Werte | Bekanntmachung § 23 Abs. 6 (BGBl.) – Formelwert nur zur Kontrolle: (633 − 102,50) × (1 − 0,223) = 412,20 → 413 €, **nicht eingebaut**; Reform: BT/BR offen |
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
| Einkommensteuerreformgesetz 2027 (BT-Drs. 21/8235) | Kindergeld 267 €, Grundfreibetrag 12.564 €, Kinderfreibetrag 10.056 €, neuer Tarif, AN-Pauschbetrag 1.430 €, Minijob-Pauschsteuer 5 % (§ 40a Abs. 2) | 1. Lesung 8.10.2026, Anhörung offen, 2./3. Lesung nicht terminiert (bundestag.de kw41; bundestakt.de) | Schalter `estr2027`, dazu UVG, KiZ-Höchstbetrag, PAP 2027, abhängige Pauschbeträge |
| Haushaltsbegleitgesetz 2027 | Regelbedarfe bis 30.6.2028 eingefroren, Fortschreibung künftig 1.7.; AsylbLG-Sofortzuschlag endet; KiZ-Sofortzuschlag bleibt | BT 27.11.2026 (BT-Drs. 21/9408), BR 18.12.2026, nicht verkündet | keine Beträge ändern sich |
| Wohngeld-Reform (BT-Drs. 21/8284) | Aussetzung der Fortschreibung 2027, neue Mietenstufen (Art. 2); Heizkosten-Halbierung laut Koalition entfallen (nur Fachmedien) | BT-Abstimmung geplant 11.12.2026 (bundestag.de kw41, Stand 3.12.2026) | Mietenstufen-Daten der Gemeinden und ggf. Formel prüfen |
| Pflegeneuordnungsgesetz (BT-Drs. 21/8869) | neue Budgets (Sachleistungs-, Entlastungs-, Sozialraumbudget), Entlastungsbetrag PG 1 und Pflegehilfsmittel 42 € entfallen, höherer Kinderlosen-Zuschlag | Anhörung 25.11.2026, BT geplant 11.12., BR 18.12.2026 (Einspruchsgesetz; dco-care.de Stand 2.12.2026, nicht amtlich) | große Umstellung Pflege-Karten, Pflege-Startkachel, SoLo Pflege & Rente; nur nach Verkündung mit Stichtag |
| BAföG-Reform (30. BAföGÄndG, BT-Drs. 21/8405) | Wohnpauschale 440 € ab 1.4.2027, Grundbedarf 503 € ab WS 2027/28 | 1. Lesung 15.10.2026, weiter offen | Werte mit Stichtag 1.4./1.8.2027 |
| Frühstart-Rente | 10 € im Monat für Kinder 6–18 ins Altersvorsorgedepot, ohne Antrag | BR-Zustimmung 20.11.2026, nicht verkündet (datev.de) | keine Karte nötig (ohne Antrag); höchstens Hinweis |
| Elterngeldreform, UVG-Reform | 4+6+4-Modell ab 1.11.2027; UVG-Einkommensgrenze ab 2029 | nur Kabinettsentwürfe (gegen-hartz.de 28.11.2026, nicht amtlich) | – |
| Mindestunterhaltsverordnung 2027 | Mindestunterhalt 2027 | nicht erlassen | UVG-Beträge, Unterhalts-Lücke (`src/rules.js` um Zeile 830) |

## 3. Im Code geändert (3.12.2026, Branch `claude/sg-werte-2027`)

- `src/rules.js`: neuer Schalter `estr2027 { verkuendet: false, kindergeld: 267, gfb: 12564, kfb: 10056, anPausch: 1430, handwerkQuote: 0.15, handwerkMax: 900 }`;
  `kindergeldFuer(heute)` (exportiert) und `gfbFuer(heute)` statt `R.kindergeld` / `R.beh.grundfreibetrag` an allen Rechenstellen. Mit Schalter aus ändert sich nichts.
- `src/haushalt.js`: Kindergeld aus `Rules.kindergeldFuer()`.
- `erweiterungen/bescheid-sgb2.js`: Kindergeld 2027 nur mit Schalter (`e.heute` optional).
- `erweiterungen/bescheid-kiz.js`: Minijob-Grenze nach Datum (2026: 603 €, ab 1.1.2027: 633 €; `f.heute` optional) – geltendes Recht.
- Tests: `test/test-faelle.js` (Kindergeld 2027 mit Schalter aus/an, Wächter UVG), `test/erweiterungen/test-kiz.js` (Minijob 2026/2027); `tools/mutationstest.js` angepasst.

## 4. Prüfliste für den 20.12.2026

1. BGBl. ab Nr. 365 durchsehen: SV-Rechengrößenverordnung 2027 → `svrg2027.verkuendet = true` + Fundstelle.
2. ESt-Reform beschlossen und verkündet? → Beträge gegen BGBl., dann `estr2027` + UVG (`uvg2027` anlegen, Wächter-Test) + KiZ-Höchstbetrag + abhängige Pauschbeträge + PAP 2027.
3. Mindestunterhaltsverordnung 2027 / Düsseldorfer Tabelle 2027 → UVG.
4. Bekanntmachung KiZ-Höchstbetrag 2027 und BAföG-Hinzuverdienst (§ 23 Abs. 6) → eintragen mit `heute >= 2027`.
5. Wohngeld-Reform (BT 11.12.) und PNOG (BT 11.12., BR 18.12.): Ergebnis und Verkündung prüfen.
6. HBG 2027 (BR 18.12.): keine Beträge, nur Fundstelle in den Kommentaren nachtragen.
7. WBS-Landesgrenzen mit Jahreswerten (BW, HE, RP, SN) auf Werte ab 1.1.2027 prüfen.
