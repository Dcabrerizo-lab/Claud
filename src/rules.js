const Rules = (function () {
  'use strict';

  // ---------------------------------------------------------------
  // Regeln als Daten. Stand: November 2026 (Werte 2026).
  // Die Logik gibt keine fertigen Sätze aus, sondern Textschlüssel
  // mit Parametern. Die Texte stehen in den Sprachdateien.
  // ---------------------------------------------------------------
  const R = {
    stand: 'November 2026',
    // Ab diesem Tag können sich Beträge geändert haben (Regelsätze, Kindergeld, Wohngeld jeweils zum 1. Januar): Die App zeigt dann einen Hinweis
    pruefenAb: '2027-01-01',
    // RBSFV 2026, Anlage zu § 28 SGB XII: Stufe 1 563, Stufe 2 506, Stufe 3 451, Stufe 4 (14-17) 471, Stufe 5 (6-13) 390, Stufe 6 (0-5) 357
    // Belegt: docs/quellen/grundsicherung.md Nr. 1a (Stand 05.11.2026); 2027 unverändert laut docs/WERTE-2027.md (Stand 03.12.2026)
    regelbedarf: { alleinstehend: 563, partner: 506, kind0: 357, kind: 390, kind14: 471, jungErwachsener: 451 },
    // Kindergeld je Kind (§ 66 Abs. 1 EStG): belegt docs/quellen/kindergeld-behinderung.md Nr. 1 (Stand 05.11.2026); 2027 nach geltendem Recht unverändert, docs/WERTE-2027.md (Stand 03.12.2026)
    kindergeld: 259,
    // Wohnkostenanteil der Eltern (§ 6a Abs. 5 BKGG): Tabelle der Familienkasse nach dem Existenzminimumbericht
    // (DA-KiZ C.3.1.2, Stand 20.02.2026), Index = Zahl der Kinder 1-10; ab 10 Kindern gilt der Wert für 10
    // Höchstbetrag je Kind (max): 297 € bis 31.12.2026. Ab 2027 kizMax(heute) mit ab2027: § 6a Abs. 2 BKGG, ein Zwölftel des sächlichen Existenzminimums eines Kindes für das
    // Kalenderjahr ohne Bildung und Teilhabe, minus Kindergeld, mindestens der Betrag des Vorjahres, plus 25 € Sofortzuschlag. 16. Existenzminimumbericht vom 07.12.2026, BT-Drs. 21/9545,
    // Übersicht 4 (S. 10), Spalte Kinder 2027: 6.852 €, davon Bildung und Teilhabe 396 € (https://dserver.bundestag.de/btd/21/095/2109545.pdf). (6.852 − 396) / 12 − 259 + 25 = 304 €.
    // Keine eigene Verkündung oder Bekanntmachung nötig: Der Betrag folgt unmittelbar aus dem geltenden Gesetz. Satz 1: Der Höchstbetrag deckt zusammen mit dem Kindergeld ein Zwölftel des
    // Existenzminimums „für das jeweilige Kalenderjahr“; Satz 3: es gilt der Betrag zu Jahresbeginn, mindestens der des Vorjahres; Satz 4: plus 25 €. Der Vorbehalt bei estr2027 (nicht verkündet)
    // betrifft nur Kindergeld und Steuerwerte (https://www.gesetze-im-internet.de/bkgg_1996/__6a.html, Abruf 28.12.2026).
    // Bestätigt: Familienportal des Bundes „ab 1. Januar 2027 … bis zu 304 Euro“ (https://familienportal.de/familienportal/familienleistungen/kinderzuschlag), Vordrucke KG 1 und KiZ 1-K „Stand Januar 2027“;
    // alle abgerufen 28.12.2026. Steigt das Kindergeld (estr2027), sinkt der Rest: bei 267 € 296 €, also mindestens 297 €. Unterkunftsanteil unten: § 6a Abs. 5 nennt fest den 12. Bericht, bleibt.
    kiz: { restSicher: 100, ab2027: { existenz: 6852, but: 396, sofort: 25 }, vermZwei: 55000, vermDrei: 70000, vermJeWeiteres: 15000, max: 297, minAlleinerziehend: 600, minPaar: 900, anrechnung: 0.45, ampelGruenAb: 60,
      // Erweiterter Zugang § 6a Abs. 1a BKGG: Kinderzuschlag auch, wenn der Bedarfsgemeinschaft mit Kinderzuschlag (und Wohngeld)
      // höchstens 100 € fehlen (u. a. Absetzbeträge aus Arbeit mindestens 100 €, kein Antrag auf SGB II/XII).
      // https://www.gesetze-im-internet.de/bkgg_1996/__6a.html, Abruf 21.11.2026
      erweitert: 100,
      wohnAllein: [1, 0.77, 0.63, 0.53, 0.46, 0.40, 0.36, 0.33, 0.30, 0.27, 0.25], wohnPaar: [1, 0.83, 0.71, 0.62, 0.55, 0.50, 0.45, 0.41, 0.38, 0.35, 0.33] },
    wohngeld: {
      // Bis 2026 keine Beträge im Gesetzestext (§ 21 Nr. 3 WoGG: nur "erhebliches Vermögen"); die Beträge sind die Regelvermutung der Verwaltungsvorschrift (nur Sekundärquellen).
      // Ab 2027 im Gesetz (§ 21 Abs. 2 WoGG n. F.: in der Regel über 60.000 € + 30.000 € je weiteres Mitglied, höchstens 120.000 € zusammen; wogg2027)
      vermoegenErste: 60000,
      vermoegenJeWeitere: 30000,
      // Plausibilitätsprüfung Nr. 15.01 WoGVwV. Amtlich veröffentlicht: WoGVwV vom 28.06.2017 Nr. 15.01 Abs. 1 Satz 3 („Einnahmen zuzüglich
      // eines zu leistenden Wohngeldes 80 Prozent des Bedarfs nach dem SGB XII“;
      // https://www.verwaltungsvorschriften-im-internet.de/bsvwvbund_28062017_SWII4.htm, Abruf 21.11.2026). Die strengere Lesart unten stammt aus
      // den BMI-Hinweisen vom 11.03.2020 zu Nr. 15.01 Abs. 1 Satz 6-9 mit Beispiel (nicht amtlich veröffentlicht, nur als Kopie abrufbar:
      // https://www.tacheles-sozialhilfe.de/files/Weisungen/WoGG/200311-hinweisezurplausibilittsprfung_geschwaerzt.pdf, Abruf 21.11.2026):
      // Einnahmen EINSCHLIESSLICH des zu leistenden Wohngelds (auch Kindergeld, Kinderzuschlag) müssen 100 % der Gesamtmiete und rund 80 %
      // der Regelbedarfe decken; Mehrbedarfe zählen nicht. Unterschreitung heißt nicht Ablehnung: die Person muss darlegen, wovon sie lebt (Abs. 2).
      mindestAnteil: 0.8,
      freibetragBehinderungMonat: 150,
      freibetragAlleinerzMonat: 110,
      abzugMittel: 0.8
    },
    // Wohngeldreform 2027: Gesetz zur Vereinfachung und Fortentwicklung des Wohngeldgesetzes, Gesetzesbeschluss BR-Drs. 738/26
    // (https://dserver.bundestag.de/brd/2026/0738-26.pdf; Begründung BT-Drs. 21/8284 S. 80 ff.), Bundestag 11.12.2026, Zustimmung des Bundesrates
    // 18.12.2026 (1071. Sitzung, TOP 61, https://www.bundesrat.de/bv.html?id=0738-26), alle abgerufen 19.12.2026. In Kraft 01.01.2027 (Art. 3).
    // Noch NICHT verkündet (BGBl. 2026 I bis Nr. 389 vom 18.12.2026): verkuendet erst mit Fundstelle auf true. Wirkt ab Rechendatum 2027 (wg27).
    // Schalter aus -> Vorsicht wie bisher (nur „möglich“, kein Betrag, wgReform27).
    // Neu im Rechnen: minWohngeld § 21 Abs. 1 Nr. 1 („weniger als 15 Euro monatlich“); vermMax § 21 Abs. 2; freiPG § 17 Nr. 1 (GdB 100 oder mindestens
    // Pflegegrad 3, GdB unter 100 mit Pflegegrad 1 oder 2 nicht mehr); sparerPausch: § 14 Abs. 2 Nr. 15 a. F. gestrichen, der Sparer-Pauschbetrag
    // (§ 20 Abs. 9 EStG, 1.000 € je Person) bleibt frei; § 14 Abs. 1 Satz 3 Nr. 2 und Satz 5: Werbungskosten nur als Pauschbetrag, beim pauschal
    // besteuerten Minijob gar nicht; § 19 Abs. 4: Wohngeld nie höher als die zu berücksichtigende Miete; § 5 Abs. 4: Einkommen der Kinder im
    // Wechselmodell zur Hälfte (ohne Unterhalt und Unterhaltsvorschuss). Unverändert: Höchstbeträge und Klimakomponente (Anlage 1 n. F. = Werte
    // unten), Heizkostenkomponente (§ 12 Abs. 6 nicht geändert), Formel und Mindestwerte (Anlagen 2 und 3, § 43 Abs. 11: keine Fortschreibung 2027).
    // Neue Mietenstufen (Art. 2, Anlage zur WoGV): content/plz-data.json, stufen27. Test [wg-27]
    wogg2027: { verkuendet: false, beschlossen: true, drs: 'BR-Drs. 738/26', bundesrat: '18.12.2026', stand: '19.12.2026',
      minWohngeld: 15, vermMax: 120000, freiPG: 3, sparerPausch: 1000 },
    grundsicherung: { schonAllein: 10000, schonPaar: 20000, knappPuffer: 100, sicherAb: 50 },
    // Sofortzuschlag § 72 SGB II (Fassung ab 1.7.2026, https://www.gesetze-im-internet.de/sgb_2/__72.html, Abruf 24.11.2026): 25 € im Monat
    // zusätzlich für Kinder, Jugendliche und junge Erwachsene mit Regelbedarfsstufe 3 bis 6, auch wenn ihr Anspruch nur am Kindergeld scheitert.
    // Kein Bedarf: nur im angezeigten Betrag, nicht im Vergleich der zwei Wege (§ 12a) und nicht in der Hilfebedürftigkeit beim Kinderzuschlag.
    sofortzuschlag: 25,
    // Entweder-oder (Grundsicherungsgeld oder Wohngeld und Kinderzuschlag; Grundsicherung im Alter oder Wohngeld): Abstand, ab dem die App
    // einen Weg als voraussichtlich vorrangig zeigt. Liegt Weg „Wohngeld (und Kinderzuschlag)“ weniger als 50 € neben der Lücke, bleibt es offen
    // (Produktentscheidung 21.11.2026, docs/entwuerfe/entweder-oder.md Abschnitt 4: die Beträge sind Schätzungen).
    wege: { puffer: 50 },
    // § 12 Abs. 2 SGB II (neue Grundsicherung ab 1.7.2026): bis zur Vollendung des 30. Lebensjahres 5.000 €, ab dem 30. Geburtstag 10.000 €,
    // ab dem 40. 12.500 €, ab dem 50. 20.000 € je Person
    sgb2: { schon: { '': 10000, '<30': 5000, '30-39': 10000, '40-49': 12500, '50+': 20000 } },
    // Bildung und Teilhabe: Schulbedarf 195 € (130 + 65), Teilhabe 15 € im Monat (§ 34 Abs. 3a SGB XII); 2027 unverändert, nächste Fortschreibung 1.7.2028 (docs/WERTE-2027.md, Stand 03.12.2026)
    but: { schulbedarf: 195, teilhabeMonat: 15 },
    // Minijob-Grenze 2026 (§ 8 Abs. 1a SGB IV): Erwerbseinkommen von Schülern und Azubis unter 25 bleibt bis dahin frei (§ 11b Abs. 2b SGB II)
    // Geprüft: Fünfte Mindestlohnanpassungsverordnung, BGBl. 2025 I Nr. 268, abgerufen 03.12.2026 (docs/WERTE-2027.md)
    minijob: 603,
    // Ab 1.1.2027: 633 € (Mindestlohn 14,60 €, Mindestlohnanpassungsverordnung; § 8 Abs. 1a SGB IV). Die App schaltet am Stichtag selbst um.
    minijob2027: 633,
    // Geringverdienergrenze für Auszubildende (§ 20 Abs. 3 S. 1 Nr. 1 SGB IV): bis 325 € im Monat trägt der Arbeitgeber die Beiträge zur Kranken-,
    // Pflege-, Renten- und Arbeitslosenversicherung allein. Wohngeld: dann kein Pauschalabzug für Beiträge (§ 16 WoGG, WoGVwV Nr. 16.12 Abs. 4, Analogie →
    // „möglich“). https://www.gesetze-im-internet.de/sgb_4/__20.html, abgerufen 14.12.2026 (Fable-Nachprüfung 14.12.2026); seit 2009 unverändert.
    geringverdiener: 325,
    // Schalter für alle Werte der SV-Rechengrößenverordnung 2027 (Beitragsgrenzen, Bezugsgröße, Krankengeld-Höchstbetrag), siehe unten bei lohn
    // Verkündet: Sozialversicherungsrechengrößen-Verordnung 2027 vom 18.12.2026, BGBl. 2026 I Nr. 387, in Kraft 01.01.2027 (§ 6). Alle Werte am Text
    // des BGBl. verglichen: https://www.recht.bund.de/bgbl/1/2026/387/VO.html, abgerufen 19.12.2026 (§ 1 Bezugsgröße 4.130 €, § 3 KV 6.375 €, § 5 RV 8.850 €)
    //
    // ZUSTÄNDE eines Schalters (gilt() weiter unten):
    //   verkuendet: true   nur mit BGBl.-Fundstelle (fundstelle); Werte am BGBl. verglichen.
    //   beschlossen: true  endgültig gebilligt, aber noch nicht verkündet (Entscheidung David 19.12.2026, docs/GESETZES-WAECHTER.md). Wirkt nur
    //                      zusammen mit drs (BR-Drucksache) und bundesrat (Datum der Billigung). Vor jeder Weitergabe nach außen muss das Gesetz
    //                      verkündet und abgeglichen sein, sonst Schalter wieder aus.
    //   sonst              Entwurf: wirkt nie.
    svrg2027: { verkuendet: true, fundstelle: 'BGBl. 2026 I Nr. 387', stand: '19.12.2026' },
    // Schalter Einkommensteuerreformgesetz 2027 (Regierungsentwurf BT-Drs. 21/8235 vom 28.9.2026, Art. 1/2: § 66 Abs. 1 EStG „267 Euro“,
    // § 32a Abs. 1 Nr. 1 „bis 12 564 Euro (Grundfreibetrag)“, Kinderfreibetrag insgesamt 10 056 €; dserver.bundestag.de, abgerufen 3.12.2026).
    // Stand 3.12.2026 NICHT beschlossen (1. Lesung 8.10.2026, 2./3. Lesung nicht terminiert: bundestag.de Textarchiv 2026 kw41, Ausdruck 2.12.2026)
    // und nicht verkündet (BGBl. 2026 I bis Nr. 389 vom 18.12.2026 auf recht.bund.de durchgesehen, 19.12.2026) -> verkuendet = false:
    // auch 2027 gelten 259 € (§ 66 Abs. 1 EStG) und 12.348 € (§ 32a Abs. 1 EStG „ab dem Veranlagungszeitraum 2026“).
    // Nach der Verkündung: Beträge mit dem BGBl. vergleichen, Fundstelle eintragen, verkuendet auf true. Zusammen umstellen: Unterhaltsvorschuss
    // (uvg = Mindestunterhalt minus Kindergeld, § 2 Abs. 2 UVG; Mindestunterhalt 2027 seit 19.12.2026 eingebaut: mindestunterhalt2027). Der Kinderzuschlag-Höchstbetrag
    // rechnet von selbst mit (kizMax). VOR dem Umlegen: Satz 3 nimmt den Betrag „zu Beginn des Jahres“; bei rückwirkender Erhöhung für 2027 deshalb 297 bis 304 € und nur „möglich“ (docs/WERTE-2027.md). Lohnsteuer (pap2026) erst mit dem endgültigen Programmablaufplan 2027.
    // Im selben Entwurf (Art. 1 Nr. 2 und 5): Arbeitnehmer-Pauschbetrag 1.430 € (§ 9a), Handwerkerleistungen 15 %, höchstens 900 € (§ 35a Abs. 3).
    // Bei Verkündung mit umstellen: wgWerbung.lohn, uvg.wk (1/12), bafoeg.wkJahr, steuer.anPausch/handwerk; Elterngeld (eg.pausch) erst für
    // Geburten ab 2028 (§ 2c Abs. 1 Satz 4 BEEG: Fassung am 1. Januar des Jahres vor der Geburt). Liste: docs/WERTE-2027.md.
    estr2027: { verkuendet: false, stand: '03.12.2026', kindergeld: 267, gfb: 12564, kfb: 10056, anPausch: 1430, handwerkQuote: 0.15, handwerkMax: 900 },
    // Netto aus Brutto (Lohn). Programmablaufplan Lohnsteuer 2026 (BMF 12.11.2025, endgültig): Tarif § 32a EStG 2026, Grundfreibetrag 12.348 €,
    // Grenzen der Steuerklassen V/VI, Kinderfreibetrag 9.756 €, Soli-Freigrenze 20.350 €, Grenzen der Vorsorgepauschale (BBG 2026).
    // 2027: Programmablaufplan 2027 bei Stand 1.12.2026 nur als Entwurf (BMF 8.10.2026), Einkommensteuerreformgesetz 2027 (BT-Drs. 21/8235) nicht
    // beschlossen (Anhörung 4.11.2026, 2./3. Lesung offen) -> Steuer weiter nach 2026.
    // Sozialversicherung (Arbeitnehmeranteil): RV 9,3 %, AV 1,3 %, KV 7,3 % (halber allgemeiner Beitragssatz 14,6 %, § 241 und § 249 SGB V) + halber durchschnittlicher Zusatzbeitrag (2026 und 2027: 2,9 %,
    // BMG-Bekanntmachungen 7.11.2025 und 30.10.2026), PV 1,8 % (Sachsen 2,3 %), kinderlos +0,6, ab dem 2. Kind je -0,25 (§ 55 SGB XI).
    // Beitragsbemessungsgrenzen im Monat: 2026 RV 8.450 €, KV 5.812,50 € (SVBezGrV 2026). 2027 RV 8.850 €, KV 6.375 €: Sozialversicherungs-
    // Rechengrößenverordnung 2027 (BR-Drs. 576/26, Zustimmung Bundesrat 20.11.2026, 1070. Sitzung TOP 48), verkündet am 18.12.2026,
    // BGBl. 2026 I Nr. 387 (svrg2027). Die Sonderanhebung der KV-Grenze um 300 € (§ 223 Abs. 4 SGB V i. d. F. des
    // GKV-Beitragssatzstabilisierungsgesetzes vom 24.7.2026, BGBl. 2026 I Nr. 228) ist in den 6.375 € schon enthalten.
    // Zusatzbeitrag 2027: 2,9 % (§ 242a SGB V; BMG-Pressemitteilung „Zusatzbeitragssatz GKV 2027 festgelegt“ vom 30.10.2026,
    // Bekanntmachung im Bundesanzeiger; Fundstelle bei Stand 1.12.2026 nicht online gefunden). Gleich hoch wie 2026, die Umschaltung ändert nichts.
    // Übergangsbereich bis 2.000 € (§ 20 Abs. 2 SGB IV).
    // kvBasis 7,0 % (halber ermäßigter Beitragssatz) nur für die Vorsorgepauschale der Lohnsteuer (Programmablaufplan), kvAn 7,3 % für den echten Beitrag.
    // Rente (gesetzlich pflichtversichert, abgerufen 19.11.2026): KV allgemeiner Beitragssatz und Zusatzbeitrag aus der Rente (§ 247 SGB V),
    // davon trägt die Rentenversicherung die Hälfte (§ 249a SGB V) -> 7,3 % + halber Zusatzbeitrag. Pflege trägt die rentenbeziehende Person allein
    // (§ 59 Abs. 1 SGB XI): 3,6 % seit der Beitragssatz-Anpassung zum 1.1.2025 (der Gesetzestext § 55 Abs. 1 SGB XI nennt noch 3,4 %),
    // Abschlag 0,25 je Kind vom 2. bis 5. Kind unter 25 (§ 55 Abs. 3 SGB XI). Netto aus Brutto ohne Kinderlosen-Zuschlag und ohne Steuer
    // (vorsichtig: eher höheres Netto); Brutto aus Netto ohne Kinder im Haushalt mit Zuschlag 0,6 (vorsichtig: eher höheres Brutto).
    // Grundsicherung im Alter: „unwahrscheinlich“ erst, wenn es auch mit Zuschlag nicht reicht (pvOffen, 26.11.2026; Sätze geprüft: BMG, Stand 14.9.2026).
    // Nicht eingerechnet: arbeitende Altersrentner (Lohn ohne RV/AV-Beitrag, KV 7,0 %), seit 19.12.2026 eingerechnet:
    // Kinderlosen-Zuschlag 0,9 ab 2027 (Pflegeneuordnungsgesetz, BR-Drs. 727/26, Schalter pnog2027).
    lohn: {
      pap2026: { gfb: 12348, z2: 17800, a2: 914.51, z3: 69879, a3: 173.1, c3: 1034.87, z4: 277826, c4: 11135.63, c5: 19470.38,
        w1: 14071, w2: 34939, w3: 222260, kfb: 9756, solzFrei: 20350, papBbgRV: 101400, papBbgKV: 69750,
        rvAn: 0.093, avAn: 0.013, kvBasis: 0.07, kvAn: 0.073, pv: 0.018, pvSachsen: 0.023, pvKinderlos: 0.006, pvAbschlag: 0.0025 },
      bbg2026: { rv: 8450, kv: 5812.5 }, bbg2027: { rv: 8850, kv: 6375 },
      kvz2026: 2.9, kvz2027: 2.9, uebergangBis: 2000,
      rente: { kvHalb: 0.073, pv: 0.036 }
    },
    // Pfändungsfreigrenzenbekanntmachung 2026 vom 19.3.2026 (BGBl. 2026 I Nr. 80, ausgegeben 26.3.2026; abgerufen 21.11.2026), gilt 1.7.2026 bis 30.6.2027: Grundfreibetrag 1.587,40 €,
    // Erhöhung für die erste unterhaltsberechtigte Person 597,42 €, für die zweite bis fünfte je 332,83 €, Höchstgrenze 4.866,30 € (§ 850c ZPO)
    // Zinsen, Dividenden, ETF-Ausschüttungen (Jahr): Grundsicherungsgeld bis 100 € im Kalenderjahr frei (§ 1 Abs. 1 Nr. 3 GrusiGV),
    // der Rest zählt als Einkommen (§ 11 SGB II). Wohngeld: Kapitalerträge gehören zum Jahreseinkommen (§ 14 WoGG i. V. m. § 20 EStG),
    // die App rechnet bis 2026 ohne Sparer-Pauschbetrag (ab 2027 bleibt er frei, R.wogg2027.sparerPausch). Vermögen: geförderte Altersvorsorge (Riester, Basisrente/Rürup, Betriebsrente)
    // zählt nicht (§ 12 Abs. 1 Satz 2 Nr. 3 SGB II, § 90 Abs. 2 Nr. 2 SGB XII, WoGVwV 21.37); Lebens- und Rentenversicherungen sind geschützt,
    // wenn sie der Altersvorsorge dienen (Einzelfall) -> nur „möglich“, wenn sie über die Grenze bringen.
    // Wohngeld: Kapitalerträge bis 100 € im Jahr bleiben außer Betracht (§ 14 Abs. 2 Nr. 15 WoGG)
    kap: { freiSGB2Jahr: 100, freiWGJahr: 100 },
    // Familienversicherung (§ 10 SGB V): Gesamteinkommen bis 1/7 der monatlichen Bezugsgröße (2026: 3.955 € -> 565 €, SVBezGrV 2026;
    // 2027: 4.130 € -> 590 € nach der SV-Rechengrößenverordnung 2027, siehe svrg2027), bei Minijob bis zur Minijob-Grenze. Kinder bis 18, ohne Arbeit bis 23,
    // in Schule, Ausbildung oder Studium bis 25, mit Behinderung ohne Altersgrenze.
    // Bezugsgröße 2026 und 2027 geprüft: docs/WERTE-2027.md, Zeile SV-Rechengrößen (abgerufen 03.12.2026)
    famvers: { bezug2026: 3955, bezug2027: 4130 },
    // Pfändungsfreigrenzen 1.7.2026 bis 30.6.2027: Pfändungsfreigrenzenbekanntmachung 2026, BGBl. 2026 I Nr. 80; belegt docs/quellen/geld-schulden.md (abgerufen 20.11.2026)
    pfaendung: { grund: 1587.4, erste: 597.42, weitere: 332.83, hoechst: 4866.3, gueltigBis: '2027-06-30' },
    // Arbeitslosengeld I (SGB III): 60 %, mit Kind 67 % des pauschalierten Nettos (§ 149); Beitragsbemessungsgrenze 2026: 8.450 € im Monat;
    // Netto grob 60-72 % des Bruttos, oben mindestens Brutto minus 20 % Sozialversicherungspauschale und Lohnsteuer Steuerklasse III (§ 153 SGB III); Dauer § 147 Abs. 2: [Monate versichert in 5 Jahren, Mindestalter, Monate Anspruch]
    // 2027 (bbg2027, RV-Grenze 8.850 €) nach der SV-Rechengrößenverordnung 2027 (svrg2027)
    alg: { nebenFrei: 165, sperrWochen: 12, satz: 0.6, satzKind: 0.67, bbg: 8450, bbg2027: 8850, netto: [0.6, 0.72], nettoKlein: 0.8, kleinBis: 2000, svPausch: 0.2, dauer: [[48, 58, 24], [36, 55, 18], [30, 50, 15], [24, 0, 12], [20, 0, 10], [16, 0, 8], [12, 0, 6]] },
    // Krankengeld (§ 47 SGB V): 70 % des Bruttos, höchstens 90 % des Nettos, bis zur Beitragsbemessungsgrenze 2026 (5.812,50 € im Monat);
    // davon gehen Beiträge zur Renten-, Arbeitslosen- und Pflegeversicherung ab (rund 12,5 %); höchstens 78 Wochen (§ 48 SGB V)
    // 2027 (bbg2027, KV-Grenze 6.375 €) nach der SV-Rechengrößenverordnung 2027 (svrg2027)
    krank: { satz: 0.7, nettoMax: 0.9, bbg: 5812.5, bbg2027: 6375, abzug: 0.125, wochen: 78 },
    // Pauschale für Versicherungen bei Einkommen, das kein Lohn ist (§ 6 Abs. 1 Nr. 1 GrusiGV)
    versPauschale: 30,
    // § 7 Abs. 3 und 5 AsylbLG (https://www.gesetze-im-internet.de/asylblg/__7.html, Abruf 03.12.2026): 25 % vom Lohn frei, 200 € Vermögen je Person
    asylblg: { vermFrei: 200, lohnFrei: 0.25 },
    // Elterngeld: bis 300 € frei beim Wohngeld (§ 10 Abs. 1 BEEG); bei Grundsicherung und Kinderzuschlag nur, wenn vor der Geburt Einkommen da war (§ 10 Abs. 5 BEEG)
    elterngeldFrei: 300,
    // Werkstatt für behinderte Menschen (WfbM) und Grundsicherung nach dem SGB XII:
    // § 82 Abs. 3 Satz 2 SGB XII: vom Werkstattlohn bleiben ein Achtel der Regelbedarfsstufe 1 und die Hälfte des Rests frei;
    // § 59 Abs. 2 SGB IX (https://www.gesetze-im-internet.de/sgb_9_2018/__59.html, Abruf 22.12.2026): Arbeitsförderungsgeld zählt nicht als Einkommen.
    // Es ist 52 €, solange Lohn und Arbeitsförderungsgeld zusammen 351 € nicht übersteigen, sonst die Differenz zu 351 € (§ 59 Abs. 1). Gefragt wird der
    // ausgezahlte Betrag (mit Arbeitsförderungsgeld): unter 351 € sind es 52 €, ab 351 € vorsichtig 0 € (Fable-Prüfung Paket 5, A7, Test [p5-wfbm]).
    // Bis 22.12.2026 zog SoLo immer 52 € ab (bei Werkstattlohn über 351 € Grundsicherung bis 52 € zu hoch). § 82 Abs. 3 Satz 1 SGB XII: sonst 30 % frei,
    // höchstens 50 % der Regelbedarfsstufe 1. Regelbedarfsstufe 1 auch bei den Eltern, Stufe 2 in einer besonderen Wohnform (Anlage zu § 28).
    wfbm: { afoeg: 52, afoegBis: 351, achtel: 1 / 8, rest: 0.5 }, gsaArbeit: { quote: 0.3, max: 0.5 },
    // Unsichere Teile ohne feste Zahl (die App rechnet sie nicht, sondern verbreitert den Bereich „möglich“):
    // Mittagessen in der Werkstatt (§ 42b Abs. 2 SGB XII), Wohnkosten bei den Eltern ohne Mietvertrag (§ 42a Abs. 3) oder im Wohnheim (§ 42a Abs. 5)
    offen: { essen: 90, elternKdu: 300, heimKdu: 700 },
    // Mittagessen in der Werkstatt je Arbeitstag: ein Dreißigstel des Sachbezugswerts Mittagessen (§ 42b Abs. 2 Satz 3 SGB XII i. V. m.
    // § 2 Abs. 1 Satz 2 Nr. 2 SvEV: 2026 Mittagessen 137 € -> 4,57 €; https://www.gesetze-im-internet.de/sgb_12/__42b.html, /svev/__2.html, Abruf 3.12.2026).
    // 2027 Mittagessen 141 € -> 4,70 €: Siebzehnte Verordnung zur Änderung der SvEV vom 26.10.2026, BGBl. 2026 I Nr. 324, ausgegeben 29.10.2026,
    // in Kraft 1.1.2027 (BR-Drs. 503/26, Zustimmung Bundesrat 16.10.2026); https://www.recht.bund.de/bgbl/1/2026/324/VO.html, Abruf 3.12.2026.
    // Jahre ohne verkündeten Wert (ab 2028): kein Betrag je Arbeitstag; die Schätzung bleibt offen.essen.
    essenTag: { 2026: 137 / 30, 2027: 141 / 30 },
    // Mehrbedarfe: Alleinerziehende § 21 Abs. 3 SGB II / § 30 Abs. 3 SGB XII; Merkzeichen G bei Rentenalter oder voller Erwerbsminderung § 30 Abs. 1 SGB XII (17 %)
    mehr: { ae36: 0.36, aeJeKind: 0.12, aeMax: 0.6, g: 0.17, teilhabe: 0.35, schwanger: 0.17, ernaehrung: 0.2,
      // Dezentrale Warmwasserbereitung (§ 21 Abs. 7 SGB II, § 30 Abs. 7 SGB XII): Anteil am Regelbedarf je Person
      ww: { erw: 0.023, kind14: 0.014, kind: 0.012, kind0: 0.008 } },
    // Pflegesachleistung (§ 36 SGB XI) und Tages-/Nachtpflege (§ 41 SGB XI) im Monat, seit 1.1.2025; Entlastungsbudget für Verhinderungs-
    // und Kurzzeitpflege seit 1.7.2025 (§ 42a SGB XI)
    pflegeSach: { 2: 796, 3: 1497, 4: 1859, 5: 2299 }, pflegeTages: { 2: 721, 3: 1357, 4: 1685, 5: 2085 }, entlastungsbudget: 3539,
    // Vollstationäre Pflege im Heim (§ 43 SGB XI): Pflegegrad 1 Zuschuss 131 €, Pflegegrad 2 bis 5 Leistungsbetrag im Monat; Leistungszuschlag
    // auf den pflegebedingten Eigenanteil (§ 43c SGB XI, Pflegegrad 2 bis 5): 15 % im ersten Jahr, 30 % nach 12, 50 % nach 24, 75 % nach 36 Monaten.
    // Besondere Wohnform der Eingliederungshilfe (§ 43a SGB XI): 15 % der Vergütung, höchstens 278 € im Monat (Pflegegrad 2 bis 5).
    // Quellen: BMG „Übersicht Leistungsbeträge 2026“ (Stand 04.11.2025) und BMG-Ratgeber „Vollstationäre Pflege im Heim“ (Stand 15.9.2026), Abruf 24.11.2026
    pflegeHeim: { 1: 131, 2: 805, 3: 1319, 4: 1855, 5: 2096 }, pflegeHeimZuschlag: [15, 30, 50, 75], pflege43a: { quote: 15, max: 278 },
    // Mehrbedarf 35 % für Menschen mit Behinderung bei Hilfe zur Schule, Ausbildung oder Teilhabe am Arbeitsleben:
    // § 21 Abs. 4 SGB II (erwerbsfähig), § 23 Nr. 2 SGB II (Sozialgeld ab 15), § 30 Abs. 4 SGB XII (ab 15, Eingliederungshilfe § 112 SGB IX)
    // Pflege-Pauschbetrag für unentgeltlich Pflegende (§ 33b Abs. 6 EStG): Pflegegrad 2: 600 €, 3: 1.100 €, 4 und 5 sowie Merkzeichen H: 1.800 €
    pflegePausch: { 2: 600, 3: 1100, 4: 1800, 5: 1800, H: 1800 },
    // Haushaltsbuch-Hinweise (nur für Texte): § 40 Abs. 2 SGB XI Pflegehilfsmittel zum Verbrauch bis 42 € im Monat (seit 1.1.2025);
    // § 35a EStG (20 %, höchstens 510 / 4.000 / 1.200 €), § 9a Satz 1 Nr. 1a EStG (1.230 €); § 1 VO zu § 90 Abs. 2 Nr. 9 SGB XII (500 € je überwiegend
    // unterhaltene Person). Quellen: gesetze-im-internet.de/sgb_11/__40.html, /estg/__35a.html, /estg/__9a.html, /bshg_88abs2dv_1988/__1.html, abgerufen 20.11.2026.
    pflegeHm: 42, schonUnterhalten: 500, steuer: { quote: 0.2, minijob: 510, hnd: 4000, handwerk: 1200, anPausch: 1230 },
    // Altersrente für schwerbehinderte Menschen (§ 37, § 236a SGB VI): abschlagsfrei ab 65 (ab Jahrgang 1964), frühestens 3 Jahre früher mit Abschlag
    // (höchstens 10,8 %); Jahrgänge 1952 bis 1963 nach der gleichen Staffel wie die Regelaltersgrenze, nur 2 Jahre früher; bis 1951: 63. Wartezeit 35 Jahre.
    srente: { frei: 65, frueher: 3, bis1951: 63, abschlag: 10.8 },
    // Elterngeld (§ 2 BEEG): 67 % des Nettos vor der Geburt (65 % ab 1.240 €, bis 100 % bei kleinem Einkommen), 300 bis 1.800 €;
    // ElterngeldPlus die Hälfte für doppelt so lange; Basiselterngeld 12 Monate, mit Partnermonaten oder alleinerziehend 14;
    // kein Anspruch über 175.000 € zu versteuerndem Einkommen der Eltern (Geburten ab 1.4.2025, § 1 Abs. 8 BEEG)
    // pausch: § 2c Abs. 1 Satz 1 BEEG: Einnahmen aus nichtselbstständiger Arbeit zählen, soweit sie „ein Zwölftel des Arbeitnehmer-Pauschbetrags“
    // übersteigen. Satz 4: „Maßgeblich ist der Arbeitnehmer-Pauschbetrag nach § 9a Satz 1 Nummer 1 Buchstabe a des Einkommensteuergesetzes in der
    // am 1. Januar des Kalenderjahres vor der Geburt des Kindes für dieses Jahr geltenden Fassung.“ § 9a Satz 1 Nr. 1 Buchst. a EStG: 1.230 €
    // (seit 1.1.2023). Richtlinien zum BEEG (BMBFSFJ, 07/2026, Nr. 2c.1.4.0, bmbfsfj.bund.de): „ein Zwölftel von 1.230 Euro ... monatlichen Betrag
    // von 102,50 Euro“, angewandt für Geburten ab 01.01.2025 (Geburten 2024: 1.200 €). SoLo rechnet nur laufende und baldige Geburten: 102,50 €. Quellen: gesetze-im-internet.de/beeg/__2c.html, /estg/__9a.html,
    // abgerufen 21.11.2026. ACHTUNG: Der Elterngeld-Schnellrechner des Bundes (familienportal.de) rechnet abweichend mit 1.000 € / 12 = 83,33 €
    // und zeigt deshalb bis etwa 13 € im Monat mehr (ohne Geschwisterbonus). SoLo rechnet bewusst nach dem Gesetz (Entscheidung David, 21.11.2026).
    // Die Tests erklären den Unterschied zum Schnellrechner genau aus diesen 19,17 € (test/referenz.js, egAbgleich).
    // Der Abzug gilt genauso für das Einkommen nach der Geburt (§ 2 Abs. 1 Satz 3).
    // Teilzeit nach der Geburt (§ 2 Abs. 3 BEEG): Prozentsatz nach Abs. 1/2 „des Unterschiedsbetrages“ der Einkommen vor und nach der Geburt;
    // „Als Einkommen aus Erwerbstätigkeit vor der Geburt ist dabei höchstens der Betrag von 2 770 Euro anzusetzen“ (deckel). Mindestens 300 € (§ 2 Abs. 4).
    // Mehrlingszuschlag (§ 2a Abs. 4 BEEG): „um je 300 Euro für das zweite und jedes weitere Kind“, auch neben dem Geschwisterbonus (mehrling).
    // ElterngeldPlus (§ 4a Abs. 2 BEEG): „höchstens die Hälfte des Basiselterngeldes, das der berechtigten Person zustünde, wenn sie während des
    // Elterngeldbezugs keine Einnahmen ... hätte“; dabei halbieren sich Mindestbetrag (§ 2 Abs. 4), Mindestbetrag des Geschwisterbonus und
    // Mehrlingszuschlag (§ 4a Abs. 2 Satz 3 Nr. 1–3). Quellen: gesetze-im-internet.de/beeg/__2.html, __2a.html, __4a.html, abgerufen 21.11.2026;
    // Familienportal (familienportal.de, FAQ „Wie viel Elterngeld kann ich bekommen?“, abgerufen 21.11.2026): „Als Netto-Einkommen vor der Geburt
    // werden maximal 2.770 Euro berücksichtigt“, ElterngeldPlus „mindestens 150 Euro“.
    // svPausch (Befund E2, 21.11.2026): Abzüge für Sozialabgaben beim Elterngeld-Netto pauschal 9 % (Kranken- und Pflegeversicherung) + 10 %
    // (Rentenversicherung) + 2 % (Arbeitsförderung) der Einnahmen, wenn Versicherungspflicht bestand; Minijob ohne Abzug; andere Regeln zur
    // Beitragsbemessung (z. B. Beitragsbemessungsgrenzen) bleiben außer Betracht (§ 2f Abs. 1 bis 3 BEEG,
    // https://www.gesetze-im-internet.de/beeg/__2f.html, Abruf 21.11.2026). Steuern nach § 2e BEEG (https://www.gesetze-im-internet.de/beeg/__2e.html,
    // Abruf 21.11.2026) mit der Steuerklasse aus der Zeit vor der Geburt; siehe egNettoAmtlich. (svPausch steht am Ende von eg.)
    eg: { pausch: 1230 / 12, bonus: 0.1, bonusMin: 75, min: 300, max: 1800, satz: 0.67, satzHoch: 0.65, grenzeUnten: 1000, grenzeOben: 1200, monate: 12, partner: 2, einkommenGrenze: 175000, deckel: 2770, mehrling: 300, svPausch: 0.09 + 0.10 + 0.02 },
    // Hilfe zur Pflege (§§ 61 ff., 85 SGB XII): Einkommensgrenze 2 × RS1 + Wohnkosten + 70 % RS1 je weiterer Person; Vermögen 10.000 € je Erwachsenem
    hzp: { grund: 2, familie: 0.7 },
    // Verbands-Funde 03.12.2026 (Caritas, Diakonie, VdK, SoVD, Lebenshilfe, bvkm; Fable). Wortlaut jeweils gesetze-im-internet.de, Abruf 03.12.2026:
    // Barbetrag im Heim mindestens 27 % der Regelbedarfsstufe 1 für Volljährige (§ 27b Abs. 3 Satz 2 Nr. 1 SGB XII), dazu Bekleidungspauschale (Abs. 4, Land)
    barbetragQuote: 0.27,
    // Pflegehilfsmittel: Zuzahlung 10 %, höchstens 25 € je Hilfsmittel, ab 18, nicht bei Verbrauchsmitteln (§ 40 Abs. 3 Satz 4 SGB XI);
    // Entscheidung binnen 3 Wochen (5 mit Pflegefachperson/Medizinischem Dienst), sonst Genehmigungsfiktion (§ 40 Abs. 7 SGB XI)
    pflegeHmZuzahl: { quote: 10, max: 25 },
    // Selbst genutztes Wohneigentum geschützt bis 140 m² (Haus) bzw. 130 m² (Wohnung), mehr als 4 Personen: +20 m² je weitere Person (§ 12 Abs. 1
    // Satz 2 Nr. 5 SGB II); in der Karenzzeit (1 Jahr ab erstem Leistungsmonat, § 22 Abs. 1 Satz 2 SGB II) gar nicht als Vermögen (§ 12 Abs. 1 Satz 3)
    sgb2Eigentum: { haus: 140, wohnung: 130, personen: 4, je: 20 },
    // Hinzuverdienstgrenze Erwerbsminderungsrente (§ 96a Abs. 1c SGB VI): volle EM 3/8 der 14fachen monatlichen Bezugsgröße (= 5,25fach),
    // teilweise EM mindestens 6/8 der 14fachen (= 10,5fach; individuell höher möglich). 2026: 20.763,75 € / 41.527,50 € (Bezugsgröße 3.955 €,
    // famvers.bezug2026); bestätigt durch DRV-Meldung „Erwerbsminderungsrente: Hinzuverdienstgrenzen, Arbeitserprobung“ vom 22.01.2026 (Abruf 03.12.2026)
    emHinzu: { voll: 14 * 3 / 8, teilMin: 14 * 6 / 8 },
    // Witwen-/Witwerrente (§ 97 SGB VI): Einkommen über dem 26,4fachen aktuellen Rentenwert (+5,6fach je waisenrentenberechtigtem Kind) wird zu
    // 40 % angerechnet; nicht solange der Rentenartfaktor 1,0 ist (Sterbevierteljahr, § 97 Abs. 1 Satz 2, § 67 Nr. 5 und 6 SGB VI). Beträge
    // 1.7.2026-30.6.2027 laut DRV-Meldung „Ab Juli können Hinterbliebene mehr hinzuverdienen“ vom 13.07.2026 (Abruf 03.12.2026). Antrag: § 115 Abs. 1 SGB VI
    witwenrente: { frei: 1122.53, kind: 238.11, quote: 40, gueltigBis: '2027-06-30' },
    // Blindenhilfe (§ 72 SGB XII): gleiche Einkommensgrenze wie Hilfe zur Pflege (§ 85); vom Einkommen über der Grenze
    // werden höchstens 40 % eingesetzt (§ 87 Abs. 1 Satz 3); Landesblindengeld wird voll angerechnet (§ 72 Abs. 1 Satz 2)
    blh: { einsatzUeber: 0.4 },
    // Landesblindengeld außerhalb Bayerns: für Erwachsene je nach Land 350 € (Schleswig-Holstein) bis 951,92 € (Nordrhein-Westfalen unter 60:
    // Höhe der Blindenhilfe, § 2 Abs. 1 GHBG NRW, https://recht.nrw.de/system/files/BH/4675-20951.htm), daher bis 952 € (gerundet).
    // Feste Beträge nur, wo belegt (Prüfung 26.11.2026, Einzelnachweise docs/rechtsmatrix/pflege.md, Abschnitt Landesblindengeld):
    // BW 410 € (§ 2 Abs. 1 BliHG BW; service-bw, Stand 19.10.2026), BE 761,54 € (§ 2 LPflGG Berlin: 80 % der Blindenhilfe),
    // HE 818,65 € (86 % der Blindenhilfe, BliGG Hessen), MV 430 € (§ 1 LBlGG M-V; Haushaltsbegleitgesetz 2026/2027 ändert es nicht),
    // NI 450 € (§ 2 Abs. 1 BlindGeldG Nds., geänd. durch Art. 10 G v. 13.12.2024, Nds. GVBl. 2024 Nr. 118), RP 410 € (§ 2 Abs. 1 LBlindenGG;
    // Flyer Kreis Mainz-Bingen Stand 1.7.2026), SN 380 € ab 14 Jahren (§ 2 Abs. 1 LBlindG Sachsen, Fassung ab 1.1.2023),
    // SH 350 € ab 1.4.2026 (Erhöhung um 25 € nach 325 € ab 4/2025; DBSV Stand 1.7.2026; die Landesseite mit 300 € ist von 3/2024 und veraltet).
    // Nach Vorgabe David 26.11.2026 (zwei unabhängige Fachseiten übereinstimmend; DBSV-Länderseiten Stand 1.7.2026 und betanet Stand 28.7.2026):
    // BB 443,03 € (§ 3 Abs. 1 LTeilhGG: 425 € + Rentenanpassung 1.7.2026; unter 18: 221,51 €), HB 559,73 € (unter 18: 279,87 €),
    // HH 724,99 € (alle Alter), SL 460 € seit 1/2026 (unter 18: 327 €; auch down-syndrom.org 29.1.2026), ST 479,96 € (unter 18: 333,32 €),
    // TH 472 € seit 1.7.2023 (alle Alter; ThürSinnbGG, 8. Änderungsgesetz; amtlich bestätigt durch FIM-Leistungsbeschreibung Thüringen).
    // Amtliche Fundstellen (Suche 12.12.2026, Fable-Rechtsprüfung F716–F749):
    //  BB: § 3 Abs. 1 LTeilhGG (https://bravors.brandenburg.de/gesetze/lteilhgg, Abruf 12.12.2026): 425 € / unter 18 212,50 €, jährlich zum 1.7.
    //      wie der aktuelle Rentenwert angepasst, erstmals 1.7.2026 -> 443,03 € / 221,51 € (Faktor 1,0424; Betrag selbst nur DBSV/betanet).
    //  HB: FIM-Leistung Bremen „Landespflegegeld für blinde und schwerstbehinderte Menschen“ (https://fimportal.de/api/v0/xzufi-services/S100003/
    //      S1000030000242380/de/pdf, freigegeben 29.06.2024, Abruf 12.12.2026, seitdem nicht mehr abrufbar, geprüft 25.12.2026): 517,61 € / unter 18 258,81 € (Stand 2024); mit den Rentenanpassungen
    //      2025 und 2026 ergeben sich die 559,73 € / 279,87 € von DBSV/betanet (Abweichung höchstens 1 Cent). 279,87 € nennt auch https://www.service.bremen.de/landespflegegeld-fuer-blinde-und-schwerstbehinderte-menschen-11443 (Auszug, Abruf 21.12.2026).
    //  ST: FIM-Leistung Sachsen-Anhalt „Blindengeld beantragen“ (https://fimportal.de/api/v0/xzufi-services/L100008/7292076/de/pdf, freigegeben
    //      30.05.2025, Abruf 12.12.2026, seitdem nicht mehr abrufbar, geprüft 25.12.2026; keine gleichwertige amtliche Seite gefunden): bis 460,44 € / unter 18 bis 319,76 € ab 1.7.2025. Für 1.7.2026 nennen DBSV/betanet 479,96 € / 333,32 €;
    //      eine bloße Hochrechnung 460,44 € × Faktor 1,0424 ergäbe gerundet 479,97 € (1 Cent mehr; Rundungsweise des Landes unbekannt). Kein amtlicher
    //      Beleg für 2026 gefunden, daher bleibt 479,96 € (Fachseiten, Vorgabe David 26.11.2026); Abweichung höchstens 1 Cent.
    //  HH, SL, SH: KEIN amtlicher Beleg des Betrags gefunden (hamburg.de „Blindengeld beantragen“ nennt nur das HmbBlinGG, Stand 11.12.2026;
    //      Landesrechtsportale SL/HH nicht abrufbar). SH: Landesseite 300 € (Stand 01.03.2024, veraltet); Landtag SH Drs. 20/2782 (11.12.2024):
    //      +25 € beschlossen; Plenarprotokoll 20/121 (18.06.2026): „zum 1. April dieses Jahres … erneut erhöht“ (ohne Betrag). Die 350 € sind damit
    //      plausibel (300 + 25 + 25), amtlich aber nicht belegt. Beträge bleiben nach Vorgabe David 26.11.2026 (zwei Fachseiten); Entscheidung offen.
    // Nur NW ohne festen Betrag (altersabhängig: unter 60 Höhe der Blindenhilfe, ab 60 473 €) -> Spanne.
    landBlind: { von: 350, bis: 952, land: { BW: 410, BE: 761.54, BB: 443.03, HB: 559.73, HH: 724.99, HE: 818.65, MV: 430, NI: 450, RP: 410, SL: 460, SN: 380, ST: 479.96, SH: 350, TH: 472 },
      // Kinder unter 18 (bhPerson „minder“), Nachprüfung Fable Nr. 7, 27.11.2026: DBSV-Länderseiten Stand 1.7.2026 und betanet Stand 28.7.2026
      // übereinstimmend; BW/RP 50 % (§ 2 BliHG BW, § 2 LBlindenGG RP), HE und NW = Blindenhilfe unter 18 (476,78 €, § 2 Abs. 1 GHBG NRW);
      // BE, HH, NI, TH zahlen unabhängig vom Alter den vollen Betrag. SN: unter 14 Jahren 75 % = 285 €, ab 14 voll 380 € (§ 2 Abs. 2 LBlindG).
      kind: { BW: 205, BE: 761.54, BB: 221.51, HB: 279.87, HH: 724.99, HE: 476.78, MV: 273.05, NI: 450, NW: 476.78, RP: 205, SL: 327, ST: 333.32, SH: 250, TH: 472 },
      kindSN: { unter: 285, ab: 380, alter: 14 },
      // NRW (§ 2 Abs. 1 GHBG, https://recht.nrw.de/system/files/BH/4675-20951.htm): unter 60 Höhe der Blindenhilfe, ab dem vollendeten 60. Lebensjahr 473 €
      nw: { ab60: 473, alter: 60 },
      stand: '11/2026' },
    // Blindenhilfe § 72 Abs. 1 SGB XII ab 1.7.2026 (angepasst wie die Renten); unter 18 die Hälfte (§ 72 Abs. 2)
    blhBetrag: { erw: 951.92, kind: 476.78, stand: '7/2026' },
    // Bayerisches Landespflegegeld (BayLPflGG): ab Pflegegrad 2, unabhängig vom Einkommen; ab dem Pflegegeldjahr 2026 500 € im Jahr (vorher 1.000 €)
    lpg: { betrag: 500, stand: '2026' },
    // Mutterschaftsgeld (§ 19 MuSchG, § 24i SGB V): Krankenkasse höchstens 13 € je Kalendertag, Arbeitgeber zahlt den Unterschied
    // zum bisherigen Netto (§ 20 MuSchG); nicht gesetzlich versicherte Arbeitnehmerinnen (auch Minijob, familienversichert):
    // Bundesamt für Soziale Sicherung einmalig höchstens 210 €. Schutzfrist 6 Wochen vor, 8 (bei Früh- oder Mehrlingsgeburt 12) nach der Geburt
    mutter: { tag: 13, bas: 210, vor: 6, nach: 8, nachLang: 12 },
    // Kinderkrankengeld (§ 45 SGB V): 90 % des Nettos, höchstens 70 % der Beitragsbemessungsgrenze KV je Kalendertag (2026: 5.812,50 / 30 × 0,7
    // = 135,63 €; 2027 hoechst2027 = 6.375 / 30 × 0,7 = 148,75 € nach der SV-Rechengrößenverordnung 2027, svrg2027); Arbeitstage je Kind und Elternteil:
    // 2026 befristet 15 (Alleinerziehende 30), höchstens 35 (70); ab 2027 wieder 10 (20), höchstens 25 (50)
    kkg: { 2026: { tage: 15, ae: 30, max: 35, maxAe: 70 }, 2027: { tage: 10, ae: 20, max: 25, maxAe: 50 }, satz: 90, hoechst: 135.63, hoechst2027: 148.75 },
    // Bayerisches Familiengeld (250 €, ab dem 3. Kind 300 € im Monat, 13. bis 36. Lebensmonat) und Krippengeld (bis 100 €, einkommensabhängig):
    // nur noch für Kinder, die bis 31.12.2024 geboren sind
    famgeld: { betrag: 250, ab3: 300, krippe: 100 },
    // Sächsisches Landeserziehungsgeld (§§ 1–3 SächsLErzGG, Fassung ab 1.1.2019, https://revosax.sachsen.de/vorschrift/5132-Saechsisches-Landeserziehungsgeldgesetz,
    // Abruf 25.11.2026; keine Aufhebung, auch nicht im Haushaltsbegleitgesetz 2025/2026, revosax.sachsen.de/vorschrift/21249): 150 / 200 / 300 € im Monat
    // (1. / 2. / ab 3. Kind), im 2. oder 3. Lebensjahr 5 bis 12 Monate, nur ohne staatlich geförderten Kita- oder Tagespflegeplatz,
    // höchstens 30 Stunden Arbeit in der Woche (Informationsblatt Landeshauptstadt Dresden 01/23), Einkommensgrenze (nicht ab dem 3. Kind)
    lerzg: { k1: 150, k2: 200, k3: 300 },
    // Wohnberechtigungsschein, Bundeswerte § 9 Abs. 2 WoFG (Untergrenze; die Länder legen eigene, meist höhere Grenzen fest)
    wbsBund: { ein: 12000, zwei: 18000, weitere: 4100, kind: 500 },
    // Landesgrenzen für den WBS (Jahres-Gesamteinkommen; geprüft 11/2026 an amtlichen Quellen, siehe docs/WBS-GRENZEN.md).
    // hoch: höchste Stufe (Faktor) für eingeschränkte/erhöhte Scheine; rund: Grenze auf volle 100 € aufrunden; plus1/plus2: Zuschlag
    // für Ein- und Zweipersonenhaushalte (Schleswig-Holstein). Ohne Eintrag: Bundeswerte als sichere Untergrenze (seit 12.12.2026 hat jedes Land einen Eintrag).
    //  BW: Erlass MLW 1.12.2025, Bezugsgröße 71.000 € - 15 % = 60.350 € für 1-2 Personen, +9.000 € ab der 3. Person
    //  BE: Bundeswerte +40 % (WBS 140); erhöhte Stufen WBS 160 (19.200 / 28.800 / 6.560 / 800 €, neue Sozialwohnungen ab Programmjahr 2015),
    //      WBS 180 und WBS 220 (berlin.de, Berliner Mietratgeber „Wohnberechtigungsschein“, Abruf 12.12.2026; WBS 160 bis 12.12.2026 nicht in der Liste)
    //  BB: § 22 BbgWoFG, Bekanntmachung MIL 6.6.2023 (Amtsblatt 28/2023), ab 1.1.2024; Kind +2.000 € (§ 22 Abs. 4)
    //  HB: Bundeswerte +10 % (uneingeschränkter Schein), eingeschränkt bis +60 % (Senatorin für Bau, Erläuterungen zum Antrag)
    //  HH: § 8 Abs. 2 HmbWoFG 12.000 / 18.000 €, + 4.100 € je weitere Person, + 1.000 € je Kind (nicht 500 € wie im Bund); +60 % im
    //      1. Förderweg = 19.200 / 28.800 / 6.560 / 1.600 €, 2. Förderweg +100 %, 3. Förderweg +140 %. Quellen (Abruf 12.12.2026):
    //      IFB Hamburg, Einkommensvoraussetzungen (Stand 01.07.2022, https://ifbhh.de/api/services/document/754, seitdem nicht mehr abrufbar, geprüft 25.12.2026): Basiswert 2 Erw. + 1 Ki.
    //      23.100 €; hamburg.de, BSW „Sozialwohnungen“: 1. Förderweg 19.200 / 28.800 €, „je weitere Person rund 8.100 €“ (= 6.560 + 1.600,
    //      weitere Person als Kind). Bis 12.12.2026 stand hier kind: 800 (Bundeswert 500 × 1,6; Fallbibliothek F628/F629).
    //  SL: § 9 Abs. 2 Nr. 1 WoFG SL (Saarländisches Wohnraumförderungsgesetz) 19.600 / 30.000 €, + 7.900 € je weitere Person, + 1.400 € je Kind
    //      laut Förderbank SIKB 06/2026 (nicht aus dem Gesetzestext): SIKB-Merkblätter Stand 06/2026 (https://www.sikb.de/sites/default/files/SIKB/Merkbl%C3%A4tter/Mietwohnungsbau_Kredit_2026_06.pdf
    //      und .../Besondere_Wohnformen_Zuschuss_2026_06.pdf, Abruf 12.12.2026; ältere Merkblätter 04/2025 und 08/2024: 19.500 / 29.900 / 7.800 / 1.300 €).
    //      Nur mittelbar belegt: Den Wortlaut des WoFG SL bzw. die Bekanntmachung der fortgeschriebenen Grenzen konnten wir nicht abrufen;
    //      die Förderbank des Landes gibt die Werte wieder. Höhere Stufen nicht belegt -> hoch: 0 (nie „eher nicht“).
    //      Bis 12.12.2026 ohne Eintrag (Bundeswerte; Fallbibliothek F690–F697).
    //  HE: § 5 HWoFG, ab 1.1.2026 (Hessisches Wirtschaftsministerium)
    //  MV: Einkommensgrenzenverordnung MV, 1. Förderweg (2. Förderweg 27.000 € allein), laut Hansestadt Rostock 7/2026
    //  NI: § 3 Abs. 2 NWoFG ab 1.3.2025 (Kind +3.750 €)
    //  NW: § 13 WFNG NRW mit Einkommenserlass Wohnen (MB.NRW 2025 Nr. 88, 2026 Nr. 82), Gruppe B bis +40 %
    //  RP: § 13 LWoFG, Bekanntmachung FM 12.12.2025, ab 1.1.2026, aufgerundet auf 100 €; „speziell“ bis +60 %
    //  SH: § 8 SHWoFG mit § 7 Abs. 2, § 9 Abs. 2 SHWoFG-DVO, Dynamisierung ab 1.1.2025, unverändert in Anlage 1 Einkommensgrenzen 2026
    //      (ab 6.1.2026, transparenz.schleswig-holstein.de, Abruf 12.12.2026; stand seitdem '6.1.2026'); 2./3. Förderweg +20 %/+40 %
    //  SN: Sächsische Einkommensgrenzen-Verordnung vom 2.12.2025, ab 1.1.2026: § 1 erste Grenze 20.520 / 30.780 / 7.011 / 855 €, § 2 zweite
    //      Grenze 23.640 / 35.460 / 8.077 / 985 € (https://revosax.sachsen.de/vorschrift_gesamt/21430/49103.html, Abruf 12.12.2026); höchste
    //      Stufe = zweite Grenze (hoch, seit 12.12.2026; vorher hoch: 0)
    //  ST: Bundeswerte (§ 9 WoFG), je nach Landesprogramm +20 %
    //  TH: § 10 ThürWoFG 14.400 / 21.600 / 5.000 / 1.000 €; Richtlinie bis +40 % laut Stadt Jena (Merkblatt WBS 06/2025, nicht aus Landesrecht belegt). Prüfung 12.12.2026: Thüringer Formular ThürBau III b
    //      (Fassung 2018) nennt +20 % nur für ThürModR-Mietwohnungen/ISSP Programmjahre 2018–2020; Stadt Jena, Merkblatt WBS (06/2025,
    //      https://service.jena.de/system/files/2025-06/Merkblatt.pdf) wendet 20.160 / 30.240 / 7.000 / 1.400 € an (= +40 %). Die App behält
    //      +40 % als höchste Stufe: das ist die vorsichtige Seite, weil „hoch“ nur die Schwelle für „eher nicht“ setzt (mit +20 % käme
    //      „eher nicht“ zu früh); die Stufe heißt „Förderrichtlinie“ und wird nicht zugesagt.
    wbsLand: {
      BW: { ein: 60350, zwei: 60350, weitere: 9000, kind: 0, hoch: 0, stand: '1.12.2025' },
      BE: { ein: 16800, zwei: 25200, weitere: 5740, kind: 700, hoch: 2.2 / 1.4, stand: '2026' },
      BB: { ein: 18500, zwei: 26000, weitere: 5800, kind: 2000, hoch: 0, stand: '1.1.2024' },
      HB: { ein: 13200, zwei: 19800, weitere: 4510, kind: 550, hoch: 1.6 / 1.1, stand: '2026' },
      HH: { ein: 19200, zwei: 28800, weitere: 6560, kind: 1600, hoch: 2.4 / 1.6, stand: '2026' },
      HE: { ein: 20146, zwei: 30565, weitere: 6948, kind: 924, hoch: 0, stand: '1.1.2026' },
      MV: { ein: 25800, zwei: 38700, weitere: 8800, kind: 1500, hoch: 27000 / 25800, stand: '7/2026' },
      NI: { ein: 21250, zwei: 28750, weitere: 3750, kind: 3750, hoch: 0, stand: '1.3.2025' },
      NW: { ein: 23540, zwei: 28350, weitere: 6530, kind: 860, hoch: 1.4, stand: '1.1.2025' },
      RP: { ein: 19998.91, zwei: 28665.10, weitere: 6666.31, kind: 1333.25, rund: 100, hoch: 1.6, stand: '1.1.2026' },
      SH: { ein: 19945.94, zwei: 29918.91, weitere: 6925.68, kind: 831.08, rund: 100, plus1: 3000, plus2: 2000, hoch: 1.4, stand: '6.1.2026' },
      SL: { ein: 19600, zwei: 30000, weitere: 7900, kind: 1400, hoch: 0, stand: '06/2026' },
      SN: { ein: 20520, zwei: 30780, weitere: 7011, kind: 855, hoch: 23640 / 20520, stand: '1.1.2026' },
      ST: { ein: 12000, zwei: 18000, weitere: 4100, kind: 500, hoch: 1.2, stand: '2026' },
      TH: { ein: 14400, zwei: 21600, weitere: 5000, kind: 1000, hoch: 1.4, stand: '2026' },
    },
    // WBS-Stufen je Land (gleiche Quellen wie wbsLand, docs/WBS-GRENZEN.md): [Name, Faktor auf die Landesgrenze oder eigene Werte].
    // Wohnungen werden für eine Stufe gefördert; wer eine niedrigere Stufe erfüllt, kommt auch an Wohnungen der höheren Stufen.
    wbsStufen: {
      BE: [['WBS 140', 1], ['WBS 160', 1.6 / 1.4], ['WBS 180', 1.8 / 1.4], ['WBS 220', 2.2 / 1.4]],
      HB: [['uneingeschränkter WBS', 1], ['eingeschränkter WBS', 1.6 / 1.1]],
      HH: [['1. Förderweg', 1], ['2. Förderweg', 2 / 1.6], ['3. Förderweg', 2.4 / 1.6]],
      MV: [['1. Förderweg', 1], ['2. Förderweg', { ein: 27000, zwei: 40500, weitere: 9200, kind: 1500 }]],
      NW: [['Einkommensgruppe A', 1], ['Einkommensgruppe B', 1.4]],
      RP: [['allgemeine Grenze', 1], ['erhöhte Grenze („speziell“)', 1.6]],
      SH: [['1. Förderweg', 1], ['2. Förderweg', 1.2], ['3. Förderweg', 1.4]],
      SN: [['erste Einkommensgrenze', 1], ['zweite Einkommensgrenze', { ein: 23640, zwei: 35460, weitere: 8077, kind: 985 }]],
      ST: [['allgemeine Grenze', 1], ['Landesprogramme', 1.2]],
      TH: [['allgemeine Grenze', 1], ['Förderrichtlinie', 1.4]]
    },
    // Freibetrag beim Wohngeld für eigene Einnahmen aus Erwerbstätigkeit jedes Kindes unter 25 Jahren, das Haushaltsmitglied ist:
    // höchstens 1.200 € im Jahr je Kind (§ 17 Nr. 4 WoGG, https://www.gesetze-im-internet.de/wogg/__17.html, Abruf 21.11.2026)
    wgKindFrei: 100,
    // Werbungskosten-Pauschbeträge im Jahr (§ 9a Satz 1 Nr. 1 und 3 EStG), beim Wohngeld vom Einkommen abgezogen (§ 14 Abs. 1 WoGG)
    wgWerbung: { lohn: 1230, rente: 102 },
    // Pauschalabzug beim Wohngeld (§ 16 WoGG) je Einkommensart: [kleinster, größter] üblicher Abzug
    // Unterhalt für die Person selbst (unt): steuerfrei (§ 14 Abs. 2 Nr. 19/20 WoGG) oder mit Realsplitting steuerpflichtig (§ 22 Nr. 1a EStG);
    // familienversichert ohne Beiträge -> 0 %, mit Steuer und eigener Kranken-/Pflegeversicherung -> 20 % (§ 16 Abs. 1 Nr. 1 und 2, Satz 2 WoGG)
    wgAbzug: { lohn: [0.1, 0.3], rente: [0.1, 0.2], kg: [0.1, 0.2], alg: [0, 0], eg: [0, 0], wfbm: [0, 0.1], unt: [0, 0.2], ohne: [0, 0] },
    // Wenn nur die Auszahlung bekannt ist: Rente netto ≈ 0,87 bis 0,88 × Brutto (nettoRente: KV 7,3 % + halber Zusatzbeitrag, PV 3,6 % bzw.
    // 4,2 % ohne Kinder), also 90 % (bzw. 80 %) Brutto ≈ 103 % (bzw. 91 %) der Auszahlung (§ 16 Abs. 1 WoGG) -> rente [-0,04, 0,09]. Bis 24.11.2026
    // stand hier [0, 0,06] (alte Annahme 0,89): die vorsichtige Schätzung war damit günstiger als mit eingegebenem Brutto (Vollprüfung B09).
    // Lohn netto 70-80 %
    // Unterhalt: der Zahlbetrag ist schon der volle Betrag (keine Abzüge vor der Auszahlung), daher wie wgAbzug.unt
    wgAbzugAuszahlung: { lohn: [0, 0.12], rente: [-0.04, 0.09], kg: [0, 0.06], alg: [0, 0], eg: [0, 0], wfbm: [0, 0.05], unt: [0, 0.2], ohne: [0, 0] },
    // Grundrentenfreibetrag (§ 82a SGB XII): bei 33 Jahren Grundrentenzeiten bleiben von der Rente 100 € und 30 % des Rests frei, höchstens 50 % der Regelbedarfsstufe 1
    grundrente: { sockel: 100, quote: 0.3, max: 0.5 },
    // Zusätzliche Altersvorsorge (Betriebsrente, Riester-Rente, private Rente), § 82 Abs. 4 SGB XII: 100 € frei und 30 % des Rests,
    // höchstens 50 % der Regelbedarfsstufe 1 (gilt für die Grundsicherung im Alter und bei Erwerbsminderung, nicht für das Grundsicherungsgeld)
    vorsorge: { sockel: 100, quote: 0.3, max: 0.5 },
    // Regelaltersgrenze (§ 235 SGB VI) in Monaten über 65, je Geburtsjahr 1947..1963; ab 1964: 67 Jahre
    rag: { 1947: 1, 1948: 2, 1949: 3, 1950: 4, 1951: 5, 1952: 6, 1953: 7, 1954: 8, 1955: 9, 1956: 10, 1957: 11, 1958: 12, 1959: 14, 1960: 16, 1961: 18, 1962: 20, 1963: 22 },
    // Unterhaltsvorschuss 2026 (§ 2 Abs. 1 und 2 UVG): Mindestunterhalt 486 / 558 / 653 € (Düsseldorfer Tabelle 1.1.2026) minus volles
    // Kindergeld 259 € (BMBFSFJ, Einlegeblatt Leistungen für Alleinerziehende, Stand Januar 2026). min12: § 1 Abs. 1a Nr. 2 UVG.
    // Eigenes Einkommen des Kindes nach der allgemeinbildenden Schule (§ 2 Abs. 4 UVG): abzüglich 1/12 des Arbeitnehmer-Pauschbetrags
    // (1.230 € / 12 = 102,50 €, § 9a EStG), in Ausbildung zusätzlich 100 € ausbildungsbedingter Aufwand, Rest zur Hälfte (familienportal.de, 11/2026)
    uvg: { bis5: 227, bis11: 299, bis17: 394, min12: 600, wk: 102.5, azubi: 100, haelfte: 0.5 },
    // Ab 1.1.2027: Mindestunterhalt 497 / 571 / 669 € (BGBl. 2026 I Nr. 376 vom 14.12.2026, § 1) minus Kindergeld 259 € (§ 2 Abs. 1, 2 UVG).
    // Ändert sich das Kindergeld (Schalter estr2027), zieht uvgSatz es mit ab.
    mindestunterhalt2027: { bis5: 497, bis11: 571, bis17: 669 },
    // Gezahlter Unterhalt (Höchstbeträge im Monat für das Wohngeld, § 18 WoGG: 3.000 € im Jahr je Kind oder sonstiger Person,
    // 6.000 € im Jahr für frühere oder dauernd getrennt lebende Ehe- oder Lebenspartner)
    uzWG: { kind: 250, ex: 500 },
    // Auto: im SGB II ist ein angemessenes Auto je erwerbsfähiger Person geschützt. Eine feste Grenze nennt das Gesetz nicht;
    // bis 2026 galt nach den Weisungen ein Wert bis 15.000 € als angemessen. Darüber prüft das Jobcenter -> nur „möglich“.
    autoPruefen: 15000,
    // BAföG (https://www.gesetze-im-internet.de/baf_g/, Abruf 21.11.2026): Freibeträge Elterneinkommen § 25 Abs. 1 und 3 (2.540 / 1.690 / 770 €);
    // § 25 Abs. 4: vom Einkommen über dem Freibetrag bleiben 50 % und je Kind mit Freibetrag weitere 5 % frei (anrechFrei, anrechFreiKind).
    // bedarfMax: höchster Bedarf ohne Kinderbetreuungszuschlag = 475 € Grundbedarf + 380 € Wohnen auswärts (§ 13 Abs. 1 Nr. 2, Abs. 2 Nr. 2)
    // + 185 € Kranken- und 48 € Pflegeversicherung freiwillig versichert (§ 13a Abs. 2) = 1.088 €. bafög.de nennt als Höchstsatz 992 €
    // (mit 102 + 35 € nach § 13a Abs. 1, Flyer und FAQ, Abruf 21.11.2026); 1.088 € ist die vorsichtige Seite (eher „möglich“ als „eher nicht“).
    // Vermögen § 29 Abs. 1 Nr. 1: 15.000 € bis zur Vollendung des 30. Lebensjahres, danach 45.000 €; § 30: nur der Betrag darüber,
    // geteilt durch die Monate des Bewilligungszeitraums (in der Regel 12 Monate, § 50 Abs. 3), mindert den Bedarf (bafög.de Beispiel „Stefan“).
    // § 29 Abs. 1 Nr. 2 und 3 BAföG (https://www.gesetze-im-internet.de/baf_g/__29.html, Abruf 21.11.2026): zusätzlich 2.300 € frei
    // für den Ehegatten oder Lebenspartner und für jedes Kind des Auszubildenden (vermJePerson). Ob der Partner verheiratet ist und die
    // Kinder eigene sind, fragt die App nicht: sie rechnet den Freibetrag mit (vorsichtige Seite, eher „möglich“ als „eher nicht“).
    // § 14b Abs. 1 BAföG (https://www.gesetze-im-internet.de/baf_g/__14b.html, Abruf 21.11.2026): Kinderbetreuungszuschlag 160 € je
    // eigenem Kind unter 14 im Haushalt erhöht den Bedarf (kindZuschlag; Alter unbekannt -> für jedes Kind, vorsichtige Seite).
    // § 51 Abs. 3 und 4 BAföG (https://www.gesetze-im-internet.de/baf_g/__51.html, Abruf 21.11.2026): auf volle Euro gerundet,
    // monatliche Beträge unter 10 € werden nicht gezahlt (minZahlung). „Eher nicht“ erst, wenn selbst ungerundet weniger als 9,50 € blieben.
    // Grobe Betragsschätzung (nur für ein Studium), alle Fundstellen https://www.gesetze-im-internet.de/baf_g/, Abruf 21.11.2026:
    // grund 475 € (§ 13 Abs. 1 Nr. 2), Wohnen bei den Eltern 59 € / nicht bei den Eltern 380 € (§ 13 Abs. 2), Kranken- und Pflegeversicherung
    // § 13a Abs. 1 und 3: 102 + 35 € (kvStud), Abs. 2 (u. a. ab 30, Abs. 3 Satz 4): 185 + 48 € (kvAb30); familienversichert 0 €.
    // Einkommen § 21 Abs. 1 und 2: Einkünfte (Lohn minus Arbeitnehmer-Pauschbetrag 1.230 €/Jahr, § 9a EStG) minus Steuer minus Sozialpauschale
    // 22,3 %, höchstens 17.200 €/Jahr (Abs. 2 Nr. 1). Eigenes Einkommen § 23 Abs. 1: 389 € frei (Bekanntmachung vom 18.11.2025,
    // BGBl. 2025 I Nr. 279, ab 1.1.2026, https://www.recht.bund.de/bgbl/1/2025/279/VO.html, Abruf 21.11.2026), dazu 850 € für den
    // Ehegatten oder Lebenspartner und 770 € je Kind. Einkommen des Ehegatten oder Lebenspartners: Freibetrag 1.690 € (§ 25 Abs. 1 Nr. 2),
    // vom Rest 50 % frei (§ 25 Abs. 4).
    bafoeg: { freiAllein: 1690, freiPaar: 2540, jeKind: 770, anrechFrei: 0.5, anrechFreiKind: 0.05, bedarfMax: 1088, bwzMonate: 12, vermBis29: 15000, vermAb30: 45000, vermJePerson: 2300, kindZuschlag: 160, minZahlung: 10,
      grund: 475, wohnEltern: 59, wohnAus: 380, kvStud: 137, kvAb30: 233, wkJahr: 1230, pausch: 0.223, pauschMaxJahr: 17200, freiEigen: 389, freiEigenPartner: 850 },
    // Pflegegeld § 37 SGB XI (PG 2–5) und Entlastungsbetrag § 45b SGB XI 2026: BMG-Übersicht Leistungsbeträge 2026 (Stand 04.11.2025), belegt docs/quellen/kindergeld-behinderung.md Nr. 6a und 6b (Stand 05.11.2026)
    pflege: { geld: { 2: 347, 3: 599, 4: 800, 5: 990 }, entlastung: 131 },
    // Pflegeneuordnungsgesetz (PNOG), Gesetzesbeschluss BR-Drs. 727/26 (https://dserver.bundestag.de/brd/2026/0727-26.pdf), Bundestag 11.12.2026,
    // Bundesrat 18.12.2026 (1071. Sitzung, TOP 50: kein Vermittlungsausschuss, https://www.bundesrat.de/bv.html?id=0727-26), abgerufen 19.12.2026.
    // In Kraft 01.01.2027 (Art. 15 Abs. 1). Noch NICHT verkündet: verkuendet erst mit BGBl.-Fundstelle auf true. Wirkt ab Rechendatum 2027 (pf27).
    // entl: Entlastungsbetrag bis 393 € je Kalendervierteljahr, Pflegegrad 2 bis 5 (§ 45b Abs. 1); Pflegegrad 1 nur bei Einstufung am 31.12.2026,
    // bis 30.06.2028 (§ 144 Abs. 8). ueberbrueckung/verh: Überbrückungsbetrag 3.539 € im Jahr, davon für Verhinderungspflege höchstens der Betrag je
    // Pflegegrad (§ 39 Abs. 1, § 39b). Pflegegrad 1 im Heim: kein Zuschuss mehr, außer er wurde 2026 bezogen (§ 43 Abs. 3 gestrichen, § 144 Abs. 7).
    // hmBisAlter: Pflegehilfsmittel zum Verbrauch nur bis zum 25. Geburtstag (§ 40 Abs. 1 Satz 4). pvKinderlos: Zuschlag 0,9 (§ 55 Abs. 3 Satz 1).
    // Punktgrenzen der Pflegegrade und Anlage 2: erweiterungen/pflege.js. geld28: Pflegegeld ab 01.01.2028 (Art. 2 Nr. 6a, Art. 15 Abs. 2).
    // Rentenbeiträge der Pflegeperson bei Altersrente nur bis zur Regelaltersgrenze (§ 44 Abs. 1 Satz 2): Text pflege.renteAlt27. Unverändert:
    // Pflegegeld 2027, Sachleistung, Tagespflege, Heim Pflegegrad 2–5, Umbau, Wohngruppenzuschlag; nächste Erhöhung 2029 (§ 30 Abs. 1).
    pnog2027: { verkuendet: false, beschlossen: true, drs: 'BR-Drs. 727/26', bundesrat: '18.12.2026', stand: '19.12.2026',
      entl: 393, verh: { 2: 1100, 3: 1650, 4: 2375, 5: 3000 }, hmBisAlter: 25, pvKinderlos: 0.009, geld28: { 2: 356, 3: 608, 4: 809, 5: 999 } },
    // Pflege-Startkachel „Welche Unterstützung gibt es?“. Beträge oben (pflege, pflegeSach, pflegeTages, entlastungsbudget, beh.verbrauch,
    // beh.wohnumfeld). Quelle: BMG, Online-Ratgeber Pflege „Verhinderungspflege“, „Pflege zu Hause“, „Weitere Leistungen und Angebote zur
    // Unterstützung im Alltag“ und „Pflege-Wohngemeinschaften“ (alle Stand 14.9.2026, abgerufen 20.11.2026); §§ 36–45b SGB XI.
    // wohngruppe: Wohngruppenzuschlag 224 € im Monat ab Pflegegrad 1 (§ 45f SGB XI, früher § 38a; BMG „Pflege-Wohngemeinschaften“, Stand 14.9.2026).
    // Familienentlastende Dienste: laut BMG Beispiel für anerkannte Angebote zur Unterstützung im Alltag (Entlastungsbetrag, § 45a/§ 45b);
    // Verhinderungspflege „kann auch stundenweise in Anspruch genommen werden“ (BMG „Verhinderungspflege“, Stand 14.9.2026).
    // Ohne festen Betrag: Kombination (anteilig, § 38), Hausnotruf (Zuschuss nach Hilfsmittelverzeichnis, § 40 Abs. 1), Pflegekurse (§ 45),
    // Pflegeberatung (§ 7a), Rentenbeiträge (§ 44, nach Pflegegrad und Leistungsart), Pflegezeit (PflegeZG, FPfZG).
    // Gilt seit 1.1.2025 (Beträge) bzw. 1.7.2025 (gemeinsamer Jahresbetrag); bis zur Prüfung am pruefenAb (oben).
    // Ab 2027: pnog2027 (oben).
    pflegeUnterst: { stand: '14.9.2026', abgerufen: '20.11.2026', quelle: 'Bundesministerium für Gesundheit, Online-Ratgeber Pflege; SGB XI', wohngruppe: 224 },
    // Menschen mit Behinderung. Quellen: § 33b Abs. 3 EStG (Pauschbeträge), § 32a EStG (Grundfreibetrag 2026),
    // ZBFS Bayern, Infoblatt Blindengeld (Stand 1.7.2026), § 40 SGB XI, § 61 SGB IX, § 208 SGB IX, Art. 11 BayWoFG
    beh: {
      pausch: { 20: 384, 30: 620, 40: 860, 50: 1140, 60: 1440, 70: 1780, 80: 2120, 90: 2460, 100: 2840, H: 7400 },
      grundfreibetrag: 12348,
      blind: { blind: 809, hoch: 242.7, kuerzBlind: 159.62, kuerzHoch: 159.62, stand: '7/2026' },
      verbrauch: 42, wohnumfeld: 4180,
      budgetProzent: 75, zusatzurlaub: 5
    },
    // Wohnberechtigungsschein Bayern: Art. 4 Abs. 1 BayWoBindG (seit 1.8.2024). In Gebieten mit erhöhtem Wohnungsbedarf darf die Gemeinde per
    // Verordnung höhere Grenzen bis zu den Höchstwerten nach Art. 11 Abs. 1 BayWoFG festlegen (Art. 4 Abs. 3 BayWoBindG); ob das bei dir gilt, weiß die App nicht.
    wbs: { ein: 17500, zwei: 27500, weitere: 5000, kind: 1300, maxEin: 28300, maxZwei: 43200, maxWeitere: 10700, maxKind: 3200, maxAbzug: 0.3,
      // Freibeträge für Schwerbehinderte nach dem Muster § 24 WoFG: 4.500 € (GdB 100 oder ab 80 mit Pflegegrad), 2.100 € (unter 80 mit Pflegegrad).
      // Gelten nur noch in den anderen Ländern (Landesrecht dort nicht einzeln geprüft); die App nutzt sie nur für „möglich“, nie für „wahrscheinlich“.
      schwerbFreiHoch: 4500, schwerbFreiPflege: 2100,
      // Bayern (Befunde WBS2, WBS4): Für den WBS gelten Art. 4 bis 7 BayWoFG entsprechend (Art. 4 Abs. 1 Satz 1 BayWoBindG,
      // https://www.gesetze-bayern.de/Content/Document/BayWoBindG-4, Abruf 21.11.2026). Art. 5 Abs. 2 BayWoFG
      // (https://www.gesetze-bayern.de/Content/Document/BayWoFG-5, Abruf 21.11.2026): 4.000 € je Person mit GdB ab 50 (byFreiGdb), ohne
      // Pflegegrad. Art. 5 Abs. 3: Unterhalt aufgrund gesetzlicher Unterhaltspflicht abziehbar, mit Titel, Bescheid oder notarieller
      // Vereinbarung der festgelegte Betrag, sonst höchstens 4.000 € je nicht zum Haushalt gehörende Person (byUntPerson; Kind) bzw. 6.000 €
      // für den früheren oder dauernd getrennt lebenden Ehegatten (byUntEx). Der Freibetrag 5.000 € für junge Ehepaare (Abs. 2 Nr. 2)
      // fehlt, weil die App Ehe und Ehejahre nicht kennt (Befund WBS3).
      byFreiGdb: 4000, byUntPerson: 4000, byUntEx: 6000 }
  };

  // Gilt ein Gesetz mit Schalter? Verkündet (mit BGBl.-Fundstelle) oder endgültig gebilligt (beschlossen + BR-Drucksache + Datum der Billigung im
  // Bundesrat). Ein bloßer Entwurf – auch einer mit nur einem dieser Felder – wirkt nie. Test [recht-geltend]
  const gilt = (s) => !!s && (s.verkuendet === true ? /^BGBl\. \d{4} I Nr\. \d+$/.test(s.fundstelle || '')
    : s.beschlossen === true && /^BR-Drs\. \d+\/\d\d$/.test(s.drs || '') && /^\d\d\.\d\d\.\d{4}$/.test(s.bundesrat || ''));
  // ---------------------------------------------------------------
  // Wohngeld (WoGG). Alle Parameter aus amtlichen Quellen, Stand Rechtslage 2026 (Dynamisierung vom 1.1.2025):
  //  - Höchstbeträge der Miete, Anlage 1 zu § 12 WoGG: Haushaltsgröße 1..5 je Mietenstufe I..VII, Mehrbetrag je weiteres Mitglied
  //  - Klimakomponente, § 12 Abs. 7 WoGG; Heizkostenkomponente (Gesamtbetrag), § 12 Abs. 6 WoGG
  //  - Formel § 19 Abs. 1 WoGG: Wohngeld = 1,15 × (M − (a + b·M + c·Y) × Y), Werte a, b, c: Anlage 2
  // Ab 2027 (BR-Drs. 738/26, siehe R.wogg2027): Höchstbeträge und Klimakomponente unverändert, jetzt beide in Anlage 1 (zu § 12 Abs. 1 WoGG n. F.);
  // keine Fortschreibung zum 1.1.2027 (§ 43 Abs. 11 WoGG n. F.); die geplante Kürzung der Heizkostenkomponente ist entfallen.
  // ---------------------------------------------------------------
  const HOECHST = { 1: [361, 437, 521, 608, 694, 82], 2: [408, 493, 587, 686, 782, 94], 3: [456, 551, 657, 766, 875, 106], 4: [511, 619, 737, 858, 982, 119],
    5: [562, 680, 809, 946, 1080, 129], 6: [615, 745, 887, 1035, 1183, 149], 7: [677, 820, 975, 1139, 1302, 163] };
  const KLIMA = [19.2, 24.8, 29.6, 34.4, 39.2], KLIMA_WEITER = 4.8;
  const HEIZ = [110.4, 142.6, 170.2, 197.8, 225.4], HEIZ_WEITER = 27.6;
  const WGF = [[0.04, 4.797e-4, 4.08e-5], [0.03, 3.571e-4, 3.04e-5], [0.02, 2.917e-4, 2.45e-5], [0.01, 2.163e-4, 1.76e-5], [0, 1.907e-4, 1.72e-5], [-0.01, 1.722e-4, 1.66e-5],
    [-0.02, 1.592e-4, 1.65e-5], [-0.03, 1.583e-4, 1.65e-5], [-0.04, 1.376e-4, 1.66e-5], [-0.06, 1.249e-4, 1.66e-5], [-0.09, 1.141e-4, 1.96e-5], [-0.12, 1.107e-4, 2.21e-5]];
  const wgIdx = (n) => Math.min(Math.max(Math.floor(n), 1), 12) - 1;
  // Höchstbetrag der Miete einschließlich Klimakomponente (Stufe 1..7, Haushaltsgröße n)
  function wgCap(stufe, n) {
    const row = HOECHST[stufe], k = Math.min(Math.max(Math.floor(n), 1), 12);
    return k <= 5 ? row[k - 1] + KLIMA[k - 1] : row[4] + (k - 5) * row[5] + KLIMA[4] + (k - 5) * KLIMA_WEITER;
  }
  function wgHeiz(n) {
    const k = Math.min(Math.max(Math.floor(n), 1), 12);
    return k <= 5 ? HEIZ[k - 1] : HEIZ[4] + (k - 5) * HEIZ_WEITER;
  }
  // Anzeige „Höchstbetrag der Miete“ (Wohngeld) unter dem Mietfeld und in der Einfachen Version. Rechnet nichts Neues:
  // wgCap/wgHeiz und dieselbe Näherung der Bruttokaltmiete wie wgMiete (Warmmiete minus Heizkosten, ohne Angabe minus Heizkostenkomponente).
  // o: { stufen: [1..7] (eine oder mehrere mögliche; leer = alle), n, warm, heiz, eigentum }
  // Rückgabe: { n, von, bis, sv, sb, heizKomp, klima, kalt, geschaetzt, vergleich }; vergleich: 'drunter' | 'drueber' | 'nah' | 'moeglich' | null
  function wgHoechst(o) {
    o = o || {};
    const n = Math.min(Math.max(Math.floor(Number(o.n)) || 1, 1), 12);
    let st = (Array.isArray(o.stufen) ? o.stufen : []).map(Number).filter((x) => Number.isInteger(x) && x >= 1 && x <= 7).sort((a, b) => a - b);
    if (!st.length) st = [1, 2, 3, 4, 5, 6, 7]; // keine oder ungültige Stufen: ganze Spanne
    const sv = st[0], sb = st[st.length - 1], von = wgCap(sv, n), bis = wgCap(sb, n), heizKomp = wgHeiz(n);
    const klima = n <= 5 ? KLIMA[n - 1] : KLIMA[4] + (n - 5) * KLIMA_WEITER;
    const warm = Number(o.warm) > 0 ? Number(o.warm) : 0;
    const heiz = Number(o.heiz) > 0 && Number(o.heiz) < warm ? Number(o.heiz) : 0; // wie derive(): nur gültig, wenn kleiner als die Warmmiete
    if (!warm || o.eigentum) return { n, von, bis, sv, sb, heizKomp, klima, kalt: null, geschaetzt: false, vergleich: null };
    const geschaetzt = !heiz, kalt = Math.max(0, warm - (heiz || heizKomp));
    let vergleich = kalt > bis ? 'drueber' : kalt <= von ? 'drunter' : 'moeglich';
    if (sv === sb && geschaetzt && Math.abs(kalt - von) <= 0.1 * von) vergleich = 'nah'; // ±10 % um die Grenze (Gestaltung, keine Rechtsregel)
    return { n, von, bis, sv, sb, heizKomp, klima, kalt, geschaetzt, vergleich };
  }
  // Höchstes anrechenbares Monatseinkommen Y (nach Pauschalabzug), bei dem bei Miete M noch Wohngeld > 0 bleibt
  // Wohngeld im Monat nach § 19 Abs. 1 WoGG
  // Anlage 3 WoGG (Fassung ab 1.1.2025): Liegen M oder Y unter diesen Werten, wird mit ihnen gerechnet
  const WG_MMIN = [54, 67, 79, 92, 103, 103, 115, 128, 140, 152, 187, 298], WG_YMIN = [396, 679, 906, 1132, 1358, 1585, 1811, 2037, 2264, 2490, 2717, 2943];
  function wgFormel(n, M, Y) { // anteil: was der Haushalt nach der Formel selbst von der Miete trägt
    const [a, b, c] = WGF[wgIdx(n)];
    M = Math.max(M, WG_MMIN[wgIdx(n)]); Y = Math.max(Y, WG_YMIN[wgIdx(n)]);
    const anteil = (a + b * M + c * Y) * Y;
    return { M, Y, anteil, betrag: 1.15 * (M - anteil) };
  }
  function wgBetrag(n, M, Y) { return wgFormel(n, M, Y).betrag; }
  // Grenze bei 9,50 € ungerundetem Wohngeld: Unter 10 € im Monat gibt es kein Wohngeld (§ 21 Nr. 1 WoGG,
  // https://www.gesetze-im-internet.de/wogg/__21.html), gerundet wird kaufmännisch auf volle Euro (Anlage 3 Nr. 3 WoGG,
  // https://www.gesetze-im-internet.de/wogg/anlage_3.html; beides Abruf 21.11.2026). Abgleich: Einkommensgrenzen der Stadt München 2025
  // (Stufe VII, 1-6 Personen: 1.619 / 2.181 / 2.717 / 3.671 / 4.200 / 4.717 €) treffen genau.
  const WG_MIN_ROH = 9.5;
  // Sicher erst ab 10 € ungerundet: Der amtliche Wohngeldrechner (BMWSB) zeigt bei ungerundet 9,50 bis 9,99 € (SoLo-Rechnung) mal 0 €, mal 10 €
  // (Großer Abgleich, test/amtlich-gross-wggrenz.json, Commit 2c7dbf6 vom 12.12.2026; Einzelheiten in erweiterungen/bescheid-wg.js, betrag()).
  // Deshalb dort höchstens „möglich“ (Text wohngeld.vielleicht: Grenzbereich), keine Schätzung „etwa 10 €“ und in wgVorsichtig 0 €.
  // Die Tabelle der Einkommensgrenzen (limits) und die obere Grenze hi bleiben bei 9,50 € (Gesetz, Münchner Werte); die untere angezeigte
  // Grenze lo („wahrscheinlich bis“) folgt der Einstufung (10 €).
  const WG_SICHER_ROH = 10;
  // Wohngeldreform 2027: gilt ab Rechendatum 01.01.2027, wenn das Gesetz gilt (R.wogg2027, Funktion gilt)
  const wg27 = (heute) => Number(heute) >= 2027 && gilt(R.wogg2027);
  // Kleinster Betrag: roh = Grenze für „möglich“ (gerundet 10 € bzw. ab 2027 15 €), sicher = ungerundet mindestens 10 € bzw. 15 €
  // (§ 21 Nr. 1 WoGG; ab 2027 § 21 Abs. 1 Nr. 1 WoGG n. F.: „weniger als 15 Euro monatlich“)
  const wgMin = (heute) => (wg27(heute) ? { roh: R.wogg2027.minWohngeld - 0.5, sicher: R.wogg2027.minWohngeld } : { roh: WG_MIN_ROH, sicher: WG_SICHER_ROH });
  // Vermögen, ab dem es in der Regel kein Wohngeld gibt (siehe R.wohngeld.vermoegenErste; ab 2027 höchstens 120.000 € für den ganzen Haushalt)
  function wgVermGrenze(n, heute) {
    const g = R.wohngeld.vermoegenErste + R.wohngeld.vermoegenJeWeitere * (n - 1);
    return wg27(heute) ? Math.min(g, R.wogg2027.vermMax) : g;
  }
  function wgYmax(n, M, minRoh) {
    const [a, b, c] = WGF[wgIdx(n)];
    const p = a + b * M;
    return (-p + Math.sqrt(p * p + 4 * c * (M - (minRoh || WG_MIN_ROH) / 1.15))) / (2 * c);
  }
  // § 19 Abs. 3 WoGG (https://www.gesetze-im-internet.de/wogg/__19.html, Abruf 21.11.2026): Bei mehr als 12 Haushaltsmitgliedern erhöht sich
  // das für 12 berechnete (gerundete) Wohngeld je weiteres Mitglied um 65 €, höchstens bis zur zu berücksichtigenden Miete.
  // Beispiel BMWSB-Hinweise vom 02.12.2024 zu Nr. 19.31 WoGVwV: 14 Personen, Stufe III, Miete 1.600 €, Y 4.688,25 € -> 1.205 + 2 × 65 = 1.335 €.
  const WG_MEHR_UEBER12 = 65;
  function wgUeber12(n, wg, M) {
    const k = Math.floor(n) - 12;
    return k > 0 && wg > 0 ? Math.min(wg + WG_MEHR_UEBER12 * k, M) : wg;
  }
  // Wohngeld nach dem Vergleich mit dem kleinsten Betrag: über 12 Personen der Mehrbetrag; ab 2027 nie höher als die zu berücksichtigende Miete
  // (§ 19 Abs. 4 WoGG n. F., für jede Haushaltsgröße)
  function wgEnde(n, wg, M, heute) { const w = wgUeber12(n, wg, M); return wg27(heute) ? Math.min(w, M) : w; }
  // Die Miete M, mit der Wohngeld rechnet: Bruttokaltmiete (bis zur Höchstmiete) plus Heizkostenkomponente.
  // Die Warmmiete dient als Näherung: Wohngeld ersetzt die Heizkosten durch die Pauschale.
  // factor < 1 rechnet vorsichtig. Ohne Mietangabe gilt die Höchstmiete.
  // heizIst: angegebene Heizkosten; ohne Angabe wird die Heizkostenkomponente als Näherung abgezogen
  function wgMiete(stufe, n, warm, factor, heizIst) {
    const heiz = wgHeiz(n), cap = wgCap(stufe, n);
    if (!(warm > 0)) return cap + heiz;
    const kalt = Math.max(0, warm - (heizIst > 0 && heizIst < warm ? heizIst : heiz));
    return Math.min(factor * kalt, cap) + heiz;
  }
  // Brutto-Einkommensgrenzen bei Höchstmiete: [bei 10 % pauschalem Abzug, bei 30 % pauschalem Abzug]
  function limits(stufe, n) {
    const y = wgYmax(n, wgCap(stufe, n) + wgHeiz(n));
    return [y / 0.9, y / 0.7];
  }
  const WG = {};
  for (let st = 1; st <= 7; st++) { WG[st] = []; for (let n = 1; n <= 12; n++) WG[st].push(limits(st, n)); }

  // Leer (nicht ausgefüllt) ist etwas anderes als 0: ein leeres Feld darf kein „wahrscheinlich“ ergeben
  const blank = (v) => v === '' || v == null;
  function num(v) {
    const x = parseFloat(String(v == null ? '' : v).replace(',', '.'));
    return isFinite(x) && x > 0 ? x : 0;
  }

  // Beträge sind Zahlen, keine Texte: { eur: 1674 }. Die Anzeige formatiert sie je Sprache (format.js).
  const eur = (x) => ({ eur: Math.round(x) });
  // Rechenweg (src/rechenweg.js): Zu einem angezeigten Betrag (dem eur-Objekt selbst) merkt sich der Kern, mit welchen Zwischenwerten er entstanden ist. Kein Einfluss auf Ergebnis,
  // Texte oder Speicherstände (WeakMap, nicht im Ergebnis sichtbar); die Werte werden erst beim Nachfragen zusammengestellt. Test [rechenweg]
  const WERTE = new WeakMap();
  const mitWeg = (e, f) => { WERTE.set(e, f); return e; };
  const rechenwerte = (e) => { const f = e && typeof e === 'object' ? WERTE.get(e) : null; return f ? f() : null; };
  // Betrag mit Cent, wenn nötig (z. B. 242,70 €); die Anzeige blendet Nullcent aus
  const eur2 = (x) => ({ eur: Math.round(x * 100) / 100 });
  function roman(n) { return ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][n] || String(n); }

  // Ergebnis: level = ja | vielleicht | nein | na, hl = Schlüssel der Überschrift (h.*),
  // tx = Liste aus [Schlüssel, Parameter] (t.*), die hintereinander angezeigt werden.
  const mk = (id, level, hl, tx) => ({ id, level, hl, tx });

  // ---------------------------------------------------------------
  // Netto aus Brutto (Lohn): Lohnsteuer nach dem amtlichen Programmablaufplan 2026 (BMF-Schreiben vom 12.11.2025,
  // Anlage 1, endgültig) für den Monatslohn, gesetzlich versichert, ohne Versorgungsbezüge und Einmalzahlungen.
  // Dazu die Arbeitnehmeranteile zur Sozialversicherung (Minijob, Übergangsbereich nach § 20 Abs. 2a SGB IV, normal).
  // Rundungen wie im Programmablaufplan (abrunden bzw. aufrunden auf Cent oder Euro); geprüft gegen eine
  // unabhängige Umsetzung des Programmablaufplans (test/test-netto.js).
  // ---------------------------------------------------------------
  const ab2 = (x) => Math.floor(x * 100 + 1e-7) / 100; // auf Cent abrunden
  const ab0 = (x) => Math.floor(x + 1e-9); // auf Euro abrunden
  const auf0 = (x) => Math.ceil(x - 1e-9); // auf Euro aufrunden
  const ab6 = (x) => Math.floor(x * 1e6 + 1e-4) / 1e6;
  // Pflegereform (R.pnog2027) ab Rechendatum 01.01.2027, nur wenn sie gilt; ohne Angabe zählt der heutige Tag
  const jetztJahr = () => { const d = new Date(); return d.getFullYear() + d.getMonth() / 12; };
  const pf27 = (heute) => Number(heute == null ? jetztJahr() : heute) >= 2027 && gilt(R.pnog2027);
  // Pflegewerte für den Rechentag: Pflegegeld (ab 2028 neu), Entlastungsbetrag (Betrag, Einheit, ab welchem Pflegegrad)
  function pflegeWerte(heute) {
    const h = heute == null ? jetztJahr() : Number(heute), N = R.pnog2027, neu = pf27(h);
    return { neu, geld: neu && h >= 2028 ? N.geld28 : R.pflege.geld, entl: neu ? N.entl : R.pflege.entlastung, entlEinheit: neu ? 'quartal' : 'monat', entlAb: neu && h >= 2028.5 ? 2 : 1 }; // Pflegegrad 1: nur Bestand, bis 30.06.2028 (§ 144 Abs. 8)
  }
  // Werte der SV-Rechengrößenverordnung 2027 erst ab 2027 UND nur, wenn sie gilt (R.svrg2027)
  const sv27 = (heute) => heute >= 2027 && gilt(R.svrg2027);
  // Unterhaltsvorschuss je Kind: ab 2027 neuer Mindestunterhalt minus Kindergeld für ein erstes Kind (§ 2 UVG)
  function uvgSatz(heute) {
    if (!(Number(heute) >= 2027)) return R.uvg;
    const m = R.mindestunterhalt2027, k = kindergeldFuer(heute);
    return { bis5: m.bis5 - k, bis11: m.bis11 - k, bis17: m.bis17 - k };
  }
  // Werte des Einkommensteuerreformgesetzes 2027 (Kindergeld, Grundfreibetrag) erst ab 2027 UND nur, wenn es gilt (R.estr2027)
  const est27 = (heute) => Number(heute) >= 2027 && gilt(R.estr2027);
  // Kindergeld je Kind im Monat (§ 66 Abs. 1 EStG) für das Jahr heute (Standard: jetzt); Grundfreibetrag (§ 32a Abs. 1 EStG) für Hinweistexte
  function kindergeldFuer(heute) { return est27(heute == null ? new Date().getFullYear() + new Date().getMonth() / 12 : heute) ? R.estr2027.kindergeld : R.kindergeld; }
  // Kinderzuschlag, Höchstbetrag je Kind im Monat (§ 6a Abs. 2 BKGG; Zahlen und Quelle bei R.kiz). Ändert er sich, gilt das auch im laufenden Bewilligungszeitraum (§ 6a Abs. 7 BKGG)
  function kizMax(heute) {
    const h = heute == null ? jetztJahr() : Number(heute), N = R.kiz.ab2027; if (!(h >= 2027)) return R.kiz.max;
    return Math.max(R.kiz.max, Math.round(((N.existenz - N.but) / 12 - kindergeldFuer(h) + N.sofort) * 100) / 100);
  }
  function gfbFuer(heute) { return est27(heute == null ? new Date().getFullYear() + new Date().getMonth() / 12 : heute) ? R.estr2027.gfb : R.beh.grundfreibetrag; }
  // Einkommensgrenze der Familienversicherung (1/7 der Bezugsgröße, § 10 Abs. 1 Nr. 5 SGB V) für das Jahr heute (Standard: jetzt); 2027 nur nach Verkündung (sv27).
  // Die Karte „Kostenlose Familienversicherung“ ist entfernt (Entscheidung David, 20.11.2026); die Grenze nutzt noch „Ich ziehe aus“ (src/ausziehen.js).
  function famversGrenze(heute) {
    const hj = heute ? Number(heute) : (new Date().getFullYear() + new Date().getMonth() / 12);
    return Math.round((sv27(hj) ? R.famvers.bezug2027 : R.famvers.bezug2026) / 7);
  }
  function lohnParam(heute) {
    const L = R.lohn, j27 = heute >= 2027, s27 = sv27(heute);
    return { ...L.pap2026, bbgRV: s27 ? L.bbg2027.rv : L.bbg2026.rv, bbgKV: s27 ? L.bbg2027.kv : L.bbg2026.kv, kvz: j27 ? L.kvz2027 : L.kvz2026,
      // Kinderlosen-Zuschlag Pflegeversicherung ab 2027: 0,9 statt 0,6 (§ 55 Abs. 3 Satz 1 SGB XI n. F., R.pnog2027); die Lohnsteuer bleibt beim
      // Programmablaufplan 2026 (pvKinderlosPap)
      pvKinderlos: pf27(heute) ? R.pnog2027.pvKinderlos : L.pap2026.pvKinderlos, pvKinderlosPap: L.pap2026.pvKinderlos,
      minijob: j27 ? R.minijob2027 : R.minijob, uebergang: L.uebergangBis };
  }
  // Einkommensteuertarif § 32a EStG wie UPTAB26 (X = zu versteuerndes Einkommen, bei Steuerklasse III halbiert)
  function tarif(X, P) {
    let st;
    if (X < P.gfb + 1) st = 0;
    else if (X < P.z2) { const y = ab6((X - P.gfb) / 10000); st = ab0((y * P.a2 + 1400) * y); }
    else if (X < P.z3) { const y = ab6((X - (P.z2 - 1)) / 10000); st = ab0((y * P.a3 + 2397) * y + P.c3); }
    else if (X < P.z4) st = ab0(X * 0.42 - P.c4);
    else st = ab0(X * 0.45 - P.c5);
    return st;
  }
  // Steuerklasse V und VI (MST5_6)
  function st56(ZZX, P) {
    const up = (ZX) => {
      const st1 = tarif(ab0(ZX * 1.25), P), st2 = tarif(ab0(ZX * 0.75), P);
      return Math.max(ab0(ZX * 0.14), (st1 - st2) * 2);
    };
    if (ZZX > P.w2) {
      let st = up(P.w2);
      if (ZZX > P.w3) { st = ab0(st + (P.w3 - P.w2) * 0.42); st = ab0(st + (ZZX - P.w3) * 0.45); }
      else st = ab0(st + (ZZX - P.w2) * 0.42);
      return st;
    }
    let st = up(ZZX);
    if (ZZX > P.w1) { const vergl = st; const hoch = ab0(up(P.w1) + (ZZX - P.w1) * 0.42); st = Math.min(hoch, vergl); }
    return st;
  }
  // o: { stkl 1-6, kinder (Zahl der Kinderfreibeträge, nur für Soli und Kirchensteuer), kinderlos (Zuschlag Pflege),
  //      pva (Abschläge Pflege ab dem 2. Kind unter 25, 0-4), sachsen, kirche (Satz 0, 0.08 oder 0.09), heute }
  function lohnsteuerMonat(brutto, o) {
    const P = lohnParam(o.heute || 2026);
    const stkl = [1, 2, 3, 4, 5, 6].indexOf(o.stkl) >= 0 ? o.stkl : 1;
    const ZRE4J = ab2(brutto * 12);
    const kvSatz = P.kvBasis + (o.kvz != null ? o.kvz : P.kvz) / 100 / 2;
    let pvSatz = o.sachsen ? P.pvSachsen : P.pv;
    pvSatz = o.kinderlos ? pvSatz + P.pvKinderlosPap : pvSatz - Math.min(4, Math.max(0, o.pva | 0)) * P.pvAbschlag;
    // Vorsorgepauschale (UPEVP, MVSPKVPV, MVSPHB) mit den Grenzen des Programmablaufplans
    const vspr = ab2(Math.min(ZRE4J, P.papBbgRV) * P.rvAn);
    const vspkvpv = ab2(Math.min(ZRE4J, P.papBbgKV) * (kvSatz + pvSatz));
    let vsp = auf0(vspkvpv + vspr);
    if (stkl !== 6) {
      const vsphb = Math.min(1900, ab2(ab2(P.avAn * Math.min(ZRE4J, P.papBbgRV)) + vspkvpv));
      vsp = Math.max(vsp, auf0(vspr + vsphb));
    }
    // Tabellenfreibeträge (MZTABFB)
    let anp = 0;
    if (stkl < 6 && ZRE4J > 0) anp = ZRE4J < 1230 ? auf0(ZRE4J) : 1230;
    const sap = stkl < 6 ? 36 : 0, efa = stkl === 2 ? 4260 : 0, kztab = stkl === 3 ? 2 : 1;
    const kfbJe = stkl === 4 ? P.kfb / 2 : stkl <= 3 ? P.kfb : 0;
    const jahresSteuer = (ztabfb) => {
      let zve = ZRE4J - ztabfb - vsp;
      if (zve < 1) zve = 0;
      const X = ab0(zve / kztab);
      return stkl < 5 ? tarif(X, P) * kztab : st56(X, P);
    };
    const ztabfb = ab2(efa + anp + sap);
    const lstJahr = jahresSteuer(ztabfb);
    const lst = ab0(lstJahr * 100 / 12) / 100;
    // Solidaritätszuschlag und Kirchensteuer mit Kinderfreibeträgen (MSOLZ)
    const kinder = Math.max(0, Number(o.kinder) || 0);
    const jbmg = kinder > 0 ? jahresSteuer(ab2(ztabfb + ab0(kinder * kfbJe))) : lstJahr;
    let soli = 0;
    const frei = P.solzFrei * kztab;
    if (jbmg > frei) {
      const solzj = Math.min(ab2(jbmg * 5.5 / 100), ab2((jbmg - frei) * 11.9 / 100));
      soli = ab0(ab0(solzj * 100) / 12) / 100;
    }
    const kist = o.kirche ? Math.round(ab0(jbmg * 100 / 12) / 100 * o.kirche * 100) / 100 : 0;
    return { lst, soli, kist };
  }
  // Arbeitnehmeranteile Sozialversicherung im Monat
  function svMonat(brutto, o) {
    const P = lohnParam(o.heute || 2026);
    if (brutto <= P.minijob) return 0; // Minijob: wie bisher in der App ohne Abzüge (Befreiung von der Rentenversicherung häufig)
    const kvSatz = P.kvAn + (o.kvz != null ? o.kvz : P.kvz) / 100 / 2;
    let pvSatz = o.sachsen ? P.pvSachsen : P.pv;
    pvSatz = o.kinderlos ? pvSatz + P.pvKinderlos : pvSatz - Math.min(4, Math.max(0, o.pva | 0)) * P.pvAbschlag;
    // Übergangsbereich: reduzierte beitragspflichtige Einnahme für den Arbeitnehmeranteil (§ 20 Abs. 2a Satz 6 SGB IV)
    // o.ohneUebergang: Auszubildende (§ 20 Abs. 2a letzter Satz SGB IV: der Übergangsbereich gilt nicht für zur Berufsausbildung Beschäftigte)
    const be = brutto <= P.uebergang && !o.ohneUebergang ? P.uebergang / (P.uebergang - P.minijob) * (brutto - P.minijob) : brutto;
    const rvav = Math.min(be, P.bbgRV) * (P.rvAn + P.avAn), kvpv = Math.min(be, P.bbgKV) * (kvSatz + pvSatz);
    return Math.round((rvav + kvpv) * 100) / 100;
  }
  function nettoLohn(brutto, o) {
    o = o || {};
    brutto = Math.max(0, Number(brutto) || 0);
    if (!brutto) return { netto: 0, lst: 0, soli: 0, kist: 0, sv: 0 };
    const P = lohnParam(o.heute || 2026);
    // Minijob: Lohnsteuer zahlt in der Regel der Arbeitgeber pauschal (§ 40a EStG)
    const t = brutto <= P.minijob ? { lst: 0, soli: 0, kist: 0 } : lohnsteuerMonat(brutto, o);
    const sv = svMonat(brutto, o);
    return { netto: Math.round((brutto - t.lst - t.soli - t.kist - sv) * 100) / 100, lst: t.lst, soli: t.soli, kist: t.kist, sv };
  }
  // Rente netto: Kranken- und Pflegeversicherung der Rentnerinnen und Rentner (§ 247 SGB V, § 59 und § 55 SGB XI), bis zur Beitragsbemessungsgrenze KV.
  // o.kinder = Kinder im Haushalt (Näherung für Kinder unter 25); o.kinderlos = mit Zuschlag 0,6 (§ 55 Abs. 3 SGB XI). Ohne Steuer.
  function nettoRente(brutto, o) {
    o = o || {};
    brutto = Math.max(0, Number(brutto) || 0);
    const P = lohnParam(o.heute || 2026), RR = R.lohn.rente;
    const pvR = o.kinderlos ? RR.pv + P.pvKinderlos : RR.pv - P.pvAbschlag * Math.min(4, Math.max(0, (o.kinder | 0) - 1));
    const satz = RR.kvHalb + (o.kvz != null ? o.kvz : P.kvz) / 200 + pvR;
    return Math.round((brutto - Math.min(brutto, P.bbgKV) * satz) * 100) / 100;
  }
  // Umgekehrt: Brutto zu einer Rente netto (auf 1 € genau). Ohne Kinder im Haushalt mit Kinderlosen-Zuschlag (vorsichtig: eher höheres Brutto).
  function bruttoAusNettoRente(netto, o) {
    netto = Math.max(0, Number(netto) || 0);
    if (!netto) return 0;
    o = Object.assign({}, o, { kinderlos: !((o && o.kinder) > 0) });
    let lo = netto, hi = netto * 1.5 + 500;
    for (let i = 0; i < 40 && hi - lo > 0.5; i++) { const m = (lo + hi) / 2; if (nettoRente(m, o) < netto) lo = m; else hi = m; }
    return Math.round(hi);
  }
  // Umgekehrt: Brutto zu einem Netto (Halbierung, auf 1 € genau)
  function bruttoAusNetto(netto, o) {
    netto = Math.max(0, Number(netto) || 0);
    if (!netto) return 0;
    const P = lohnParam((o && o.heute) || 2026);
    if (netto <= P.minijob) return netto;
    let lo = netto, hi = netto * 2.5 + 500;
    // o.genau: das kleinste Brutto in Euro und Cent, dessen Netto (Beiträge auf den Cent) mindestens den ausgezahlten Betrag ergibt – so wie
    // eine Lohnabrechnung (Freibetrag vom Lohn eines Kindes, kindFreiSGB2). Auf den Euro gerundet lag das Brutto bis 0,50 € neben dem Wert,
    // der das Netto ergibt (790 € netto -> 871 € brutto, aber 871 € brutto -> 789,85 € netto); der Freibetrag (§ 11b Abs. 3 SGB II: 30 % bzw.
    // 10 % des Bruttos) wich dadurch bis 0,15 € ab und kippte die Rundung auf 10 € (Rastertest 12.12.2026, Fallbibliothek F900/F901).
    const genau = !!(o && o.genau);
    for (let i = 0; i < 60 && hi - lo > (genau ? 0.001 : 0.5); i++) { const m = (lo + hi) / 2; if (nettoLohn(m, o).netto < netto) lo = m; else hi = m; }
    if (!genau) return Math.round(hi);
    const c2 = (x) => Math.round(x * 100) / 100;
    let c = c2(hi);
    while (c - 0.01 > netto && nettoLohn(c2(c - 0.01), o).netto >= netto) c = c2(c - 0.01);
    while (nettoLohn(c, o).netto < netto) c = c2(c + 0.01);
    return c;
  }
  // Annahmen, wenn nur das Brutto bekannt ist: Steuerklasse aus dem Haushalt (allein I, allein mit Kind II,
  // Paar mit zwei Einkommen IV, Paar mit einem Einkommen III), ohne Kirchensteuer; Pflege: kinderlos ohne Kinder im Haushalt.
  // III ist für Unverheiratete zu hoch, aber vorsichtig: höheres Netto verspricht nie zu viel. Die Steuerklasse lässt sich im Formular ändern.
  function lohnAnnahmen(h, wer) {
    const kinder = (h.kids || 0) + (h.young || 0);
    // Alleinerziehend mit einer weiteren volljährigen Person in der Wohnung (Verwandte, WG): kein Entlastungsbetrag (§ 24b Abs. 3 EStG,
    // https://www.gesetze-im-internet.de/estg/__24b.html, Abruf 24.11.2026), also Steuerklasse I statt II (Vollprüfung familie B18)
    const stkl = h.adults === 2 ? (h.zweiVerdiener ? 4 : (wer === 2 ? 5 : 3)) : kinder > 0 && !h.hhAndere ? 2 : 1;
    return { stkl, kinder: Math.min(kinder, 6), kinderlos: kinder === 0, pva: Math.max(0, Math.min(4, kinder - 1)), sachsen: h.land === 'SN', heute: h.heute };
  }

  // Netto schätzen, wenn nur das Brutto bekannt ist (je erwachsene Person nach Einkommensart)
  function schaetzNetto(inp, adults, kinder, brutto, brutto2) {
    const heute = inp.heute ? Number(inp.heute) : (new Date().getFullYear() + new Date().getMonth() / 12);
    const art = (a) => (a === 'selbst' ? 'selbst' : a || 'lohn');
    const teile = adults === 2 ? [[art(inp.art1), brutto - brutto2], [art(inp.art2), brutto2]] : [[art(inp.art1), brutto]];
    const zwei = adults === 2 && teile.every((x) => x[0] === 'lohn' && x[1] > 0);
    const h = { adults, kids: kinder, young: 0, zweiVerdiener: zwei, land: inp.bundesland, heute, hhAndere: inp.hhAndere === 'wg' || inp.hhAndere === 'verwandte' ? inp.hhAndere : '' };
    return Math.round(teile.reduce((a, [ar, b], i) => {
      if (!(b > 0)) return a;
      if (ar === 'lohn') {
        const o = lohnAnnahmen(h, i + 1);
        const st = [1, 2, 3, 4, 5, 6].indexOf(Number(inp['stkl' + (i + 1)])) >= 0 ? Number(inp['stkl' + (i + 1)]) : o.stkl;
        return a + nettoLohn(b, { ...o, stkl: st, kirche: inp['kirche' + (i + 1)] ? (inp.bundesland === 'BY' || inp.bundesland === 'BW' ? 0.08 : 0.09) : 0 }).netto;
      }
      if (ar === 'rente') return a + nettoRente(b, { kinder, heute });
      if (ar === 'selbst') return a + b * 0.8;
      return a + b;
    }, 0) * 100) / 100;
  }
  // ---------------------------------------------------------------
  // Pfändung: § 850c ZPO mit der Pfändungsfreigrenzenbekanntmachung 2026 (BGBl. 2026 I Nr. 80, gilt 1.7.2026 bis 30.6.2027).
  // Monatliches Netto wird wie in der amtlichen Tabelle auf volle 10 € abgerundet; vom Betrag über dem Freibetrag sind
  // 70 % (keine Unterhaltspflicht), 50 %, 40 %, 30 %, 20 %, 10 % (5 und mehr) pfändbar; über der Höchstgrenze alles.
  // P-Konto: Grundfreibetrag auf volle 10 € aufgerundet (§ 899 Abs. 1 ZPO), Erhöhungen nach § 902 ZPO mit Bescheinigung.
  // ---------------------------------------------------------------
  function pfaendFreibetrag(personen) {
    const P = R.pfaendung, n = Math.min(5, Math.max(0, personen | 0));
    return Math.round((P.grund + (n >= 1 ? P.erste : 0) + Math.max(0, n - 1) * P.weitere) * 100) / 100;
  }
  function pfaendung(netto, personen) {
    const P = R.pfaendung, n = Math.min(5, Math.max(0, personen | 0));
    netto = Math.max(0, Number(netto) || 0);
    const frei = pfaendFreibetrag(n);
    const quote = [0.7, 0.5, 0.4, 0.3, 0.2, 0.1][n];
    const stufe = Math.floor(Math.min(netto, P.hoechst) / 10) * 10;
    let betrag = stufe > frei ? Math.round((stufe - frei) * quote * 100 + 1e-6) / 100 : 0;
    if (netto > P.hoechst) betrag = Math.round((betrag + netto - P.hoechst) * 100) / 100;
    return { pfaendbar: betrag, bleibt: Math.round((netto - betrag) * 100) / 100, frei, ueberHoechst: netto > P.hoechst };
  }
  // P-Konto: geschützt im Kalendermonat (Grund + Unterhalt + Kindergeld + Kinderzuschlag); ohne Bescheinigung nur der Grundbetrag
  function pkonto(o) {
    const P = R.pfaendung, n = Math.min(5, Math.max(0, o.personen | 0));
    const sockel = Math.ceil(P.grund / 10) * 10;
    const unterhalt = Math.round(((n >= 1 ? P.erste : 0) + Math.max(0, n - 1) * P.weitere) * 100) / 100;
    const kg = Math.max(0, o.kindergeldKinder | 0) * kindergeldFuer(o.heute);
    const kiz = Math.max(0, Number(o.kiz) || 0);
    return { sockel, unterhalt, kindergeld: kg, kiz, gesamt: Math.round((sockel + unterhalt + kg + kiz) * 100) / 100 };
  }

  // ---------------------------------------------------------------
  // Hilfsgrößen
  // ---------------------------------------------------------------
  function derive(inp) {
    const adults = inp.adults === 2 ? 2 : 1;
    // Baby ist da (jünger als 14 Monate): Es lebt im Haushalt und zählt als Kind unter 6, auch wenn es bei „Kinder“ nicht mitgezählt wurde
    // (§§ 62, 63 EStG; Vollprüfung familie, Fable Nr. 11). Bis 24.11.2026: ohne Kind gerechnet („Kein Kind im Haushalt“ neben Elterngeld).
    const babyDa = inp.baby === 'da' ? Math.min(3, Math.max(1, Number(inp.egKinder) | 0)) : 0;
    // Baby da + ältere Kinder (Nachprüfung Fable PR #373): Ist das Alter der Kinder ausdrücklich angegeben (kidsAlter) und stehen bei „davon unter 6“
    // weniger Kinder als Babys da sind, ist das Baby bei „Kinder“ nicht mitgezählt (es wäre unter 6) → zusätzlich. Ohne Altersangabe bleibt es beim
    // Höchstwert (das Baby kann unter „Kinder“ schon enthalten sein; nie ein Kind doppelt). Test [haushalt-derive].
    const babyExtra = inp.kidsAlter && babyDa > (inp.kidsU6 | 0) ? babyDa - Math.max(0, inp.kidsU6 | 0) : 0;
    const kids = Math.max(Math.max(0, inp.kids | 0) + babyExtra, babyDa);
    const young = Math.max(0, inp.young | 0);
    const persons = adults + kids + young;
    // Einfache Version: Liste der Einkommen einer Person [{ art, b }] (b = ausgezahlter Betrag)
    // unt = Unterhalt für die Person selbst (Trennungs- oder Ehegattenunterhalt, Unterhalt von den Eltern), Zahlbetrag im Monat:
    // Einkommen, aber kein Einkommen aus Arbeit (kein Freibetrag § 11b Abs. 3 SGB II, Minderung des Kinderzuschlags in voller Höhe)
    const ARTEN = ['lohn', 'rente', 'alg', 'kg', 'eg', 'wfbm', 'unt', 'ohne'];
    // Eintrag: [Art, Brutto, Netto, nurAuszahlung, selbst, Person] – ohne eigenes Netto ist b der ausgezahlte Betrag (einfache Version)
    // Selbstständige: Gewinn zählt wie Einkommen aus Arbeit (Freibetrag § 11b Abs. 3 SGB II, § 82 Abs. 3 SGB XII; Wohngeld § 14 WoGG);
    // Unterschiede (kein Arbeitslosengeld/Krankengeld ohne freiwillige Versicherung, vorläufige Bewilligung) über h.selbst
    // Asylbewerberleistungen (nur bei Aufenthalt „asyl“ wählbar): rechnet wie „kein Einkommen“, der Bezug steht in asylBezug
    const aSel = (a) => (a === 'selbst' ? 'lohn' : a === 'asylblg' ? 'ohne' : a);
    const selbst1 = inp.art1 === 'selbst' || (Array.isArray(inp.einkommen) && inp.einkommen.some((x) => x && x.art === 'selbst'));
    const liste = Array.isArray(inp.einkommen) ? inp.einkommen.filter((x) => x && ARTEN.indexOf(aSel(x.art)) >= 0).map((x) => {
      const nurAus = blank(x.n);
      // Person: p = 2 nur bei zwei Erwachsenen (zweite Person), sonst 1 (alte Listen ohne p gehören zu Person 1)
      return [aSel(x.art), num(x.b), nurAus ? num(x.b) : num(x.n), nurAus, x.art === 'selbst', adults === 2 && Number(x.p) === 2 ? 2 : 1];
    }) : null;
    const brutto = liste ? liste.reduce((a, x) => a + x[1], 0) : num(inp.brutto);
    // Einkommen der zweiten Person: mit Liste die Summe ihrer Einträge (auch für Familienversicherung und UVG-Grenze von Person 1)
    const brutto2 = adults !== 2 ? 0 : liste ? liste.reduce((a, x) => a + (x[5] === 2 ? x[1] : 0), 0) : Math.min(num(inp.brutto2), brutto);
    const nettoGiven = liste ? true : inp.netto !== '' && inp.netto != null && num(inp.netto) > 0;
    // Ohne Netto: Lohn nach Lohnsteuer und Beiträgen geschätzt (nettoLohn), Rente abzüglich Kranken- und Pflegeversicherung (nettoRente, etwa 88 %),
    // Gewinn Selbstständiger grob 80 %; Arbeitslosengeld, Krankengeld, Elterngeld und Werkstattlohn sind schon ausgezahlte Beträge
    const nettoGeschaetzt = !liste && !nettoGiven && brutto > 0;
    const nettoOhneKap = liste ? liste.reduce((a, x) => a + x[2], 0) : nettoGiven ? num(inp.netto) : schaetzNetto(inp, adults, kids + young, brutto, brutto2);
    const miete = num(inp.miete);
    const vermoegen = num(inp.vermoegen);
    const heute = inp.heute ? Number(inp.heute) : (new Date().getFullYear() + new Date().getMonth() / 12);
    const kapJahr = num(inp.kapErtrag);
    const kapSGB = Math.max(0, kapJahr - R.kap.freiSGB2Jahr) / 12, kapWG = Math.max(0, kapJahr - (wg27(heute) ? R.wogg2027.sparerPausch : R.kap.freiWGJahr)) / 12;
    const netto = nettoOhneKap + kapSGB; // Kapitalerträge zählen ohne Freibetrag für Arbeit
    // Unterhalt, den die Kinder vom anderen Elternteil bekommen (im Monat, alle Kinder zusammen); nur mit Kindern im Haushalt
    const unterhalt = kids + young > 0 ? num(inp.unterhalt) : 0;
    const regelElt = adults === 2 ? 2 * R.regelbedarf.partner : R.regelbedarf.alleinstehend;
    // Alter der Kinder optional: ohne Angabe gilt die mittlere Stufe (6-13 Jahre, 390 €)
    const kidsU6 = Math.min(Math.max(babyDa, inp.kidsU6 | 0), kids);
    const kids14 = Math.min(Math.max(0, inp.kids14 | 0), kids - kidsU6);
    const regel = regelElt + kidsU6 * R.regelbedarf.kind0 + kids14 * R.regelbedarf.kind14 + (kids - kidsU6 - kids14) * R.regelbedarf.kind + young * R.regelbedarf.jungErwachsener;
    const pg = ['1', '2', '3', '4', '5'].indexOf(String(inp.pflegegrad)) >= 0 ? Number(inp.pflegegrad) : 0;
    // Einkommensart je erwachsener Person (lohn, rente, alg, kg, eg = Elterngeld, ohne). Ältere Speicherstände: aus den Haken.
    // Mit Liste: Lohn, wenn die Person Lohn hat, sonst die Art ihres ersten Eintrags
    const hauptArt = (p) => { const e = liste.filter((x) => x[5] === p); return e.some((x) => x[0] === 'lohn') ? 'lohn' : e.length ? e[0][0] : 'ohne'; };
    const art1 = liste ? hauptArt(1) : ARTEN.indexOf(aSel(inp.art1)) >= 0 ? aSel(inp.art1) : (inp.nichtArbeit ? 'rente' : 'lohn');
    const art2 = liste && adults === 2 ? hauptArt(2) : ARTEN.indexOf(aSel(inp.art2)) >= 0 ? aSel(inp.art2) : (inp.nichtArbeit2 ? 'rente' : 'lohn');
    // Arbeitslosengeld, Krankengeld, Elterngeld und Werkstattlohn fragt die App als ausgezahlten Betrag ab (laut Bescheid/Lohnzettel):
    // beim Wohngeld dann nur der kleine Abzug für ausgezahlte Beträge, wie in der einfachen Version (§ 16 WoGG)
    const AUSZ = { alg: 1, kg: 1, eg: 1, wfbm: 1, unt: 1 };
    const pers = liste ? (liste.length ? liste : [['ohne', 0]]) : adults === 2 ? [[art1, brutto - brutto2, 0, !!inp.aus1 || !!AUSZ[art1], inp.art1 === 'selbst'], [art2, brutto2, 0, !!AUSZ[art2], inp.art2 === 'selbst']] : [[art1, brutto, 0, !!inp.aus1 || !!AUSZ[art1], inp.art1 === 'selbst']];
    const sumIf = (f) => pers.reduce((a, x) => a + f(x[0], x[1]), 0);
    // Mehrlinge und schon laufendes Elterngeld (Baby ist da): Kinder dieser Geburt. Beim Wohngeld vervielfacht sich der Freibetrag von 300 € mit der
    // Zahl der Kinder (§ 10 Abs. 4 BEEG), bei Grundsicherung, Sozialhilfe und Kinderzuschlag nicht (§ 10 Abs. 5 Satz 1; Richtlinien zum BEEG 07/2026
    // Nr. 10.4, 10.5.2, bmbfsfj.bund.de, abgerufen 21.11.2026). Dort gibt es den Freibetrag nur mit Einkommen vor der Geburt: SoLo nimmt das an, wenn
    // das Elterngeld über dem Mindestbetrag liegt, bei Mehrlingen über Mindestbetrag plus Mehrlingszuschlag (Zwillinge 600 €, Drillinge 900 €).
    const egMehr = inp.baby === 'da' ? Math.min(3, Math.max(1, Number(inp.egKinder) | 0)) : 1;
    const egOhneArbeit = R.elterngeldFrei + R.eg.mehrling * (egMehr - 1);
    // Freibetrag für laufendes Elterngeld (Vollprüfung familie B2, B3; § 10 Abs. 1, 3, 4, 5 BEEG, https://www.buzer.de/10_BEEG.htm, Abruf 24.11.2026):
    // Grundsicherungsgeld, Sozialhilfe, Kinderzuschlag (Abs. 5): bis 300 €, aber nur bis zur Höhe des Einkommens vor der Geburt (Elterngeld-Netto,
    // § 2 Abs. 1, also Netto minus 102,50 €); bei ElterngeldPlus die Hälfte; bei Mehrlingen nicht vervielfacht. Wohngeld (Abs. 1, 3, 4): 300 €
    // bzw. 150 € bei ElterngeldPlus, je Kind der Geburt. Seit 25.11.2026 fragt die App je Person, ob Basiselterngeld oder ElterngeldPlus
    // bezogen wird (inp.egArt1, inp.egArt2: 'basis' | 'plus' | '' = weiß ich nicht; Auftrag David 25.11.2026). Bekannt: genau dieser Freibetrag.
    // Weiß ich nicht: unter dem Mindestbetrag des Basiselterngelds (egOhneArbeit) ist es sicher ElterngeldPlus, über dem höchsten ElterngeldPlus
    // sicher Basiselterngeld, dazwischen offen (vorsichtig: 150 €; obere Grenze: 300 €). Ohne Netto vor der Geburt (egVor): Liegt das Elterngeld nicht
    // über Mindestbetrag plus möglichem Geschwisterbonus (75 €, halb bei Plus) plus Mehrlingszuschlag, kann es ohne Einkommen vor der Geburt
    // entstanden sein: vorsichtig kein Freibetrag. Bis 24.11.2026: immer 300 € über dem Mindestbetrag (Geschwisterbonus und Plus nicht beachtet).
    const egVorN = blank(inp.egVor) ? null : num(inp.egVor);
    // Geschwisterbonus (§ 2a Abs. 1 und Abs. 2 Satz 3 BEEG, https://www.gesetze-im-internet.de/beeg/__2a.html, Abruf 22.12.2026): zwei Kinder unter 3 oder drei unter 6;
    // für ein Kind mit Behinderung gilt die Altersgrenze 14. Ein Kind von 6–13 zählt also nur mit Behinderung (bhPerson „minder“) oder wenn das Alter
    // der Kinder nicht angegeben ist (vorsichtig: Bonus möglich). Fable-Prüfung Paket 5, A10, mit Korrektur des Opus-Prüfers (PR #423), Test [p5-egbonus]
    const egBonusMoegl = inp.baby === 'da' && (kidsU6 > egMehr || (kids - kidsU6 - kids14 > 0 && (!inp.kidsAlter || inp.bhPerson === 'minder')));
    const egPlusMax = (R.eg.max / 2) * (1 + R.eg.bonus) + (R.eg.mehrling / 2) * (egMehr - 1);
    const egArtVon = (p) => (inp['egArt' + p] === 'basis' || inp['egArt' + p] === 'plus' ? inp['egArt' + p] : '');
    const egFrei = (b, p) => {
      if (!(b > 0)) return { sgbLo: 0, sgbHi: 0, wgLo: 0, wgHi: 0 };
      // Angabe der Person geht vor (auch wenn der Betrag ungewöhnlich ist, z. B. weil Mutterschaftsgeld angerechnet wird, § 3 BEEG)
      const art = egArtVon(p);
      const plusSicher = art ? art === 'plus' : b < egOhneArbeit, basisSicher = art ? art === 'basis' : b > egPlusMax;
      const F = R.elterngeldFrei;
      // Grenze „ohne Einkommen vor der Geburt möglich“: Basis 300 (+75) (+300 je weiteres Kind), Plus die Hälfte
      const thrBasis = R.eg.min + (egBonusMoegl ? R.eg.bonusMin : 0) + R.eg.mehrling * (egMehr - 1);
      const ohneVor = (plus) => b <= (plus ? thrBasis / 2 : thrBasis);
      const cap = egVorN == null ? Infinity : Math.max(0, egVorN - R.eg.pausch);
      // § 10 Abs. 5 Satz 3 BEEG: bei ElterngeldPlus „verringern sich die Beträge nach Satz 2 um die Hälfte“ – halbiert wird der ganze Betrag nach
      // Satz 2, also min(Einkommen vor der Geburt, 300 €) / 2 (Fable-Nachprüfung Nr. 4, buzer.de/10_BEEG.htm, Abruf 26.11.2026; vorsichtige Lesart).
      // Bis 26.11.2026: min(Einkommen, 150 €), bei Einkommen vor der Geburt unter 300 € bis 75 € zu viel.
      const sgb = (plus) => (egVorN == null && ohneVor(plus) ? 0 : Math.min(cap, F) / (plus ? 2 : 1));
      const va = plusSicher ? [sgb(true)] : basisSicher ? [sgb(false)] : [sgb(true), sgb(false)];
      const wa = plusSicher ? [F / 2] : basisSicher ? [F] : [F / 2, F];
      return { sgbLo: Math.min(...va), sgbHi: Math.max(...va), wgLo: Math.min(...wa) * egMehr, wgHi: Math.max(...wa) * egMehr };
    };
    // Person des Eintrags: mit Liste x[5], sonst Reihenfolge (Person 1, Person 2)
    const egFreiJe = pers.map((x, i) => (x[0] === 'eg' ? egFrei(x[1], liste ? x[5] : i + 1) : null));
    // Unterhalt, den die Person selbst an andere zahlt (Kinder, die nicht im Haushalt leben, frühere Partner), im Monat.
    // Grundsicherungsgeld und Kinderzuschlag: abgezogen, soweit festgelegt (Unterhaltstitel, Jugendamtsurkunde, notarielle
    // Vereinbarung) und wirklich gezahlt (§ 11b Abs. 1 Satz 1 Nr. 7 SGB II). Wohngeld: Höchstbeträge nach § 18 WoGG; mit
    // festgelegtem Betrag rechnet die App für „möglich“ den ganzen Betrag, ohne festgelegten Betrag für „wahrscheinlich“ nichts.
    const uzBetrag = num(inp.uzBetrag);
    const uzAn = ['k1', 'k2', 'k3', 'ex', 'exk'].indexOf(inp.uzAn) >= 0 ? inp.uzAn : '';
    const uzTitel = uzBetrag > 0 && !!inp.uzTitel;
    // ohne Angabe, an wen: wie für ein Kind (niedrigster Höchstbetrag)
    const uzCap = ({ k1: 1, k2: 2, k3: 3, ex: 0, exk: 1 })[uzAn || 'k1'] * R.uzWG.kind + (uzAn === 'ex' || uzAn === 'exk' ? R.uzWG.ex : 0);
    const uzWGpess = uzTitel ? Math.min(uzBetrag, uzCap) : 0, uzWGopt = uzTitel ? uzBetrag : Math.min(uzBetrag, uzCap);
    // Eigenes Einkommen der Kinder (Ausbildungsvergütung, Minijob; ohne Kindergeld, Unterhalt und Waisenrente), im Monat
    const kindEink = kids + young > 0 ? num(inp.kindEink) : 0;
    // Waisenrente der Kinder (Halbwaisen- oder Vollwaisenrente, alle Kinder zusammen, im Monat): Einkommen der Kinder wie Unterhalt,
    // beim Unterhaltsvorschuss angerechnet (§ 2 Abs. 3 Nr. 2 UVG)
    const waisen = kids + young > 0 ? num(inp.waisen) : 0;
    // Unterhaltsvorschuss: Wer ist die zweite erwachsene Person? neu = neue Partnerschaft ohne Trauschein (Anspruch bleibt),
    // ehe = mit dem neuen Partner verheiratet oder verpartnert (§ 1 Abs. 1 Nr. 2 UVG: kein Anspruch), eltern = der andere Elternteil (§ 1 Abs. 3)
    const uvgPartner = adults === 2 && ['neu', 'ehe', 'eltern'].indexOf(inp.uvgPartner) >= 0 ? inp.uvgPartner : '';
    // Wechselmodell: ein Kind ist zu 40 % der Zeit oder mehr beim anderen Elternteil (BVerwG, Urteil vom 12.12.2023, 5 C 9.22)
    const uvgWechsel = kids > 0 && !!inp.uvgWechsel;
    // Eigenes Einkommen des Elternteils, bei dem das Kind lebt (für die Grenze ab 12 Jahren, § 1 Abs. 1a Nr. 2 UVG)
    const bruttoEigen = brutto - brutto2;
    // Eigenes Einkommen des Kindes (§ 2 Abs. 4 UVG) sicher anrechenbar nur, wenn klar ist, wessen Einkommen es ist: ein einziges Kind,
    // 14 bis 17 Jahre, in betrieblicher Ausbildung, keine jungen Erwachsenen. Eingetragen ist der ausgezahlte Betrag; das Brutto ist
    // mindestens so hoch, die Anrechnung also mindestens so groß (untere Grenze).
    const uvgKindAnr = kids === 1 && young === 0 && kids14 === 1 && inp.ausbildung === 'kindBetrieb'
      ? Math.max(0, kindEink - R.uvg.wk - R.uvg.azubi) * R.uvg.haelfte : 0;
    // Unterhaltsvorschuss, den die Kinder bekommen würden (zählt als ihr Einkommen): nur Alleinerziehende (auch mit neuer Partnerschaft
    // ohne Trauschein), wenn Unterhalt fehlt; nicht im Wechselmodell (ein Kind). Asyl/Duldung: offen (deutsches Kind oder eigener Titel des Kindes).
    // Ab 12 Jahren nur mit eigenem Einkommen des Elternteils von mindestens 600 € (oder ohne Grundsicherung), daher dann ohne die Älteren.
    // uvgOffen (Befunde G2/K1/U1, Rechenplan 21.11.2026): Unterhaltsvorschuss, der möglich, aber nicht sicher ist, und darum nicht in uvgEst
    // steckt: (a) zweite erwachsene Person ohne Angabe, wer sie ist (Ehepartner: kein UVG, § 1 Abs. 1 Nr. 2 UVG; neuer Partner ohne Trauschein:
    // UVG), oder der andere Elternteil bei mehreren Kindern (§ 1 Abs. 3 UVG gilt nur für gemeinsame Kinder); (b) Kinder ab 12, wenn der
    // Elternteil unter 600 € verdient: Sie bekommen UVG trotzdem, wenn sie kein Grundsicherungsgeld bekommen (§ 1 Abs. 1a Nr. 1 UVG), also
    // gerade dann, wenn Kinderzuschlag oder Wohngeld die Hilfebedürftigkeit beenden. UVG ist Einkommen des Kindes (§ 11 Abs. 1 Satz 1 mit § 9 Abs. 2
    // SGB II, § 6a Abs. 3 BKGG, § 14 Abs. 2 Nr. 21 WoGG). Gesetze abgerufen 21.11.2026: gesetze-im-internet.de/uhvorschg/__1.html,
    // gesetze-im-internet.de/sgb_2/__11.html, gesetze-im-internet.de/bkgg_1996/__6a.html, gesetze-im-internet.de/wogg/__14.html. uvgOffen dient nur der vorsichtigen Seite
    // („wahrscheinlich“ nur, wenn es auch mit diesem UVG noch reicht); uvgOffenGG: dasselbe ohne (b), weil mit Grundsicherungsgeld kein UVG ab 12.
    let uvgEst = 0, uvgOffen = 0, uvgOffenGG = 0;
    // Ein Kind von 14 bis 17 ist immer 12 oder älter: Dann gilt § 1 Abs. 1a UVG auch ohne den Haken „Ein Kind ist 12 oder älter“
    // (gesetze-im-internet.de/uhvorschg/__1.html, Abruf 24.11.2026; Vollprüfung familie B1). Bis 24.11.2026 nur mit Haken.
    const kinder12 = !!inp.kinder12 || kids14 > 0;
    // Unterhalt fehlt (§ 1 Abs. 1 Nr. 3 a UVG: „nicht oder nicht regelmäßig mindestens in Höhe“ des Unterhaltsvorschusses): Haken
    // „Der andere Elternteil zahlt keinen oder zu wenig Unterhalt“ ODER die direkte Frage „Wie viel Unterhalt zahlt der andere Elternteil?“
    // bei Alleinerziehenden mit „Nichts“ (0) oder einem Betrag unter dem höchsten möglichen Unterhaltsvorschuss aller Kinder beantwortet
    // (Verkaufsreife-Prüfung 02.12.2026, R2: Laien halten die direkte Frage für die Antwort). Leer (nicht beantwortet) bleibt offen.
    // Bei zwei Erwachsenen nur mit Haken: Der zweite Erwachsene kann der andere Elternteil sein (§ 1 Abs. 3 UVG).
    // gesetze-im-internet.de/uhvorschg/__1.html, __2.html, Abruf 02.12.2026.
    const uvgS = uvgSatz(heute); // Mindestunterhalt 2027 ab 1.1.2027
    const uvgHoch = kidsU6 * uvgS.bis5 + kids14 * uvgS.bis17 + (kids - kidsU6 - kids14) * (kinder12 ? uvgS.bis17 : uvgS.bis11);
    const unterhaltDirekt = adults === 1 && kids > 0 && !blank(inp.unterhalt) && unterhalt < uvgHoch;
    const unterhaltFehlt = !!inp.unterhaltFehlt || unterhaltDirekt;
    const uvgGrund = kids > 0 && unterhaltFehlt && !(uvgWechsel && kids === 1);
    const uvgFormel = (ab12raus) => {
      const mitte = kids - kidsU6 - kids14;
      // „Ein Kind ist 12 oder älter“ ohne Kind von 14 bis 17: Dann ist ein Kind der mittleren Gruppe 12 oder 13. Es bekommt den Betrag der
      // dritten Altersstufe (ab dem 13. Lebensjahr, also ab dem 12. Geburtstag: § 2 Abs. 1 UVG i. V. m. § 1612a Abs. 1 Satz 3 Nr. 3 BGB) oder,
      // wenn die Grenze ab 12 Jahren nicht erfüllt ist, nichts (§ 1 Abs. 1a UVG). Gesetze abgerufen 21.11.2026 (gesetze-im-internet.de/uhvorschg/__1.html,
      // gesetze-im-internet.de/bgb/__1612a.html). Mit einem Kind von 14 bis 17 bleibt offen, ob ein jüngeres Kind 12 oder 13 ist: dann 299 €.
      const mitte12 = !!inp.kinder12 && kids14 === 0 && mitte > 0 ? 1 : 0;
      return Math.max(0, kidsU6 * uvgS.bis5 + (mitte - mitte12) * uvgS.bis11 + (ab12raus ? 0 : (kids14 + mitte12) * uvgS.bis17) - unterhalt - waisen - uvgKindAnr);
    };
    const ab12raus = kinder12 && bruttoEigen < R.uvg.min12;
    // Nur ein Betrag unter dem Unterhaltsvorschuss (ohne Haken): Ob der Unterschied wirklich als Unterhaltsvorschuss kommt, ist offen
    // (Antrag nötig; regelmäßige Zahlung, je Kind gerechnet). Dann nur für die vorsichtige Seite (uvgOffen), nicht als sicheres Einkommen der
    // Kinder: sonst würde z. B. der Kinderzuschlag ohne Angabe „eher nicht“ (R2, Prüfung 02.12.2026). „Nichts“ (0) wirkt wie der Haken.
    if (uvgGrund && !inp.unterhaltFehlt && unterhalt > 0) {
      uvgOffen = uvgFormel(false);
      uvgOffenGG = uvgFormel(ab12raus);
    } else if (uvgGrund && (adults === 1 || uvgPartner === 'neu')) {
      uvgEst = uvgFormel(ab12raus);
      uvgOffen = uvgFormel(false) - uvgEst;
    } else if (uvgGrund && adults === 2 && (uvgPartner === '' || (uvgPartner === 'eltern' && kids > 1))) {
      uvgOffen = uvgFormel(false);
      uvgOffenGG = uvgFormel(ab12raus);
    }
    // uvgMax: höchster Unterhaltsvorschuss, der im Haushalt überhaupt möglich ist (Sätze 2027; Kinder unter 6 mit dem Satz ab 6, die anderen mit dem Satz ab 12, weil der Satz mit 6 und 12 steigt;
    // auch ohne Antwort zum Unterhalt bei Alleinerziehenden). Nur für die Bescheid-Prüfung: Ein Bescheid mit Unterhaltsvorschuss ist nicht
    // falsch, nur weil er im Check nicht als Betrag steht (Abschlussrunde 9, Fund 1). Test [r9-uvg]
    const uvgM = uvgSatz(2027.5), uvgVoll = kidsU6 * uvgM.bis11 + Math.max(0, kids - kidsU6) * uvgM.bis17;
    const uvgMoegl = kids > 0 && !(uvgWechsel && kids === 1) && (adults === 1 ? blank(inp.unterhalt) || !!inp.unterhaltFehlt || unterhalt < uvgVoll
      : !!inp.unterhaltFehlt && uvgPartner !== 'ehe' && !(uvgPartner === 'eltern' && kids === 1));
    const uvgMax = uvgMoegl ? Math.max(0, uvgVoll - (kids === 1 ? unterhalt + waisen : 0)) : 0;
    // Mehrbedarf für Alleinerziehende: 36 % bei einem Kind unter 7 oder 2-3 Kindern unter 16, sonst 12 % je Kind, höchstens 60 %
    let mehrAE = 0, mehrAEhoch = 0;
    if (adults === 1 && kids > 0) {
      const unter16 = kids - kids14; // sicher unter 16 (14- bis 17-Jährige ungewiss)
      let p = R.mehr.aeJeKind * kids;
      if (kidsU6 >= 1 || (unter16 >= 2 && unter16 <= 3)) p = Math.max(p, R.mehr.ae36);
      mehrAE = Math.min(p, R.mehr.aeMax) * R.regelbedarf.alleinstehend;
      // Gefragt wird nur nach Kindern unter 6. Ein Kind von 6 bis 13 kann noch 6 sein (36 % gelten bis unter 7):
      // für „eher nicht“ rechnet SoLo deshalb auch mit 36 % (mehrAEhoch), damit kein Anspruch fälschlich verneint wird.
      // Ebenso zwei Kinder von 14 bis 17: Beide können noch 14 oder 15 sein (zwei Kinder unter 16, § 21 Abs. 3 Nr. 1 SGB II, Abruf 21.11.2026).
      if (kidsU6 === 0 && (kids - kids14 >= 1 || kids >= 2) && p < R.mehr.ae36) mehrAEhoch = Math.min(R.mehr.ae36, R.mehr.aeMax) * R.regelbedarf.alleinstehend;
    }
    if (!mehrAEhoch) mehrAEhoch = mehrAE;
    // Wechselmodell (ein Kind etwa zur Hälfte beim anderen Elternteil): Mehrbedarf für Alleinerziehende nur zur Hälfte (BSG, Urteil vom 3.3.2009,
    // B 4 AS 50/07 R), das Kind gehört nur zeitweise zur Bedarfsgemeinschaft (DA-KiZ Stand 20.02.2026 C.3.1.1 Abs. 2: Kinderzuschlag „ggf. nur
    // anteilig“). Vorsichtig der halbe Mehrbedarf, obere Grenze der volle (Vollprüfung familie B14, Fable Nr. 26). Bis 24.11.2026 immer voll.
    if (uvgWechsel && adults === 1) { mehrAEhoch = Math.max(mehrAEhoch, mehrAE); mehrAE = mehrAE / 2; }
    // Regelaltersgrenze aus dem Geburtsjahr der ältesten erwachsenen Person: sicher erreicht, oder je nach Geburtsmonat (grenz)
    const jahr = Number(inp.gebJahr) | 0;
    let alter = !!inp.alter, alterGrenz = false, gruppe = ({ '<31': '<30', '31-40': '30-39', '41-50': '40-49', '51+': '50+' })[inp.alterGruppe] || (R.sgb2.schon.hasOwnProperty(inp.alterGruppe || '') ? (inp.alterGruppe || '') : '');
    // gruppeAlt: Wird die Person in diesem Jahr 30, 40 oder 50, hängt der Vermögensfreibetrag vom Geburtsmonat ab. Der höhere Betrag gilt
    // ab Beginn des Monats, in dem sie das Alter erreicht (§ 12 Abs. 2 Satz 2 SGB II, https://www.gesetze-im-internet.de/sgb_2/__12.html, Abruf 12.12.2026).
    // Dann ist die andere mögliche Altersgruppe gruppeAlt (Vollprüfung 24.11.2026, Befunde B-09 / Fable 13).
    let gruppeAlt = '';
    if (jahr >= 1900 && jahr <= 2010) {
      const ragJahre = jahr < 1947 ? 65 : jahr >= 1964 ? 67 : 65 + R.rag[jahr] / 12;
      // geboren im Dezember: Grenze erst am Ende des Jahres jahr + rag erreicht; im Januar: am Anfang
      alter = jahr + 1 + ragJahre <= heute;
      alterGrenz = !alter && jahr + ragJahre <= heute;
      const age = heute - jahr - 0.5;
      const gr = (a) => (a < 30 ? '<30' : a < 40 ? '30-39' : a < 50 ? '40-49' : '50+'); // vollendete Lebensjahre
      gruppe = gr(age);
      const gNoch = gr(Math.floor(heute) - jahr - 1), gSchon = gr(Math.floor(heute) - jahr);
      if (gNoch !== gSchon) gruppeAlt = gruppe === gNoch ? gSchon : gNoch;
    }
    return {
      uzBetrag, uzAn, uzTitel, uzSGB: uzTitel ? uzBetrag : 0, uzWGpess, uzWGopt,
      // Besondere Lagen: selbstständig, Wohneigentum, Auto, weitere Erwachsene in der Wohnung, EU-Staatsangehörigkeit
      selbst: selbst1 || (adults === 2 && inp.art2 === 'selbst'),
      eigentum: inp.wohnart === 'eigentum',
      autoWert: num(inp.autoWert), autoBraucht: !!inp.autoBraucht,
      hhAndere: inp.hhAndere === 'wg' || inp.hhAndere === 'verwandte' ? inp.hhAndere : '',
      eu: inp.aufenthalt === 'eu', euArbeit: inp.euArbeit === 'ja', euJahre5: inp.euJahre === 'ab5',
      art1, art2, pers, liste: !!liste, kindEink, uvgEst, uvgOffen, uvgOffenGG, uvgMax, kindZahl: unterhalt + waisen + uvgEst, waisen, uvgPartner, uvgWechsel, bruttoEigen, uvgKindAnr, mehrAE, mehrAEhoch, alterGrenz,
      egMehr, egOhneArbeit, egFreiSGB: egFreiJe.reduce((a, f) => a + (f ? f.sgbLo : 0), 0),
      // Teil des Elterngeld-Freibetrags, der offen ist (ElterngeldPlus oder Basiselterngeld unbekannt): nur für die Grenze zu „eher nicht“
      egFreiOffen: egFreiJe.reduce((a, f) => a + (f ? f.sgbHi - f.sgbLo : 0), 0),
      egFreiJe, egArt1: egArtVon(1), egArt2: adults === 2 ? egArtVon(2) : '',
      // Versicherungspauschale (§ 6 Abs. 1 Nr. 1 GrusiGV) einmal je volljähriger Person, nicht zusätzlich neben Einkommen aus Arbeit (dort
      // steckt sie im Grundabsetzbetrag von 100 €, § 11b Abs. 2 SGB II). Ist der Lohn kleiner als 30 €, geht nur der vom Lohn nicht gedeckte
      // Rest vom anderen Einkommen derselben Person ab (BA, Fachliche Weisungen §§ 11-11b SGB II Rz. 11.155 mit Beispiel).
      vPausch: liste ? [1, 2].reduce((a, p) => {
        const e = pers.filter((x) => x[5] === p);
        const anders = e.reduce((s, x) => s + (x[0] !== 'lohn' && x[0] !== 'ohne' ? x[1] : 0), 0);
        const lohn = e.reduce((s, x) => s + (x[0] === 'lohn' ? x[1] : 0), 0);
        if (!(anders > 0)) return a;
        // höchstens bis zur Höhe des anderen Einkommens: Absetzbeträge mindern das Einkommen nur bis 0 (§ 11b Abs. 1 SGB II)
        return a + Math.min(anders, lohn > 0 ? Math.max(0, R.versPauschale - lohn) : R.versPauschale);
      }, 0)
        : sumIf((a, b) => a !== 'lohn' && a !== 'ohne' && b > 0 ? Math.min(b, R.versPauschale) : 0),
      mzG: !!inp.mzG, mzGl: !!inp.mzGl || !!(inp.mz && inp.mz.Gl), mzRF: !!(inp.mz && inp.mz.RF), mzAG: !!(inp.mz && inp.mz.aG), wfbmJahre: num(inp.wfbmJahre), grundrente33: !!inp.grundrente33, zusatzRente: num(inp.zusatzRente), bhEinkHoch: !!inp.bhEinkHoch, teilhabe: !!inp.teilhabe, bhWeitere: Math.min(4, Math.max(0, inp.bhWeitere | 0)), schwanger: !!inp.schwanger, ernaehrung: !!inp.ernaehrung, warmwasser: !!inp.warmwasser, gebJahr: jahr,
      baby: inp.baby === 'bald' || inp.baby === 'da' ? inp.baby : '', egVor: blank(inp.egVor) ? null : num(inp.egVor),
      // Elterngeld: Netto nach der Geburt bei Teilzeit (leer = keine Arbeit), Kinder dieser Geburt (Zwillinge 2, Drillinge oder mehr 3)
      egNach: blank(inp.egNach) ? null : num(inp.egNach), egKinder: Math.min(3, Math.max(1, Number(inp.egKinder) | 0)), asyl: inp.aufenthalt === 'asyl' || inp.aufenthalt === 'ausreise',
      // ausreisepflichtig ohne Duldung (§ 1 Abs. 1 Nr. 5 AsylbLG): sonst wie asyl, aber kein Wohngeld und kein WBS
      ausreise: inp.aufenthalt === 'ausreise',
      // Humanitäre Aufenthaltserlaubnis (§ 23 Abs. 1, § 23a, § 25 Abs. 3 bis 5 AufenthG; Funde AWO/Paritätischer/DRK 03.12.2026): Mit § 23 Abs. 1
      // (Krieg), § 25 Abs. 4 Satz 1 und § 25 Abs. 5 (Aussetzung der Abschiebung unter 18 Monate) gilt das AsylbLG (§ 1 Abs. 1 Nr. 3 AsylbLG), dann
      // kein Grundsicherungsgeld und keine Sozialhilfe (§ 7 Abs. 1 Satz 2 Nr. 3 SGB II, § 23 Abs. 2 SGB XII). Kindergeld, Elterngeld und
      // Unterhaltsvorschuss mit allen diesen Titeln nur mit Erwerbstätigkeit, Elternzeit, Geldleistungen nach dem SGB III oder nach 15 Monaten
      // (§ 62 Abs. 2 Nr. 2 Buchst. c, Nr. 3, 4 EStG; § 1 Abs. 7 BEEG; § 1 Abs. 2a UVG). Die App kennt den Paragrafen nicht: höchstens „möglich“
      // (besondere()). Quellen: gesetze-im-internet.de/asylblg/__1.html, sgb_2/__7.html, estg/__62.html, beeg/__1.html, uhvorschg/__1.html,
      // baf_g/__8.html (Abruf 03.12.2026).
      human: inp.aufenthalt === 'human',
      // Bezug von Asylbewerberleistungen: Einkommensart „asylblg“ einer Person, nur zusammen mit Aufenthalt „asyl“, „ausreise“ oder „human“
      asylBezug: (inp.aufenthalt === 'asyl' || inp.aufenthalt === 'ausreise' || inp.aufenthalt === 'human') && (inp.art1 === 'asylblg' || (adults === 2 && inp.art2 === 'asylblg') || (Array.isArray(inp.einkommen) && inp.einkommen.some((x) => x && x.art === 'asylblg'))),
      wohnform: inp.wohnform === 'eltern' || inp.wohnform === 'heim' ? inp.wohnform : '', wfbmEssen: !!inp.wfbmEssen,
      mieteGegeben: !blank(inp.miete) && num(inp.miete) > 0,
      // Heizkosten (freiwillig): nur gültig, wenn kleiner als die Warmmiete
      heizkosten: num(inp.heizkosten) > 0 && num(inp.heizkosten) < num(inp.miete) ? num(inp.heizkosten) : 0,
      arbeitSit: inp.arbeitSit === 'arbeitslos' || inp.arbeitSit === 'krank' ? inp.arbeitSit : '',
      algZeit: !!inp.algZeit, algMonate: [12, 16, 20, 24, 30, 36, 48].indexOf(Number(inp.algMonate)) >= 0 ? Number(inp.algMonate) : 0,
      krankWochen: ['unter6', 'laeuft', 'ende'].indexOf(inp.krankWochen) >= 0 ? inp.krankWochen : '',
      minijob: heute >= 2027 ? R.minijob2027 : R.minijob, heute,
      lohnVorher: num(inp.lohnVorher), alterJahre: jahr >= 1900 && jahr <= 2010 ? heute - jahr - 0.5 : 0,
      fehlt: { einkommen: !liste && blank(inp.brutto), netto: !liste && blank(inp.netto), vermoegen: blank(inp.vermoegen), miete: blank(inp.miete) && inp.wohnform !== 'heim' && inp.wohnform !== 'eltern' },
      adults, kids, kidsU6, kids14, young, persons, brutto, brutto2, erwerb: liste ? liste.some((x) => x[0] === 'lohn' && x[5] === 1) : pers[0][0] === 'lohn', erwerb2: liste ? liste.some((x) => x[0] === 'lohn' && x[5] === 2) : art2 === 'lohn', netto, nettoGiven, nettoGeschaetzt, kapJahr, kapWG, miete, vermoegen, unterhalt, regel, regelElt,
      children: kids + young,
      // Nur für Regeltests (Handrechnungen einzelner Leistungen): jede Leistung für sich, ohne die Lage der zwei Wege (wegeLage, wegeAnwenden)
      ohneWege: inp.ohneWege === true,
      alleinerz: adults === 1 && kids > 0,
      stufe: [1, 2, 3, 4, 5, 6, 7].indexOf(Number(inp.mietstufe)) >= 0 ? Number(inp.mietstufe) : null,
      alter,
      // WfbM-Arbeitsbereich gilt als voll erwerbsgemindert (BA-Weisung § 8 SGB II Rz. 8.8-8.10a) -> Sozialamt statt Jobcenter
      erwerbsgemindert: !!inp.erwerbsgemindert || inp.emStd === 'unter3' || !!inp.wfbm || pers.some((x) => x[0] === 'wfbm'),
      // Voll erwerbsgemindert ist der Elternteil selbst, nicht ein Kind mit Behinderung (Werkstatt-Haken bei „Kind unter 18“ / „Kind ab 18“)
      // wfbmSelbst: einfache Version („Arbeitest du?“ – Werkstatt). Dort antwortet die Person in der Werkstatt selbst; „Behinderung seit der
      // Kindheit“ setzt bhPerson auf erwVor25, gemeint ist aber sie selbst, kein Kind im Haushalt. Ohne diese Angabe hielt die App sie bei
      // übersprungener Lohnfrage für einen Elternteil (zweite Prüfung 24.11.2026).
      emEltern: !!inp.erwerbsgemindert || inp.emStd === 'unter3' || pers.some((x) => x[0] === 'wfbm') || (!!inp.wfbm && (!!inp.wfbmSelbst || (inp.bhPerson !== 'minder' && inp.bhPerson !== 'erwVor25'))),
      // Werkstatt-Haken bei „eine erwachsene Person“ ohne Werkstattlohn: die Person selbst oder ein Kind ab 25 (§ 7 Abs. 3 Nr. 4 SGB II)
      emWer: !inp.erwerbsgemindert && inp.emStd !== 'unter3' && !pers.some((x) => x[0] === 'wfbm') && !!inp.wfbm && !inp.wfbmSelbst && inp.bhPerson === 'erwNach25',
      behinderung: !!inp.behinderung || String(inp.gdb) === '100',
      kinder12, babyDa,
      // Alter der Kinder bekannt: ausdrücklich angegeben (Frage „14 bis 17“ beantwortet) oder alle Kinder unter 6
      kidsAlter: !!inp.kidsAlter || (kids > 0 && kidsU6 === kids),
      kindKrank: !!inp.kindKrank, // ein Kind ist gerade krank, ein Elternteil kann deshalb nicht arbeiten
      wgAbzugFest: inp.wgAbzugFest || null, unterhaltFehlt, unterhaltDirekt, unterhaltOffen: adults === 1 && kids > 0 && blank(inp.unterhalt) && !unterhaltFehlt && !(uvgWechsel && kids === 1),
      ausbildung: ['kind', 'kindBetrieb', 'ich'].indexOf(inp.ausbildung) >= 0 ? inp.ausbildung : '',
      // Widerspruch in den Angaben: Kind von 18 bis 24 „in Schule, Ausbildung oder Studium“, danach „Ist jemand in Ausbildung?“ ausdrücklich „Nein“
      jungOffen: young > 0 && !inp.ausbildung && inp.ausbildungNein === true,
      gruppe, gruppeAlt,
      // § 11b Abs. 2b SGB II: unter 25 in Schule, Studium, Ausbildung oder Freiwilligendienst (Person 1, Angabe „Ich bin in Ausbildung“)
      // statt 100 € die Minijob-Grenze frei. 'ja' = Alter bekannt unter 25; 'evtl' = Alter unbekannt oder Gruppe unter 30 (nur gegen
      // ein falsches „eher nicht“).
      azubi2b: inp.ausbildung === 'ich' ? (jahr >= 1900 && jahr <= 2010 ? (heute - jahr - 0.5 < 25 ? 'ja' : '') : (gruppe === '' || gruppe === '<30' ? 'evtl' : '')) : '',
      pflegegrad: pg,
      pflegeAntrag: inp.pflegegrad === 'antrag',
      bezug: inp.bezug || {},
      // Behinderung
      bhPerson: ['minder', 'erwVor25', 'erwNach25'].indexOf(inp.bhPerson) >= 0 ? inp.bhPerson : '',
      gdb: R.beh.pausch.hasOwnProperty(String(inp.gdb || '')) ? String(inp.gdb) : '',
      gdbAntrag: inp.gdb === 'antrag',
      blind: inp.blind === 'blind' || inp.blind === 'hoch' ? inp.blind : '',
      // Bundesland als Kürzel (BY, BW, ...); leer = unbekannt (dann gelten die bayerischen Werte für Blindengeld und WBS).
      land: /^(BW|BY|BE|BB|HB|HH|HE|MV|NI|NW|RP|SL|SN|ST|SH|TH)$/.test(inp.bundesland) ? inp.bundesland : '',
      emStd: inp.emStd === 'unter3' || inp.emStd === '3bis6' || inp.emStd === 'unklar' ? inp.emStd : '',
      em5: !!inp.em5, wfbm: !!inp.wfbm, bhSelbst: !!inp.bhSelbst,
      // Drei Zusatzfragen, die zurzeit nur SoLo Pflege & Rente stellt (src/app.js varFragen; Verkaufsreife-Prüfung Pflege 05.12.2026, Rechnen
      // Funde 6, 7, 9). Ohne Angabe ('' bzw. false) rechnet alles wie bisher.
      //  pflegeHeim: Die Person mit Pflegegrad lebt dauerhaft im Pflegeheim (vollstationäre Pflege, § 43 SGB XI). Nicht die besondere Wohnform
      //              der Eingliederungshilfe (wohnform 'heim', § 43a SGB XI).
      //  emDauer:    volle Erwerbsminderung auf Dauer ('ja'), auf Zeit ('nein') oder unbekannt ('weiss'); § 41 Abs. 3 SGB XII
      //  paarAlter:  Paar, beide über der Altersgrenze ('ja'), eine Person jünger ('nein') oder unbekannt ('weiss'); § 41 Abs. 2 SGB XII, § 7 SGB II
      pflegeHeim: inp.pflegeOrt === 'heim' && pg >= 1,
      emDauer: ['ja', 'nein', 'weiss'].indexOf(inp.emDauer) >= 0 ? inp.emDauer : '',
      paarAlter: adults === 2 && ['ja', 'nein', 'weiss'].indexOf(inp.paarAlter) >= 0 ? inp.paarAlter : '',
      babBetrieb: !!inp.babBetrieb, babWohnt: !!inp.babWohnt
    };
  }

  // Wohnkostenanteil der Eltern beim Kinderzuschlag (Tabelle DA-KiZ C.3.1.2)
  function kizWohnanteil(adults, kinder) { const t = adults === 1 ? R.kiz.wohnAllein : R.kiz.wohnPaar; return t[Math.min(Math.max(kinder, 0), 10)]; }

  // Freibetrag auf Erwerbseinkommen beim Grundsicherungsgeld (§ 11b SGB II) für EINE Person:
  // 100 € frei, 20 % von 100 bis 520 €, 30 % von 520 bis 1.000 €, 10 % von 1.000 bis 1.200 €
  // (bis 1.500 €, wenn ein minderjähriges Kind im Haushalt lebt).
  function sgb2Freibetrag(b, mitKindern) {
    const cap = mitKindern ? 1500 : 1200;
    let f = Math.min(b, 100);
    if (b > 100) f += 0.2 * (Math.min(b, 520) - 100);
    if (b > 520) f += 0.3 * (Math.min(b, 1000) - 520);
    if (b > 1000) f += 0.1 * (Math.min(b, cap) - 1000);
    return f;
  }
  // § 11b Abs. 2b und Abs. 3 Satz 4 SGB II (https://www.gesetze-im-internet.de/sgb_2/__11b.html, Abruf 12.12.2026): unter 25 in Schule, Studium,
  // Ausbildung oder Freiwilligendienst statt 100 € die Minijob-Grenze (§ 8 Abs. 1a SGB IV) frei; die Stufe 20 % (100 bis 520 €) entfällt,
  // 30 % von 520 bis 1.000 € und 10 % bis 1.200 / 1.500 € bleiben (Vollprüfung 24.11.2026, Befunde B-01 / Fable 15).
  function sgb2Freibetrag2b(b, mitKindern, minijob) {
    const cap = mitKindern ? 1500 : 1200;
    let f = Math.min(b, minijob);
    if (b > 520) f += 0.3 * (Math.min(b, 1000) - 520);
    if (b > 1000) f += 0.1 * (Math.min(b, cap) - 1000);
    return Math.min(f, b);
  }

  // Unterhalt für Kinder bei Grundsicherungsgeld / Grundsicherung im Alter: Einkommen des Kindes, aber nur bis zu dessen
  // eigenem Bedarf (Regelbedarf der Kinder plus Kopfanteil der Miete); ein Überschuss mindert nicht den Bedarf der Eltern
  // (§ 11 Abs. 1 SGB II, § 82 SGB XII). Einkommen der Kinder: Unterhalt, Unterhaltsvorschuss und eigenes Einkommen
  // (Ausbildungsvergütung bis zur Minijob-Grenze frei).
  // Reihenfolge (Vollprüfung 24.11.2026, Befunde B-03 / Fable 4): Unterhalt zählt zuerst beim Kind; das Kindergeld nur, soweit das Kind es
  // noch braucht. Der Rest des Kindergelds ist Einkommen des Elternteils (§ 11 Abs. 1 Satz 5 SGB II, https://www.gesetze-im-internet.de/sgb_2/__11.html,
  // Abruf 12.12.2026), davon geht die Versicherungspauschale von 30 € ab, wenn sie bei dieser Person noch nicht abgezogen ist
  // (§ 6 Abs. 1 Nr. 1 Grundsicherungsgeld-Verordnung). Das Kindergeld zählt der Aufrufer voll; zurück kommt der Unterhaltsteil.
  // Bis 24.11.2026 zählte der Unterhalt nur bis zum Bedarf nach Abzug des Kindergelds: Lücke bis 259 € je Kind zu hoch.
  // ohnePauschale: Grundsicherung im Alter (SGB XII) kennt keine Pauschale; abgezogen werden nur tatsächliche Beiträge (§ 82 Abs. 2 Satz 1 Nr. 3
  // SGB XII, https://www.gesetze-im-internet.de/sgb_12/__82.html, Abruf 12.12.2026; Gegenprüfung PR #194, Befund 6)
  // frei: Freibetrag vom eigenen Einkommen der Kinder (Standard die Minijob-Grenze; beim Grundsicherungsgeld kindFreiSGB2)
  function unterhaltAnrechenbar(h, ohnePauschale, frei) {
    const eink = (h.kindZahl || 0) + Math.max(0, (h.kindEink || 0) - (frei == null ? h.minijob : frei));
    if (!eink) return 0;
    const kinderBedarf = Math.max(0, (h.regel - h.regelElt) + h.miete * h.children / h.persons);
    const anr = Math.min(eink, kinderBedarf);
    const kgUeber = Math.min(h.children * kindergeldFuer(h.heute), Math.max(0, h.children * kindergeldFuer(h.heute) - (kinderBedarf - anr)));
    const pauschaleSchon = (h.vPausch || 0) > 0 || (h.erwerb && h.brutto - (h.brutto2 || 0) >= R.versPauschale);
    return Math.max(0, anr - (kgUeber > 0 && !pauschaleSchon && !ohnePauschale ? Math.min(kgUeber, R.versPauschale) : 0));
  }
  // Alte Rechnung (Unterhalt nur bis zum Bedarf nach Kindergeld): bei mehreren Kindern ist offen, wessen Unterhalt es ist. Der Überschuss
  // eines Kindes zählt nicht für ein Geschwister. Für „eher nicht“ rechnet SoLo deshalb auch mit dieser kleineren Anrechnung.
  function unterhaltAnrechenbarMin(h, frei) {
    const eink = (h.kindZahl || 0) + Math.max(0, (h.kindEink || 0) - (frei == null ? h.minijob : frei));
    if (!eink) return 0;
    const kinderBedarf = (h.regel - h.regelElt) + h.miete * h.children / h.persons;
    return Math.min(unterhaltAnrechenbar(h, false, frei), Math.max(0, kinderBedarf - h.children * kindergeldFuer(h.heute)));
  }
  // Freibetrag vom Lohn eines Kindes beim Grundsicherungsgeld (Fallbibliothek F218, 12.12.2026; bis dahin nur die Minijob-Grenze 603 €):
  // § 11b Abs. 2b SGB II (unter 25 in Schule oder Ausbildung: Minijob-Grenze statt 100 €) und Abs. 3 Satz 2 Nr. 2, 3 und Satz 4 (30 % des
  // Bruttos von 520 bis 1.000 €, 10 % bis 1.200 €; https://www.gesetze-im-internet.de/sgb_2/__11b.html, Abruf 12.12.2026). Die Stufen
  // hängen am Brutto; die App fragt nur, was ankommt (kindEink). Nur wenn genau ein Kind ab 14 bzw. junger Erwachsener verdienen kann
  // (wie keEins beim Kinderzuschlag). hoch = false: Brutto = ausgezahlter Betrag (sicher zu niedrig, also Freibetrag sicher nicht zu hoch);
  // hoch = true: Brutto aus dem Netto geschätzt (Steuerklasse I; in betrieblicher Ausbildung volle Sozialabgaben ohne Übergangsbereich,
  // § 20 Abs. 2a letzter Satz SGB IV, https://www.gesetze-im-internet.de/sgb_4/__20.html, Abruf 12.12.2026). Die Karte zeigt die Spanne beider Rechnungen.
  // Abs. 2b gilt nur unter 25 in Schule, Studium, Ausbildung oder Freiwilligendienst. Sicher bei jungen Erwachsenen (Frage „18 bis 24 in
  // Ausbildung oder Studium“) und bei der Antwort „ein Kind in Schule/Studium“ bzw. „in betrieblicher Ausbildung“. Sonst (Kind 14 bis 17 ohne
  // diese Antwort) kann es auch ein Job ohne Schule sein: untere Grenze mit dem normalen Freibetrag (100 €, 20 % / 30 % / 10 %, § 11b Abs. 2
  // Satz 1, Abs. 3 SGB II), obere mit Abs. 2b (Prüfung 12.12.2026; Fallbibliothek F299).
  // Obergrenze der 10-%-Stufe (§ 11b Abs. 3 Satz 3 SGB II): 1.500 € statt 1.200 €, wenn in der Bedarfsgemeinschaft ein minderjähriges Kind
  // lebt (BA Fachliche Weisungen §§ 11–11b Rz. 11.158: „gilt stets, wenn in der BG ein minderjähriges Kind (auch Stiefkind) vorhanden ist“,
  // Rz. 11.159: ein Tag im Monat reicht; https://www.arbeitsagentur.de/datei/fw-p11-11b-sgb-ii-stand-01072023_ba044381.pdf, Stand 24.10.2024,
  // und https://www.gesetze-im-internet.de/sgb_2/__11b.html, Abruf 12.12.2026; Fable-Rechtsprüfung PR #341, bis dahin immer 1.200 €).
  // Verdienendes Kind 18–24 mit minderjährigem Geschwister: sicher 1.500 €. Verdienendes Kind 14–17 ohne weiteres minderjähriges Kind: es ist
  // selbst das minderjährige Kind der BG, der Wortlaut ist unklar -> untere Grenze 1.200 €, obere 1.500 € (vorsichtig). Sonst 1.200 €.
  // Kinderzuschlag (keEins) bleibt bei 1.200 € (DA-KiZ C.2.2.1), offen.
  function kindDeckel1500(h, hoch) {
    const earnerMinder = (h.kids14 || 0) === 1 && !(h.young || 0);
    const andere = (h.kids || 0) - (earnerMinder ? 1 : 0);
    return andere > 0 || (hoch && earnerMinder);
  }
  function kindFreiSGB2(h, hoch) {
    const ke = h.kindEink || 0;
    if ((h.kids14 || 0) + (h.young || 0) !== 1 || !ke) return h.minijob;
    const in2b = (h.young || 0) > 0 || h.ausbildung === 'kind' || h.ausbildung === 'kindBetrieb';
    if (!in2b && !hoch) return sgb2Freibetrag(ke, kindDeckel1500(h, false));
    if (ke <= h.minijob) return h.minijob;
    const brutto = hoch ? bruttoAusNetto(ke, { stkl: 1, heute: h.heute, ohneUebergang: h.ausbildung === 'kindBetrieb', genau: true }) : ke;
    return Math.max(h.minijob, sgb2Freibetrag2b(brutto, kindDeckel1500(h, hoch), h.minijob));
  }
  // Weitere Mehrbedarfe (SGB II und SGB XII gleich): Schwangerschaft 17 % ab der 13. Woche (§ 21 Abs. 2 / § 30 Abs. 2),
  // dezentrale Warmwasserbereitung (§ 21 Abs. 7 / § 30 Abs. 7). Kostenaufwändige Ernährung (§ 21 Abs. 5 / § 30 Abs. 5) hängt von der
  // Krankheit ab (Empfehlungen des Deutschen Vereins) und wird nur als „möglich“ berücksichtigt.
  function mehrAllg(h, nurEigen, regelEigen) {
    const rErw = h.adults === 2 && !nurEigen ? R.regelbedarf.partner : R.regelbedarf.alleinstehend;
    const schw = h.schwanger ? R.mehr.schwanger * (nurEigen ? regelEigen : rErw) : 0;
    let ww = 0, wwEltern = 0;
    if (h.warmwasser) {
      if (nurEigen) ww = R.mehr.ww.erw * regelEigen;
      else {
        wwEltern = R.mehr.ww.erw * h.regelElt;
        const mitte = h.kids - h.kidsU6 - h.kids14;
        ww = wwEltern + R.mehr.ww.erw * h.young * R.regelbedarf.jungErwachsener + R.mehr.ww.kind14 * h.kids14 * R.regelbedarf.kind14 +
          R.mehr.ww.kind * mitte * R.regelbedarf.kind + R.mehr.ww.kind0 * h.kidsU6 * R.regelbedarf.kind0;
      }
    }
    const ern = h.ernaehrung ? R.mehr.ernaehrung * R.regelbedarf.alleinstehend : 0;
    const tx = (schw ? [['mehr.schwanger', { betrag: eur(schw) }]] : []).concat(ww ? [['mehr.warmwasser', { betrag: eur(ww) }]] : [], ern ? [['mehr.ernaehrung']] : []);
    return { fest: schw + ww, eltern: schw + wwEltern, offen: ern, tx, schw, ww, wwEltern };
  }

  // Regelsatz der Person mit Behinderung: Kind unter 18 (Stufe 4), erwachsenes Kind im Haushalt (Stufe 3), erwachsene Person (Stufe 1 oder 2)
  function regelBhPerson(h) {
    if (h.bhPerson === 'minder') return R.regelbedarf.kind14;
    if (h.bhPerson === 'erwVor25' && h.young > 0) return R.regelbedarf.jungErwachsener;
    if (h.bhPerson) return h.adults === 2 ? R.regelbedarf.partner : R.regelbedarf.alleinstehend;
    return 0;
  }
  // Mehrbedarfe wegen Behinderung im Grundsicherungsgeld (SGB II): fest = sicher anzusetzen, offen = möglich (Alter oder Erwerbsfähigkeit unbekannt)
  function mehrBehSGB2(h) {
    const rp = regelBhPerson(h);
    let fest = 0, offen = 0;
    if (h.teilhabe && !h.wfbm) {
      if (h.bhPerson === 'minder') offen += R.mehr.teilhabe * rp; // nur ab 15 Jahren (§ 23 Nr. 2 SGB II)
      else if (h.bhPerson) fest += R.mehr.teilhabe * rp;           // § 21 Abs. 4 SGB II
    }
    // Merkzeichen G bei nicht erwerbsfähigen Kindern ab 15 bzw. befristet voll erwerbsgeminderten Erwachsenen (§ 23 Nr. 4 SGB II)
    if (h.mzG && (h.bhPerson === 'minder' || h.bhPerson === 'erwVor25')) offen += Math.max(0, R.mehr.g * rp - (h.teilhabe ? R.mehr.teilhabe * rp : 0));
    return { fest, offen };
  }
  // Einkommen der Eltern nach Abzügen (§ 11b SGB II): Freibetrag für Arbeit, Versicherungspauschale, Elterngeld-Freibetrag
  const einkTeile = (h) => ({ netto: h.netto, frei: haushaltsFreibetrag(h), eg: h.egFreiSGB || 0, pausch: h.vPausch || 0, unterhalt: h.uzSGB || 0, summe: elternEinkSGB2(h) }); // Rechenweg
  const elternEinkSGB2 = (h) => Math.max(0, h.netto - haushaltsFreibetrag(h) - (h.egFreiSGB || 0) - (h.vPausch || 0) - (h.uzSGB || 0));
  // Kinderzuschlag, § 6a Abs. 6 BKGG: Übersteigt das Einkommen der Eltern ihren Bedarf, mindert Einkommen aus Arbeit den Kinderzuschlag
  // um 45 %, anderes Einkommen (Rente, Arbeitslosengeld I, Krankengeld, Elterngeld) in voller Höhe. Die Überschreitung gilt als durch das
  // Arbeitseinkommen verursacht, außer das andere Einkommen übersteigt den Bedarf schon allein.
  // Netto je Einkommen. Liste: wie eingegeben. Ohne Liste kennt die App nur das Netto des Haushalts: Lohn der einen und anderes Einkommen
  // (Rente, Arbeitslosengeld, Krankengeld, Elterngeld, Unterhalt) der anderen Person: das andere Einkommen zählt mit seinem Betrag (ausgezahlte
  // Beträge sind netto; bei der Rente eher etwas zu hoch, also die vorsichtige Seite), der Lohn mit dem Rest. Sonst anteilig nach dem Brutto.
  // Bis 01.12.2026 immer anteilig: Mehr Lohn verschob dann Netto von der Rente zum Lohn, und Kinderzuschlag oder Wohngeld konnten mit mehr
  // Einkommen steigen (Eigenschaftstest, Zufallsgenerator mit voller Periode).
  const LOHNART = { lohn: 1, wfbm: 1, ohne: 1 };
  function nettosJe(h) {
    const pers = h.pers || [['lohn', h.brutto]];
    if (h.liste) return pers.map((x) => x[2]);
    const sumB = pers.reduce((a, x) => a + x[1], 0);
    const anteilig = () => pers.map((x) => (sumB > 0 ? h.netto * x[1] / sumB : h.netto / pers.length));
    const iL = pers.findIndex((x) => x[0] === 'lohn' && x[1] > 0);
    if (pers.length !== 2 || iL < 0 || LOHNART[pers[1 - iL][0]] || !(pers[1 - iL][1] > 0)) return anteilig();
    const andere = Math.min(pers[1 - iL][1], h.netto);
    const out = [0, 0]; out[1 - iL] = andere; out[iL] = h.netto - andere;
    return out;
  }
  // Teil der Versicherungspauschale, der auf anderes Einkommen (Rente, Arbeitslosengeld, Krankengeld, Elterngeld) entfällt: Absetzbeträge
  // mindern das Einkommen der Person, für die sie gelten (§ 11b Abs. 1 SGB II). Die Pauschale der Person mit Werkstattlohn mindert deren
  // Werkstattlohn (zählt beim Kinderzuschlag wie Arbeit), nicht die Rente des Partners. Bis 01.12.2026 minderte die ganze Pauschale des Haushalts
  // das andere Einkommen; der Kinderzuschlag war bei Werkstattlohn und Rente/ALG/Krankengeld des Partners um rund 15 € zu hoch (Raster-Test).
  function vPauschAndere(h) {
    const pers = h.pers || [];
    if (!h.liste) return pers.reduce((a, x) => a + (!LOHNART[x[0]] && x[1] > 0 ? Math.min(x[1], R.versPauschale) : 0), 0);
    return [1, 2].reduce((a, p) => {
      const e = pers.filter((x) => x[5] === p);
      const anders = e.reduce((s, x) => s + (x[0] !== 'lohn' && x[0] !== 'ohne' ? x[1] : 0), 0);
      const nichtArbeit = e.reduce((s, x) => s + (!LOHNART[x[0]] ? x[1] : 0), 0);
      const lohn = e.reduce((s, x) => s + (x[0] === 'lohn' ? x[1] : 0), 0);
      if (!(anders > 0) || !(nichtArbeit > 0)) return a;
      const pausch = Math.min(anders, Math.max(0, R.versPauschale - lohn)); // wie vPausch: bei Lohn unter 30 € nur der Rest
      return a + pausch * nichtArbeit / anders; // Werkstattlohn und Rente derselben Person: anteilig
    }, 0);
  }
  function kizMinderungEltern(h, bedarf) { return kizMinderungTeile(h, bedarf).minderung; }
  function kizMinderungTeile(h, bedarf) {
    const gesamt = elternEinkSGB2(h);
    const pers = h.pers || [['lohn', h.brutto]];
    const nettos = nettosJe(h);
    const andereRoh = pers.reduce((a, x, i) => a + (x[0] === 'lohn' || x[0] === 'wfbm' || x[0] === 'ohne' ? 0 : nettos[i]), 0);
    const andere = Math.min(gesamt, Math.max(0, andereRoh - (h.egFreiSGB || 0) - vPauschAndere(h)));
    const arbeit = gesamt - andere;
    const voll = andere > bedarf;
    return { gesamt, andere, arbeit, voll, minderung: voll ? andere - bedarf + R.kiz.anrechnung * arbeit : R.kiz.anrechnung * Math.max(0, gesamt - bedarf) };
  }
  // Grobe Schätzung als Betrag, auf 10 € gerundet (kaufmännisch). Erst auf Cent runden: Summen und Differenzen in Gleitkomma ergeben sonst
  // z. B. 184,99999999999994 statt 185 € und runden falsch ab (Rastertest 3 Mio., main 877c63f, 01.12.2026; Ursache seit 02.12.2026 in
  // der App behoben statt im Test geduldet, R6 der Verkaufsreife-Prüfung).
  const r10 = (x) => Math.round(Math.round(x * 100) / 1000) * 10;
  // Vermögen knapp über einer Grenze (höchstens 10 % darüber): Hinweis, neu zu prüfen, sobald es darunter sinkt (Verkaufsreife-Prüfung
  // 02.12.2026, Inhalt Fall 10: 13.000 € bei 12.500 €). Die 10 % sind keine Rechtsgröße, nur die Schwelle für den Hinweis; die Stufe bleibt.
  const vermBald = (verm, grenze) => (verm > grenze && verm <= grenze * 1.1 ? [['verm.bald', { g: eur(grenze) }]] : []);
  // EU-Staatsangehörige: Leistungsausschluss, wenn das Aufenthaltsrecht nur aus der Arbeitsuche folgt oder fehlt (§ 7 Abs. 1 Satz 2
  // SGB II, § 23 Abs. 3 SGB XII). Rückausnahme: Arbeitnehmer oder Selbstständige (unionsrechtlicher Status) und nach 5 Jahren
  // gewöhnlichem Aufenthalt (§ 7 Abs. 1 Satz 4 SGB II). Die App fragt Arbeit und Aufenthaltsdauer; die genaue Prüfung macht die Stelle.
  const euAusschluss = (h) => h.eu && !h.euJahre5 && !h.euArbeit && !h.selbst && !(h.erwerb && h.brutto > 0);
  // Aufenthalt „Asylverfahren oder Duldung“ (h.asyl, umfasst Aufenthaltsgestattung, Duldung und Ausreisepflicht, § 1 Abs. 1 Nr. 1, 4, 5
  // AsylbLG): Wo das Gesetz Gestattung und Duldung verschieden behandelt oder die Lage unklar ist, höchstens „möglich“ mit Hinweis vorn.
  // „Unwahrscheinlich“ und „bekommst du schon“ bleiben.
  // hoechstensMoeglich: „wahrscheinlich“ wird „möglich“, Hinweis key vorn; „unwahrscheinlich“ und „bekommst du schon“ bleiben.
  const hoechstensMoeglich = (r, key) => (r.level !== 'ja' && r.level !== 'vielleicht' ? r : mk(r.id, 'vielleicht', r.level === 'ja' ? 'vielleicht' : r.hl, [[key]].concat(r.tx)));
  const asylHoechstens = (h, r, key) => (h.asyl ? hoechstensMoeglich(r, key) : r);
  // Vermögen nach dem SGB XII (Grundsicherung im Alter, Hilfe zur Pflege, Blindenhilfe) und BAföG: ein Auto zählt mit, außer es wird
  // wegen einer Behinderung oder für die Arbeit gebraucht (§ 90 Abs. 2 Nr. 5 SGB XII bzw. Härte; § 27 BAföG). Im SGB II ist ein
  // angemessenes Auto je erwerbsfähiger Person geschützt (§ 12 SGB II).
  // Ein angemessenes Auto ist auch im SGB XII geschützt (§ 90 Abs. 2 Nr. 10 SGB XII seit 1.1.2023); über dem Prüfwert nur „möglich“ (besondere())
  const vermSGB12 = (h) => h.vermoegen;

  // Freibetrag des Haushalts: je Person einzeln, nur bei Einkommen aus Arbeit
  // Der Freibetrag gilt je Person und nur für Einkommen aus Arbeit (§ 11b Abs. 3 SGB II), nicht für Rente,
  // Arbeitslosengeld I oder Krankengeld. erwerb: erste Person (bei Alleinstehenden der ganze Haushalt), erwerb2: zweite Person.
  function haushaltsFreibetrag(h) {
    const mk_ = h.kids > 0;
    // Liste: je Person aus der Summe ihrer Löhne (mehrere Jobs einer Person: ein Freibetrag, BA-FW Rz. 11.15), nicht aus Rente,
    // Unterhalt oder Werkstattlohn derselben Person
    const lohnVon = (p) => h.pers.filter((x) => x[0] === 'lohn' && x[5] === p).reduce((a, x) => a + x[1], 0);
    const b1 = h.liste ? lohnVon(1) : h.brutto - h.brutto2;
    const f1 = h.erwerb ? (h.azubi2b === 'ja' ? sgb2Freibetrag2b(b1, mk_, h.minijob) : sgb2Freibetrag(b1, mk_)) : 0;
    const f2 = h.adults === 2 && h.erwerb2 ? sgb2Freibetrag(h.liste ? lohnVon(2) : h.brutto2, mk_) : 0;
    // Höchstens das Netto aus Arbeit der Person: Der Grundabsetzbetrag (auch der erhöhte nach Abs. 2b) darf nur vom Erwerbseinkommen
    // abgezogen werden, ein nicht genutzter Rest geht nicht auf Rente, Krankengeld usw. über (FW BA §§ 11-11b SGB II, Stand 24.10.2024,
    // Rz. 11.153 und 11.155, https://www.arbeitsagentur.de/datei/fw-p11-11b-sgb-ii-stand-01072023_ba044381.pdf, Abruf 01.12.2026).
    // Bis 01.12.2026 konnte der Freibetrag (vom Brutto gerechnet) das Netto übersteigen und minderte dann anderes Einkommen; beim
    // Kinderzuschlag stieg so der Betrag mit mehr Lohn (Eigenschaftstest „Paar-Liste“, Azubi unter 25 mit Lohn 437 € brutto / 328 € netto).
    if (!h.pers || !(h.netto >= 0)) return f1 + f2;
    const nettos = nettosJe(h);
    const nettoLohn = (p) => h.pers.reduce((a, x, i) => a + (x[0] === 'lohn' && (h.liste ? x[5] : i + 1) === p ? nettos[i] : 0), 0);
    return Math.min(f1, nettoLohn(1)) + (f2 > 0 ? Math.min(f2, nettoLohn(2)) : 0);
  }

  // BAföG dem Grunde nach möglich (Altersgrenze 45 bei Beginn, § 10 Abs. 3 BAföG): genau mit Geburtsjahr, sonst nach Altersgruppe
  const bafoegAlter = (h) => (h.alterJahre ? h.alterJahre < 45 : (h.gruppe === '' || h.gruppe === '<30' || h.gruppe === '30-39'));

  // ---------------------------------------------------------------
  // Kindergeld
  // ---------------------------------------------------------------
  function kindergeld(h) {
    const id = 'kindergeld';
    // § 32 Abs. 4 EStG: auch arbeitslos gemeldet bis 21, Freiwilligendienst, Ausbildungsplatzsuche, Übergangszeit bis 4 Monate;
    // nach der ersten Ausbildung höchstens 20 Stunden Arbeit in der Woche (Satz 2, 3)
    // Volljähriges Kind mit Behinderung (vor 25 eingetreten): eigene Karte kgBeh, hier nur der Verweis (Vollprüfung familie B23)
    if (h.children === 0 && h.bhPerson === 'erwVor25') return mk(id, 'nein', 'keinKind', [['kindergeld.sieheBeh']]);
    // Baby kommt bald: Kindergeld nach der Geburt beantragen (Vollprüfung familie, Fable Nr. 11)
    if (h.children === 0) return mk(id, 'nein', 'keinKind', [['kindergeld.keinKind'], ['kindergeld.mehr']].concat(h.baby === 'bald' ? [['kindergeld.babyBald']] : []));
    // Kindergeld läuft schon: Hinweis auf das Landeserziehungsgeld nur, wenn Sachsen angegeben ist (ohne Bundesland nur bei „wahrscheinlich“)
    if (h.bezug.kindergeld) return mk(id, 'na', 'na', [['kindergeld.na']].concat(h.land === 'SN' ? lerzg(h) : []));
    // § 62 Abs. 2 EStG: Ausländerinnen und Ausländer nur mit bestimmten Aufenthaltstiteln; im Asylverfahren oder mit Duldung meist nicht
    if (h.asyl) return mk(id, 'vielleicht', 'vielleicht', [['kindergeld.asyl']]);
    // Familiengeld/Krippengeld (Art. 9a BayFamGG, GVBl. 2025 S. 570; Art. 29 Abs. 2 BayKiBiG n. F., GVBl. 2026 S. 401): nur Kinder, die bis
    // 31.12.2024 geboren sind, bis zum 3. Geburtstag. Darum nur mit Kind unter 6 und nur bis Ende 2027 (Vollprüfung familie B12).
    // Das Baby (jünger als 14 Monate, also ab 2025 geboren) bekommt sicher kein Familiengeld: nur mit einem weiteren Kind unter 6
    // (Gegenprüfung 25.11.2026, Nr. 8)
    const bay = (!h.land || h.land === 'BY') && h.kidsU6 > (h.babyDa || 0) && h.heute < 2028;
    const tx = [['kindergeld.ja', { kg: eur(kindergeldFuer(h.heute)) }], ['kindergeld.mehr']].concat(bay ? [['kindergeld.familiengeld', { betrag: eur(R.famgeld.betrag), ab3: eur(R.famgeld.ab3), krippe: eur(R.famgeld.krippe) }]] : [], lerzg(h));
    // § 62 Abs. 1a EStG (https://www.gesetze-im-internet.de/estg/__62.html, Abruf 24.11.2026): EU-Bürger ohne Arbeit in den ersten 3 Monaten
    // nicht, danach nur mit Freizügigkeitsrecht nach § 2 Abs. 2 oder 3 FreizügG/EU, nicht allein zur Arbeitsuche: höchstens „möglich“
    // (Vollprüfung familie B8; bis 24.11.2026 „wahrscheinlich“).
    if (euAusschluss(h)) return mk(id, 'vielleicht', 'vielleicht', [['kindergeld.euOhne']].concat(tx));
    // Kind ab 18 und „niemand in Ausbildung“: Kindergeld nur unter Bedingungen (§ 32 Abs. 4 EStG) → höchstens „möglich“, wenn es kein Kind unter 18 gibt;
    // immer mit der Bitte, beide Angaben zu prüfen (Test [kl-jung])
    if (h.jungOffen && h.kids === 0) return mk(id, 'vielleicht', 'vielleicht', [['kindergeld.jungOffen']].concat(tx, !h.eu ? [['familie.titel']] : []));
    if (h.jungOffen) tx.unshift(['kindergeld.jungOffen']);
    // § 62 Abs. 2 EStG: Drittstaatsangehörige nur mit bestimmten Titeln (Hinweis wie beim UVG, Vollprüfung familie B9)
    return mk(id, 'ja', 'ja', tx.concat(!h.eu ? [['familie.titel']] : []));
  }

  // Sächsisches Landeserziehungsgeld (R.lerzg): Hinweis bei einem Kind unter 6 (Bezug im 2. oder 3. Lebensjahr),
  // nur wenn das Bundesland (aus der Postleitzahl) Sachsen ist (Entscheidung David 25.11.2026)
  function lerzg(h) {
    if (!(h.kidsU6 > 0) || h.land !== 'SN') return [];
    return [['kindergeld.lerzg', { a: eur(R.lerzg.k1), b: eur(R.lerzg.k2), c: eur(R.lerzg.k3) }]];
  }

  // ---------------------------------------------------------------
  // Wohngeld
  // ---------------------------------------------------------------
  // Aufenthaltsgestattung und Duldung sind wohngeldberechtigt (§ 3 Abs. 5 Satz 1 Nr. 2 und 4 WoGG,
  // https://www.gesetze-im-internet.de/wogg/__3.html, Abruf 20.11.2026). Ausgeschlossen ist nur, wer Grundleistungen oder Leistungen in
  // besonderen Fällen nach dem AsylbLG bekommt (§ 7 Abs. 1 Satz 1 Nr. 8 WoGG, https://www.gesetze-im-internet.de/wogg/__7.html,
  // Abruf 20.11.2026). Bezug fragt die App als Einkommensart „Asylbewerberleistungen“ ab (h.asylBezug): dann „unwahrscheinlich“ mit
  // Hinweis aufs Sozialamt. Ohne diese Auswahl rechnet die App normal, auch „wahrscheinlich“ (§ 3 Abs. 5 WoGG; Entscheidung David,
  // 20.11.2026), mit Hinweis vorn. Ausreisepflichtig ohne Duldung: in § 3 Abs. 5 Satz 1 Nr. 1 bis 6 WoGG nicht genannt, also nicht
  // wohngeldberechtigt (der Hinweis nennt das).
  function wohngeld(h) {
    // Ausreisepflichtig ohne Duldung: in § 3 Abs. 5 Satz 1 Nr. 1 bis 6 WoGG nicht genannt (Freizügigkeit, Aufenthaltstitel oder Duldung,
    // völkerrechtliches Abkommen, Aufenthaltsgestattung, heimatlose Ausländer, Befreiung vom Titel), also nicht wohngeldberechtigt
    // (https://www.gesetze-im-internet.de/wogg/__3.html, Abruf 20.11.2026)
    if (h.ausreise) return mk('wohngeld', 'nein', 'ausschluss', [['wohngeld.ausreise']]);
    if (h.asylBezug) return mk('wohngeld', 'nein', 'ausschluss', [['wohngeld.asylBezug']]);
    const r0 = wohngeld0(h);
    const r1 = sozialamtKind(h) ? ohneKindBetrag(r0, 'wohngeld.kindGsa') : r0;
    const r = wgReform27(h, r1);
    return h.asyl && (r.level === 'ja' || r.level === 'vielleicht') ? { ...r, tx: [['wohngeld.asyl']].concat(r.tx) } : r;
  }
  // Wohngeldreform 2027 (Gesetzes-Wächter, Nachprüfung Fable PR #373, Stand 15.12.2026): Bundestag-Beschluss 11.12.2026 nach der
  // Beschlussempfehlung BT-Drs. 21/9694 (09.12.2026), Bundesrat 18.12.2026, Inkrafttreten geplant 01.01.2027 (neue Mietenstufen, Werbungskosten
  // pauschal, Einkommenskatalog). Bis die neuen Werte nach Verkündung eingepflegt und durch Fable geprüft sind (R.wohngeld.werte2027 === true),
  // rechnet der Check ab dem Rechendatum 01.01.2027 kein sicheres Ergebnis: „wahrscheinlich“ wird „möglich“, kein geschätzter Betrag, Hinweis
  // wohngeld.reform27 vorn. „Eher nicht“ und Ausschlüsse bleiben. Test [wg-reform27-check].
  // Nachprüfung Fable PR #375 (A3): Grenze/Mietenstufe mit „Stand 2026“; Hinweis auch bei „eher nicht“ wegen Einkommens (wohngeld.reform27nein);
  // statt „Du liegst im Grenzbereich“ (wohngeld.vielleicht) bei einem früheren „wahrscheinlich“ nur der eigene Hinweis; ab Dezember 2026 Vorab-Hinweis
  // für Anträge, die erst 2027 entschieden werden (§ 41 Abs. 1 WoGG, https://www.gesetze-im-internet.de/wogg/__41.html, abgerufen 15.12.2026).
  // Seit 19.12.2026 eingepflegt (R.wogg2027): ab 2027 rechnet der Check mit den neuen Regeln (wg27) und sagt das (wohngeld.neu27); die Vorsicht
  // unten greift nur noch, wenn der Schalter wieder aus ist (wgAb27).
  function wgAb27(h) { return Number(h.heute) >= 2027 && !wg27(h.heute); }
  function wgReform27(h, r) {
    const offen = r.level === 'ja' || r.level === 'vielleicht';
    if (wg27(h.heute)) return Number(h.heute) < 2028 && (offen || (r.level === 'nein' && (r.hl === 'einkoHoch' || r.hl === 'vermHoch'))) ? { ...r, tx: r.tx.concat([['wohngeld.neu27']]) } : r;
    if (!wgAb27(h)) return offen && Number(h.heute) >= 2026 + 11 / 12 - 1e-9 ? { ...r, tx: r.tx.concat([['wohngeld.reform27bald']]) } : r;
    const stand = (tx) => tx.reduce((o, x) => o.concat([x], Array.isArray(x) && /^wohngeld\.grenze(Stufe|Ohne)$/.test(x[0]) ? [['wohngeld.stand2026']] : []), []);
    if (r.level === 'nein' && r.hl === 'einkoHoch') return { ...r, tx: [['wohngeld.reform27nein']].concat(stand(r.tx)) };
    if (!offen) return r;
    const tx = stand(r.tx.filter((x) => !(Array.isArray(x) && (/^schaetz\./.test(x[0]) || x[0] === 'wohngeld.ja'))));
    return { ...r, level: 'vielleicht', hl: r.level === 'ja' ? 'vielleicht' : r.hl, tx: [['wohngeld.reform27']].concat(tx) };
  }
  // Einkommen nach §§ 14-17a WoGG und Grenzwerte (Formel § 19 WoGG) für die Wohngeld-Karte und die Wohngeld-Schätzung beim Kinderzuschlag
  function wgEinkommen(h) {
    const stufen = h.stufe ? [h.stufe, h.stufe] : [1, 7];
    // Höchstes Einkommen Y (nach Pauschalabzug und Freibeträgen) mit der tatsächlichen Miete (Formel § 19 WoGG):
    // vorsichtig für "wahrscheinlich" mit 90 % der Bruttokaltmiete, für "möglich" mit 100 %
    const yMaxHi = wgYmax(h.persons, wgMiete(stufen[1], h.persons, h.miete, 1, h.heizkosten), wgMin(h.heute).roh);
    // „wahrscheinlich“ nur, wenn auch ungerundet mindestens 10 € (ab 2027: 15 €) herauskommen (WG_SICHER_ROH, 10-€-Grenze; bis 12.12.2026 9,50 €)
    const yMaxJa = wgYmax(h.persons, wgMiete(stufen[0], h.persons, h.miete, h.heizkosten ? 1 : 0.9, h.heizkosten), wgMin(h.heute).sicher);
    // Pauschalabzug je Person und Einkommensart (§ 16 WoGG): Lohn 10-30 %, Rente und Krankengeld 10-20 %, ALG I und Elterngeld 0 %
    const pers = h.pers || [['lohn', h.brutto]];
    let sumB = 0, yA = 0, yB = 0;
    // Nur der ausgezahlte Betrag bekannt: Steuern und Beiträge sind schon abgezogen, das Brutto nach § 16-Abzug liegt nahe daran
    // Elterngeld bis 300 € je Person ist gar kein Einkommen (§ 10 Abs. 1 BEEG): nur der Teil darüber zählt, mit Pauschalabzug
    // Werbungskosten-Pauschbetrag (§ 14 Abs. 1 WoGG i. V. m. § 9a EStG): Lohn und Werkstattlohn 1.230 €, Renten 102 € im Jahr.
    // Nicht bei Selbstständigen (Gewinn ist schon nach Betriebsausgaben) und nicht bei Lohnersatzleistungen.
    // Pauschbeträge gelten einmal je Person, nicht je Einkommen (§ 9a Satz 1 Nr. 1 Buchst. a EStG: 1.230 € für alle Löhne; Nr. 3: „insgesamt“
    // 102 € für Renten und Unterhalt mit Realsplitting); in der Reihenfolge der Liste verbraucht (Hauptfeld zuerst).
    // § 16 WoGG: der Abzug (je 10 % für Steuer, KV/PV, RV) gilt je Person für ihr ganzes Einkommen (WoGVwV Nr. 16.11-16.13). Für „möglich“
    // deshalb der höchste obere Abzug der Person auf alle ihre Einkommen; für „wahrscheinlich“ bleibt der vorsichtige Wert je Einkommen.
    const persNr = (x, i) => (h.liste ? x[5] : i + 1);
    // h.wgAbzugFest { Person: Anteil }: Die Fachkraft hat angegeben, was die Person zahlt (je 10 % für Steuern vom Einkommen, Kranken- und Pflegeversicherung,
    // Rentenversicherung, § 16 WoGG). Dann ein fester Abzug auf das ganze Einkommen der Person statt der Spanne. Nur bei bekanntem Brutto. Test [wg-abzug-fest]
    const fest = (x, p) => (h.wgAbzugFest && !x[3] && typeof h.wgAbzugFest[p] === 'number' ? h.wgAbzugFest[p] : null);
    const tab = (x, p) => (fest(x, p) != null ? [fest(x, p), fest(x, p)] : (x[3] ? R.wgAbzugAuszahlung[x[0]] : R.wgAbzug[x[0]]) || R.wgAbzug.lohn);
    const abHi = {};
    pers.forEach(function (x, i) { const p = persNr(x, i); if (x[1] > 0) abHi[p] = Math.max(abHi[p] || 0, tab(x, p)[1]); });
    const wkL = { 1: R.wgWerbung.lohn / 12, 2: R.wgWerbung.lohn / 12 }, wkR = { 1: R.wgWerbung.rente / 12, 2: R.wgWerbung.rente / 12 };
    const wkTeil = pers.map(function (x, i) {
      const p = persNr(x, i), topf = x[4] ? null : x[0] === 'lohn' || x[0] === 'wfbm' ? wkL : x[0] === 'rente' ? wkR : null;
      if (!topf) return 0;
      const t = Math.min(topf[p], x[1]); topf[p] -= t; return t;
    });
    let wkSum = 0, wkSumLo = 0;
    const teile = []; // je Einkommen für den Rechenweg: lo = yPess, hi = yOpt
    // Ab 2027 (§ 14 Abs. 1 Satz 3 Nr. 2 WoGG n. F.): pauschal besteuerter Minijob ohne Abzug von Werbungskosten. Ob der Minijob pauschal oder nach der
    // Steuerkarte besteuert wird, weiß die App nicht: Pauschbetrag dann nur für „möglich“
    const neu = wg27(h.heute), lohnP = {};
    pers.forEach(function (x, i) { if (x[0] === 'lohn' && !x[4]) { const p = persNr(x, i); lohnP[p] = (lohnP[p] || 0) + x[1]; } });
    pers.forEach(function (x, i) {
      const p = persNr(x, i), t = tab(x, p);
      const mini = neu && x[0] === 'lohn' && !x[4] && lohnP[p] <= h.minijob;
      const ab = [t[0], Math.max(t[1], abHi[p] || 0)];
      const wkHier = wkTeil[i]; wkSum += wkHier; if (!mini) wkSumLo += wkHier;
      // Elterngeld: 300 € frei, bei ElterngeldPlus 150 €, je Kind der Geburt (§ 10 Abs. 1, 3, 4 BEEG; siehe derive egFrei): vorsichtig der kleinere
      const egF = x[0] === 'eg' && h.egFreiJe && h.egFreiJe[i] ? h.egFreiJe[i] : { wgLo: R.elterngeldFrei * (h.egMehr || 1), wgHi: R.elterngeldFrei * (h.egMehr || 1) };
      const zaehlt = x[0] === 'eg' ? Math.max(0, x[1] - egF.wgLo) : x[1] - (mini ? 0 : wkHier);
      const zaehltOpt = x[0] === 'eg' ? Math.max(0, x[1] - egF.wgHi) : x[1] - wkHier;
      // Unterhalt für sich selbst: mit Realsplitting sonstige Einkünfte (§ 22 Nr. 1a EStG) nach Werbungskosten-Pauschbetrag 102 € (§ 9a Satz 1
      // Nr. 3 EStG, zusammen mit Renten derselben Person), sonst voll (§ 14 Abs. 2 Nr. 19 und 20 WoGG). Die App weiß das nicht: Pauschbetrag
      // nur für „möglich“ (yB), aus dem Rest, den die Renten der Person nicht verbraucht haben.
      let wkOpt = 0;
      if (x[0] === 'unt') { wkOpt = Math.min(wkR[p], x[1]); wkR[p] -= wkOpt; }
      sumB += zaehlt; yA += zaehlt * (1 - ab[0]); yB += (zaehltOpt - wkOpt) * (1 - ab[1]);
      const eg = x[0] === 'eg';
      teile.push({ art: x[0], selbst: !!x[4], person: p, b: x[1], lo: { wk: eg || mini ? 0 : wkHier, eg: eg ? x[1] - zaehlt : 0, quote: ab[0], y: zaehlt * (1 - ab[0]) },
        hi: { wk: (eg ? 0 : wkHier) + wkOpt, eg: eg ? x[1] - zaehltOpt : 0, quote: ab[1], y: (zaehltOpt - wkOpt) * (1 - ab[1]) } });
    });
    const wA = sumB > 0 ? yA / sumB : 0.9, wB = sumB > 0 ? yB / sumB : 0.7;
    // Anzeige als Grenze für das Brutto (bzw. den ausgezahlten Betrag bei ALG I und Elterngeld), Werbungskosten wieder dazu
    const lo = yMaxJa / wA + wkSumLo, hi = yMaxHi / wB + wkSum; // lo: Grenze für „wahrscheinlich“ (10 € ungerundet), hi: für „möglich“ (9,50 €)

    let freib = 0, freibOpt = 0; // freibOpt: zusätzlicher Freibetrag, der nur möglich ist
    // § 17 Nr. 1 WoGG: 1.800 €/Jahr je schwerbehindertem Haushaltsmitglied mit GdB 100, oder GdB unter 100 (ab 50) bei Pflegebedürftigkeit
    // (nicht bei vollstationärer Pflege). Pflegegrad allein ohne Schwerbehinderung gibt den Freibetrag nicht. Die App kennt nur eine Person mit Behinderung.
    // Ab 2027 (§ 17 Nr. 1 WoGG n. F.): GdB 100 oder mindestens Pflegegrad 3 – der Pflegegrad reicht allein, Pflegegrad 1 oder 2 nicht mehr.
    if (gdbNum(h) === 100 || (neu ? h.pflegegrad >= R.wogg2027.freiPG : gdbNum(h) >= 50 && h.pflegegrad > 0)) freib += R.wohngeld.freibetragBehinderungMonat;
    // weitere Personen im Haushalt mit GdB 100 oder Schwerbehinderung und Pflegegrad: je 1.800 € im Jahr
    // (die App fragt nicht, welchen Pflegegrad sie haben: ab 2027 nur für „möglich“)
    if (neu) freibOpt += (h.bhWeitere || 0) * R.wohngeld.freibetragBehinderungMonat;
    else freib += (h.bhWeitere || 0) * R.wohngeld.freibetragBehinderungMonat;
    if (h.alleinerz) freib += R.wohngeld.freibetragAlleinerzMonat; // § 17 Nr. 3 WoGG: 1.320 € im Jahr, einmal je Haushalt
    // Unterhalt und Unterhaltsvorschuss der Kinder zählen als Einkommen (§ 14 WoGG), ohne Pauschalabzug; eigenes Einkommen
    // der Kinder mit Freibetrag (§ 17 Nr. 4 WoGG); Elterngeld bis 300 € frei (§ 10 Abs. 1 BEEG); Freibeträge nach § 17 WoGG.
    // § 17a WoGG: Grundrentenfreibetrag bei 33 Jahren Grundrentenzeiten (100 € + 30 % des Rests, höchstens 50 % RS1)
    // Betriebs-, Riester- oder private Rente zählt beim Wohngeld wie Rente, bekommt aber keinen Grundrentenfreibetrag
    // Der Freibetrag wird „vom Einkommen aus der gesetzlichen Rente“ abgezogen (§ 17a Abs. 1 Satz 2 WoGG): nie höher als diese Rente (Prüfung 21.11.2026)
    const zusWG = zusatzVerteilt(h, pers.map((x) => x[1]));
    const grFrei = h.grundrente33 ? pers.reduce((a, x, i) => a + (x[0] === 'rente' ? Math.min(Math.max(0, x[1] - zusWG[i]), R.grundrente.sockel + R.grundrente.quote * Math.max(0, x[1] - zusWG[i] - R.grundrente.sockel), R.grundrente.max * R.regelbedarf.alleinstehend) : 0), 0) : 0;
    // Eigenes Einkommen der Kinder (Minijob, Ausbildung): je Kind erst der Arbeitnehmer-Pauschbetrag 1.230 €/Jahr, höchstens bis zur Höhe
    // der Einnahmen (§ 14 Abs. 1 WoGG: positive Einkünfte nach § 2 EStG, bei Minijob „abzüglich der Werbungskosten“; § 9a Satz 1 Nr. 1
    // Buchst. a und Satz 2 EStG), dann der Freibetrag § 17 Nr. 4 WoGG je Kind (höchstens 1.200 €/Jahr). Abruf gesetze-im-internet.de
    // (wogg/__14.html, wogg/__17.html, estg/__9a.html) am 21.11.2026; bestätigt mit dem amtlichen Wohngeldrechner des BMWSB (Differenztest
    // 21.11.2026). Die App kennt nur die Summe: „wahrscheinlich“ (yPess) wie ein einziges verdienendes Kind, „möglich“ (yOpt) verteilt auf
    // alle Kinder ab 6 Jahren und jungen Erwachsenen (je Kind ein Pauschbetrag und ein Freibetrag).
    // Der Freibetrag (höchstens die eigenen Einnahmen, höchstens 100 €) mindert auch anderes Einkommen desselben Kindes (Unterhalt,
    // Waisenrente, Unterhaltsvorschuss), wie im amtlichen Rechner je Haushaltsmitglied. Wem der Unterhalt gehört, weiß die App nicht:
    // nur für die obere Schätzung, höchstens bis zur Höhe dieses Kinder-Einkommens.
    const kindAbzug = R.wgWerbung.lohn / 12 + R.wgKindFrei;
    const kindNOpt = Math.max(1, (h.kids || 0) - (h.kidsU6 || 0) + (h.young || 0)), kindX = (h.kindEink || 0) / kindNOpt;
    // Über der Minijob-Grenze ist der eingegebene Betrag („so viel wie ankommt“) kleiner als der Bruttolohn, von dem das Wohngeld ausgeht
    // (brutto minus Pauschbetrag, dann 10 % je Abzugsart, § 16 WoGG). Vorsichtige Schätzung dort ohne Pauschbetrag, sonst zu günstig.
    // Ab 2027 auch bis zur Minijob-Grenze ohne Pauschbetrag (pauschal besteuerter Minijob, § 14 Abs. 1 Satz 3 Nr. 2 WoGG n. F.)
    const kindAbzugPess = neu || (h.kindEink || 0) > h.minijob ? R.wgKindFrei : kindAbzug;
    const kindPess = Math.max(0, (h.kindEink || 0) - kindAbzugPess);
    const kindOpt = Math.max(-(h.kindZahl || 0), kindNOpt * (Math.max(0, kindX - R.wgWerbung.lohn / 12) * (neu && h.uvgWechsel ? 0.5 : 1) - Math.min(kindX, R.wgKindFrei))); // Wechselmodell ab 2027: zur Hälfte
    const extra = (h.kindZahl || 0) + (h.kapWG || 0) - freib - grFrei;
    // Unterhaltsvorschuss möglich, aber nicht sicher (h.uvgOffen, siehe derive; Befund U1): zählt als Einkommen (§ 14 Abs. 2 Nr. 21 WoGG,
    // https://www.gesetze-im-internet.de/wogg/__14.html, Abruf 21.11.2026), deshalb in der vorsichtigen Schätzung (yPess) mit.
    const yPess = Math.max(0, yA + extra + (h.uvgOffen || 0) + kindPess - (h.uzWGpess || 0)), yOpt = Math.max(0, yB + extra - freibOpt + kindOpt - (h.uzWGopt || 0));

    return { yMaxJa, yMaxHi, lo, hi, yPess, yOpt, teile, freib, grFrei, freibOpt, kindPess, kindOpt };
  }
  // Vorsichtige Schätzung des Wohngelds im Monat (0, wenn eher keins): Einkommen mit kleinem Pauschalabzug (yPess), ohne bekannte
  // Mietenstufe mit Stufe I (kleinster Höchstbetrag). Für die Plausibilitätsprüfung (Nr. 15.01 WoGVwV) und den Kinderzuschlag (§ 6a Abs. 1
  // Nr. 3 BKGG: Hilfebedürftigkeit unter Einbeziehung des Wohngelds, auch fiktiv; DA-KiZ Stand 20.02.2026, C.4.1 Abs. 7,
  // https://www.arbeitsagentur.de/datei/fw-bkgg_ba023130.pdf, Abruf 21.11.2026).
  function wgVorsichtig(h, y) {
    if (h.ausreise || h.asylBezug || h.bezug.grundsicherungsgeld || h.bezug.sozialamt || h.wohnform || !(h.miete > 0)) return 0;
    if (h.vermoegen > wgVermGrenze(h.persons, h.heute)) return 0;
    const yP = y != null ? y : wgEinkommen(h).yPess;
    const M = wgMiete(h.stufe || 1, h.persons, h.miete, 1, h.heizkosten);
    const w = wgBetrag(h.persons, M, yP);
    return w >= wgMin(h.heute).sicher ? wgEnde(h.persons, w, M, h.heute) : 0;
  }
  function wohngeld0(h) {
    const id = 'wohngeld';
    if (h.bezug.grundsicherungsgeld || sozialamtEigen(h)) return mk(id, 'nein', 'ausschluss', [['wohngeld.ausschluss']]);
    // § 27 Abs. 1 WoGG (https://www.gesetze-im-internet.de/wogg/__27.html, Abruf 03.12.2026): neu beantragen bei mehr Haushaltsmitgliedern,
    // Miete mehr als 10 % höher oder Einkommen mehr als 10 % niedriger, wenn das Wohngeld dadurch steigt
    if (h.bezug.wohngeld) return mk(id, 'na', 'na', [['wohngeld.na'], ['wohngeld.neu']]);
    // Bei den Eltern: Wohngeld gibt es nur für den ganzen Haushalt (Antrag der Eltern); im Wohnheim geht die Grundsicherung vor
    if (h.wohnform) return mk(id, 'nein', 'vorausFehlt', [['wohngeld.' + h.wohnform]]);
    const vermLimit = wgVermGrenze(h.persons, h.heute);
    if (h.vermoegen > vermLimit) return mk(id, 'nein', 'vermHoch', [['wohngeld.verm', { n: h.persons, limit: eur(vermLimit) }]].concat(vermBald(h.vermoegen, vermLimit)));

    // § 20 Abs. 2 WoGG: kein Wohngeld, wenn allen Haushaltsmitgliedern BAföG oder BAB dem Grunde nach zusteht
    if (h.ausbildung === 'ich' && h.adults === 1 && h.children === 0 && (!h.babBetrieb || h.babWohnt) && bafoegAlter(h)) {
      return mk(id, 'nein', 'ausschluss', [['wohngeld.ausbildung']]);
    }
    if (h.miete <= 0) return mk(id, 'nein', 'vorausFehlt', [['wohngeld.keineMiete']]);

    const wgE = wgEinkommen(h), { yMaxJa, yMaxHi, lo, hi, yPess, yOpt } = wgE;
    const wgWeg = (seite, stufe) => () => ({ art: 'wohngeld', h, seite, stufe, eink: wgE, y: seite === 'lo' ? yPess : yOpt, M: wgMiete(stufe, h.persons, h.miete, 1, h.heizkosten) });

    const grenze = h.stufe
      ? ['wohngeld.grenzeStufe', { n: h.persons, stufe: roman(h.stufe), lo: eur(lo), hi: eur(hi) }]
      : ['wohngeld.grenzeOhne', { n: h.persons, lo: eur(lo), hi: eur(hi) }];
    const unb = h.stufe ? [] : [['wohngeld.stufeUnbekannt']];

    mitWeg(grenze[1].hi, wgWeg('hi', h.stufe || 7));
    if (yOpt > yMaxHi) return mk(id, 'nein', 'einkoHoch', [['wohngeld.hoch'], grenze].concat(unb));

    let level = yPess <= yMaxJa ? 'ja' : 'vielleicht';
    let hl = level;
    let tx = [[level === 'ja' ? 'wohngeld.ja' : 'wohngeld.vielleicht'], grenze].concat(unb);
    // Grobe Höhe (nur mit bekannter Mietenstufe): Formel § 19 WoGG mit dem Einkommen bei kleinem und großem Abzug
    // Mehr als 12 Personen: Mehrbetrag je weiteres Mitglied (§ 19 Abs. 3 WoGG, siehe wgUeber12)
    let sch = null;
    if (h.stufe) {
      const M = wgMiete(h.stufe, h.persons, h.miete, 1, h.heizkosten);
      const roh = (y) => { const w = wgBetrag(h.persons, M, y); return w >= wgMin(h.heute).sicher ? wgEnde(h.persons, w, M, h.heute) : 0; };
      const a = Math.max(0, r10(roh(yPess))), b = Math.max(0, r10(roh(yOpt)));
      if (b >= 10) sch = a >= 10 && a < b ? ['schaetz.spanne', { a: eur(a), b: eur(b) }] : a >= 10 ? ['schaetz.eins', { a: eur(a) }] : ['schaetz.bis', { b: eur(b) }];
      if (sch) { if (sch[1].a) mitWeg(sch[1].a, wgWeg('lo', h.stufe)); if (sch[1].b) mitWeg(sch[1].b, wgWeg('hi', h.stufe)); tx.push(sch); }
    }

    // Plausibilitätsprüfung Nr. 15.01 WoGVwV (Quelle bei R.wohngeld.mindestAnteil): Einnahmen plus vorsichtig geschätztes Wohngeld
    // (plus Kindergeld) müssen die ganze Miete und 80 % der Regelbedarfe decken, ohne Mehrbedarfe. Vorher (bis 21.11.2026) ohne Wohngeld:
    // Rentner mit 800 bis 1.300 € Rente sahen fälschlich „Einkommen eher zu niedrig“ (Abgleich mit den Musterberechnungen der Stadt Hannover 2025).
    const mittel = h.netto + h.kids * kindergeldFuer(h.heute) + (h.kindZahl || 0) + (h.kindEink || 0) - (h.uzBetrag || 0) + wgVorsichtig(h, yPess);
    const mindest = h.miete + R.wohngeld.mindestAnteil * h.regel;
    if (h.miete > 0 && mittel < mindest) {
      level = 'vielleicht'; hl = 'einkoNiedrig';
      // Vergleich mit dem Schonvermögen der Stelle, die sonst zuständig wäre: Sozialamt nur, wenn die erwachsene Person selbst im Rentenalter
      // oder voll erwerbsgemindert ist (h.emEltern). Ist nur ein Kind in der Werkstatt, bleibt der Elternteil beim Jobcenter (§ 7 Abs. 1 Satz 1,
      // § 12 Abs. 2 SGB II). Bis 24.11.2026 stand hier h.erwerbsgemindert: Karte Wohngeld sagte „Grundsicherung eher nicht“, Karte
      // Grundsicherungsgeld „möglich“. Das ist nicht die Prüfung „erhebliches Vermögen“ nach § 21 Nr. 3 WoGG (die macht vermGrenzen).
      const schonGS = (h.alter || h.emEltern)
        ? R.grundsicherung.schonAllein * h.adults + 500 * h.children
        : R.sgb2.schon[h.gruppe] * h.adults + R.sgb2.schon['<30'] * h.children;
      // Keine Ablehnung (Nr. 15.01 Abs. 2 WoGVwV: die Person kann darlegen, wovon sie lebt): geschätzter Betrag bleibt sichtbar
      tx = [[h.vermoegen > schonGS ? 'wohngeld.zuNiedrigVerm' : 'wohngeld.zuNiedrig'], grenze].concat(sch ? [sch] : []);
    }
    return mk(id, level, hl, tx);
  }

  // ---------------------------------------------------------------
  // Kinderzuschlag
  // ---------------------------------------------------------------
  // Mindestens ein Einkommen ist Rente, Regelaltersgrenze nicht sicher erreicht, Alter ab 60 oder unbekannt: Es KANN eine Altersrente vor der
  // Regelaltersgrenze sein, auch neben Lohn oder Minijob. Der Ausschluss vom Grundsicherungsgeld hängt nur am Bezug der Altersrente
  // (§ 7 Abs. 4 Satz 1 SGB II, § 21 SGB XII; gesetze-im-internet.de/sgb_2/__7.html, Abruf 26.11.2026; Fable-Nachprüfung 26.11.2026, Nr. 2).
  // Für Grundsicherungsgeld, Hilfe zum Lebensunterhalt und Kinderzuschlag. Kinderzuschlag bis 01.12.2026 nur bei ausschließlich Rente
  // (vielleichtAltersrente): Wer neben einer vorgezogenen Altersrente jobbt, ist trotzdem vom Grundsicherungsgeld ausgeschlossen
  // (§ 7 Abs. 4 Satz 1 SGB II) und zählt für den Kinderzuschlag nicht (DA-KiZ Stand 20.02.2026, D.2 Abs. 2 Satz 1 und 2: vorgezogene Altersrente, nicht mit einer erwerbsfähigen leistungsberechtigten Person zusammen; https://www.arbeitsagentur.de/datei/fw-bkgg_ba023130.pdf, Abruf 01.12.2026; Abs. 1 Satz 5 betrifft Regelaltersrente und volle Erwerbsminderung).
  function altersrenteMoeglich(h) {
    if (!(h.pers || []).some((x) => x[0] === 'rente' && x[1] > 0)) return false;
    if (h.alterJahre) return h.alterJahre >= 60;
    return h.gruppe === '' || h.gruppe === '50+';
  }
  // Kinderzuschlag setzt voraus, dass im Haushalt mindestens eine Person dem Grunde nach zum SGB II gehört (§ 6a Abs. 1 Nr. 3 BKGG
  // i. V. m. § 7, § 8 SGB II; DA-KiZ Stand 20.02.2026, D.2 Abs. 1 Satz 5 und B.1 Abs. 5; BSG 13.07.2022, B 7/14 KG 1/21 R):
  // ein erwerbsfähiger Elternteil oder ein Kind ab 15. Altersrentner (Regelaltersgrenze, auch vorgezogene Altersrente, § 7 Abs. 4 SGB II)
  // und voll Erwerbsgeminderte zählen nicht.
  function kinderzuschlag(h) {
    // Einziges Kind ist das erwachsene Kind mit eigener Grundsicherung vom Sozialamt: für dieses Kind gibt es keinen Kinderzuschlag
    // (DA-KiZ vom 20.02.2026, B.2 Abs. 2 Satz 8, https://www.arbeitsagentur.de/datei/fw-bkgg_ba023130.pdf, Abruf 24.11.2026): weiter „nein“.
    // Ebenso ohne laufenden Bezug: Für ein Kind ab 18 in der Werkstatt (bzw. voll erwerbsgemindert, nur das Kind) gibt es keinen Kinderzuschlag,
    // es bleibt aber in der Bedarfsgemeinschaft (DA-KiZ B.2 Abs. 2 Satz 5 bis 8). Die Rechnung kann es nicht herausnehmen: höchstens „möglich“
    // ohne Betrag; ist es das einzige Kind: „nein“. Bis 24.11.2026 rechnete die App ohne Bezug mit allen Kindern und Betrag.
    // Prüfung 24.11.2026: „nein“ nur, wenn das einzige Kind das gezählte Kind von 18 bis 24 ist und kein Kinderzuschlag läuft (Satz 9 bis 11).
    if (kindOhneKiz(h) && h.children === 1 && h.young === 1 && !h.bezug.kiz) return mk('kiz', 'nein', 'ausschluss', [[sozialamtKind(h) ? 'kiz.ausschluss' : 'kiz.kindWerkstatt']]);
    const r0 = kinderzuschlag0(h);
    // Wechselmodell: Kinderzuschlag nur, wer das Kindergeld bekommt, und das Kind zählt ggf. nur anteilig (DA-KiZ C.3.1.1 Abs. 2): höchstens „möglich“
    const r = h.uvgWechsel && (r0.level === 'ja' || r0.level === 'vielleicht') ? wechselBis(r0, 'kiz.wechsel') : r0;
    return kindOhneKiz(h) ? ohneKindBetrag(r, 'kiz.kindGsa') : r;
  }
  function kinderzuschlag0(h) {
    const id = 'kiz';
    if (h.children === 0) return mk(id, 'nein', 'keinKind', [['kiz.keinKind']]);
    if (h.bezug.grundsicherungsgeld || sozialamtEigen(h)) return mk(id, 'nein', 'ausschluss', [['kiz.ausschluss']]);
    if (h.bezug.kiz) return mk(id, 'na', 'na', [['kiz.na']]);
    if (h.asyl) return mk(id, 'nein', 'ausschluss', [['kiz.asyl']]);
    let hinweis = null;
    if (h.young === 0) {
      const em = h.emEltern;
      if (h.adults === 1 && (h.alter || em)) {
        // Allein, kein Kind ab 15 (alle Kinder sicher unter 14 bzw. Alter angegeben und keines von 14 bis 17): kein Anspruch
        if (h.kids14 === 0 && h.kidsAlter) return mk(id, 'nein', 'ausschluss', [[h.alter ? 'kiz.rentnerAllein' : 'kiz.emAllein']]);
        hinweis = 'kiz.nurAb15';
      } else if (h.adults === 1 && (h.alterGrenz || altersrenteMoeglich(h))) hinweis = 'kiz.vorgezogen';
      else if (h.adults === 2 && [1, 2].every((p) => h.pers.some((x, i) => x[0] === 'rente' && (h.liste ? x[5] : i + 1) === p)) && (h.alter || em)) hinweis = 'kiz.rentnerPaar';
    }
    const r = kizRechnung(h, id);
    if (!hinweis || r.level === 'nein') return r;
    return mk(id, 'vielleicht', r.level === 'ja' ? 'vielleicht' : r.hl, [[hinweis]].concat(r.tx));
  }
  // Vermögen über der Grenze (§ 6a Abs. 3 Satz 5-7 BKGG, https://www.gesetze-im-internet.de/bkgg_1996/__6a.html, Abruf 21.11.2026;
  // KiZ-Merkblatt 7/2026 Nr. 2.3; DA-KiZ Stand 20.02.2026 C.2.2.2): Das übersteigende Vermögen mindert nur den Kinderzuschlag des ersten Monats.
  // Ist es kleiner als der Monatsbetrag, gibt es den Kinderzuschlag (1. Monat gekürzt, danach voll); sonst entfällt der Anspruch.
  // Der Monatsbetrag ist hier nur geschätzt: knapp darüber höchstens „möglich“ mit Hinweis.
  // Dezember 2026: Der Höchstbetrag steigt im Januar (§ 6a Abs. 2 und 7 BKGG, kizMax), auch im laufenden Zeitraum → ein Satz dazu, nur wenn etwas herauskommen kann. Test [kiz-2027]
  function kizRechnung(h, id) {
    const r = kizRechnung1(h, id), t = Number(h.heute); return (r.level === 'ja' || r.level === 'vielleicht') && t >= 2026 + 11 / 12 - 1e-9 && t < 2027 ? { ...r, tx: r.tx.concat([['kiz.bald27', { max: eur(kizMax(2027)) }]]) } : r;
  }
  function kizRechnung1(h, id) {
    const vermGrenze = h.persons <= 2 ? R.kiz.vermZwei : R.kiz.vermDrei + R.kiz.vermJeWeiteres * (h.persons - 3);
    const vermUeber = h.vermoegen - vermGrenze;
    const vermNein = () => mk(id, 'nein', 'vermHoch', [['kiz.verm', { n: h.persons, limit: eur(vermGrenze) }]].concat(vermBald(h.vermoegen, vermGrenze)));
    const minEink = h.adults === 2 ? R.kiz.minPaar : R.kiz.minAlleinerziehend;
    // Mindesteinkommen (DA-KiZ Stand 20.02.2026, C.1 Abs. 2, https://www.arbeitsagentur.de/datei/fw-bkgg_ba023130.pdf, Abruf 24.11.2026):
    // Bekommt ein Elternteil Unterhalt für sich UND Kindesunterhalt, zählt beides (nur Kindesunterhalt zählt nicht; Vollprüfung familie B21).
    // Bei Selbstständigen zählen die Betriebseinnahmen ohne Abzug der Ausgaben; die App kennt nur den Gewinn: darunter „möglich“ (B15).
    const mitUnt = (h.pers || []).some((x) => x[0] === 'unt' && x[1] > 0) ? h.unterhalt || 0 : 0;
    const minBrutto = h.brutto + mitUnt;
    if (vermUeber > 0 && minBrutto < minEink) return vermNein();
    if (minBrutto < minEink && h.selbst) return mk(id, 'vielleicht', 'vielleicht', [['kiz.minEinkSelbst', { min: eur(minEink) }]]);
    if (minBrutto < minEink) return mk(id, 'nein', 'minEink', [['kiz.minEink', { min: eur(minEink) }]]);
    const r = kizRechnung0(h, id);
    if (!(vermUeber > 0)) return r;
    if (!(r.est > vermUeber)) return vermNein();
    return hoechstensMoeglich(r, 'kiz.vermKnapp');
  }
  function kizRechnung0(h, id) {
    const max = kizMax(h.heute), gmax = max * h.children;
    // Alleinerziehend mit Altersrente (Regelaltersgrenze erreicht, nur Rente): Die Rente zählt nur, soweit sie den eigenen Bedarf
    // (Regelbedarf, Mehrbedarf, KOPFTEIL der Miete) übersteigt; der Überschuss mindert voll (DA-KiZ Stand 20.02.2026, D.2 Abs. 1 Satz 9-11,
    // Beispiel 2: Rente 900 €, Kind 16, Miete 360 € -> 238 €; https://www.arbeitsagentur.de/datei/fw-bkgg_ba023130.pdf, Abruf 21.11.2026).
    // Rechnerisch: Wohnanteil des Elternteils = Kopfteil statt Tabellenanteil. Paare mit einer Person in Altersrente (Beispiel 1) bleiben
    // bei der Tabelle (Abweichung im Beispiel unter 1 %).
    const pe = (h.pers || []).filter((x) => x[1] > 0);
    const rentnerAllein = h.adults === 1 && h.alter && pe.length > 0 && pe.every((x) => x[0] === 'rente');
    const elternAnteil = rentnerAllein ? 1 / h.persons : kizWohnanteil(h.adults, h.children);
    // Mehrbedarfe der Eltern gehören zum Bedarf der Eltern (Schwangerschaft, Warmwasser, 35 % bei Teilhabe am Arbeitsleben)
    const maK = mehrAllg(h, false), mbK = mehrBehSGB2(h);
    const mehrEltern = maK.eltern + (h.bhPerson === 'erwNach25' ? mbK.fest : 0);
    const bemessung = h.regelElt + (h.mehrAE || 0) + mehrEltern + h.miete * elternAnteil;
    // Einkommen der Eltern nach § 11b SGB II (Freibetrag für Arbeit usw.); Einkommen der Kinder (Unterhalt, Unterhaltsvorschuss,
    // eigenes Einkommen über der Minijob-Grenze) mindert den Kinderzuschlag um 45 % (§ 6a Abs. 3 und 6 BKGG)
    // Geprüft am 21.11.2026 gegen die Durchführungsanweisung (DA-KiZ, Stand 20.02.2026, https://www.arbeitsagentur.de/datei/fw-bkgg_ba023130.pdf,
    // Abruf 21.11.2026): C.2.2.1 Abs. 3 Satz 3 „Diese Einkünfte der Kinder sind in der Regel ohne Abzüge oder Absetzbeträge zu berücksichtigen
    // (Ausnahme: Pauschale nach § 6 Bürgergeld-V, soweit eine entsprechende Versicherung abgeschlossen wurde)“ (heute § 6 Abs. 1 Nr. 2 Grundsicherungsgeld-Verordnung); Abs. 5: 45 % davon mindern den
    // Kinderzuschlag des Kindes (Beispiele Felix 280 € -> 126 €, Mia Unterhalt 400 € -> 297 - 180 = 117 €). Die Minderung wegen Elterneinkommens
    // kommt danach auf die Summe (C.2 Satz 4-6). Der KiZ-Lotse der Familienkasse rechnet das Einkommen der Kinder nicht ein (Differenztest 21.11.2026,
    // docs/entwuerfe/pruefungen-21-11/kiz.md): Er zeigt dann „Aussicht auf Erfolg“, wo die Familienkasse nach der DA-KiZ nichts zahlt.
    // Gleich verteilt gedacht: Je Kind höchstens der Höchstbetrag (Bescheid-Check rechnet je Kind genau).
    // Genau ein Kind ab 14 bzw. junger Erwachsener kann verdienen: dann ist klar, wessen Lohn es ist, und die Familienkasse zieht zusätzlich
    // den Freibetrag nach § 11b Abs. 3 SGB II ohne die erste Stufe ab (30 % von 520 bis 1.000 €, 10 % bis 1.200 €; DA-KiZ C.2.2.1 Abs. 3
    // Satz 9-11, siehe unten). Vollprüfung familie, Fable Nr. 23 (bis 24.11.2026 nur 603 € abgezogen).
    const keEins = (h.kids14 || 0) + (h.young || 0) === 1 && (h.kindEink || 0) > h.minijob
      ? sgb2Freibetrag(Math.min(h.kindEink, 1200), false) - sgb2Freibetrag(520, false) : 0;
    const kindAnr = (h.kindZahl || 0) + Math.max(0, (h.kindEink || 0) - h.minijob - keEins);
    const estMit = (bed, anr, hh) => Math.max(0, gmax - kizMinderungEltern(hh || h, bed) - Math.min(gmax, R.kiz.anrechnung * anr));
    // Elterngeld: Freibetrag offen (Basiselterngeld oder ElterngeldPlus, siehe derive egFrei): obere Grenze mit dem höheren Freibetrag
    const hEgHoch = h.egFreiOffen > 0 ? Object.assign({}, h, { egFreiSGB: (h.egFreiSGB || 0) + h.egFreiOffen }) : h;
    const est = estMit(bemessung, kindAnr);
    const gesamtBedarf = h.regel + h.miete + (h.mehrAE || 0) + maK.fest + mbK.fest;
    // Alter der Kinder nur grob bekannt (unter 6, 6-13, 14-17): Mit 36 % Mehrbedarf (Kind unter 7 oder zwei bis drei Kinder unter 16,
    // § 21 Abs. 3 Nr. 1 SGB II) wäre der Kinderzuschlag höher. Dann zeigt SoLo eine Spanne; der Bescheid-Check rechnet mit dem genauen Alter.
    const bemHoch = bemessung - (h.mehrAE || 0) + (h.mehrAEhoch || 0);
    const estHoch = estMit(bemHoch, kindAnr, hEgHoch);

    const kizWeg = (hoch) => () => {
      const hh = hoch ? hEgHoch : h, bed = hoch ? bemHoch : bemessung;
      return { art: 'kiz', h: hh, seite: hoch ? 'hi' : 'lo', regelElt: h.regelElt, mehrAE: hoch ? h.mehrAEhoch || 0 : h.mehrAE || 0, schw: maK.schw, ww: maK.wwEltern, mehrBeh: h.bhPerson === 'erwNach25' ? mbK.fest : 0, miete: h.miete, anteil: elternAnteil, bedarf: bed,
        eink: einkTeile(hh), minderung: kizMinderungTeile(hh, bed), gmax, quote: R.kiz.anrechnung, kinder: { zahl: h.kindZahl || 0, lohn: h.kindEink || 0, frei: h.minijob + keEins, anr: kindAnr }, est: hoch ? estHoch : est };
    };
    const zuHoch = mitWeg(['kiz.zuHoch'], kizWeg(false));
    const mkE = (level, hl, tx) => Object.defineProperty(mk(id, level, hl, tx), 'est', { value: est }); // nicht aufzählbar: nur für kizRechnung
    if (est <= 0) {
      // Kind vielleicht erst 6 Jahre (Mehrbedarf 36 % statt 12 %): dann ist Kinderzuschlag möglich
      if (estMit(bemHoch, kindAnr) > 0) return mk(id, 'vielleicht', 'vielleicht', [['kiz.ae7']]);
      // nur mit dem höheren Elterngeld-Freibetrag (Basiselterngeld statt ElterngeldPlus) bliebe etwas übrig
      if (estHoch > 0) return mk(id, 'vielleicht', 'vielleicht', [['kiz.rand', { max: eur(max) }]]);
      // Knapp wegen Unterhalt, Unterhaltsvorschuss oder Waisenrente der Kinder: Hat ein minderjähriges Kind eine eigene Versicherung, zieht
      // die Familienkasse vorher 30 € im Monat ab (DA-KiZ C.2.2.1 Abs. 3 Satz 3; § 6 Abs. 1 Nr. 2 Grundsicherungsgeld-Verordnung, früher
      // Bürgergeld-V, https://www.gesetze-im-internet.de/algiiv_2008/__6.html, Abruf 21.11.2026; bei volljährigen Kindern nach Nr. 1 auch
      // ohne Nachweis; R.versPauschale). SoLo fragt das nicht: reicht es dann, „möglich“. Grenze: 45 % von 30 € = 13,50 € je Kind.
      // Die Pauschale gilt nicht für Lohn der Kinder (dort 603 € statt der Beträge nach § 11b Abs. 1 Nr. 3-5 SGB II).
      const kz = h.kindZahl || 0, ke = h.kindEink || 0, keAnr = Math.max(0, ke - h.minijob);
      const kzKnapp = Math.max(0, kz - R.versPauschale * h.children);
      if (kz > 0 && estMit(bemHoch, kzKnapp + keAnr) > 0) return mk(id, 'vielleicht', 'vielleicht', [['kiz.knappKindEink']]);
      // Lohn der Kinder (Ausbildung, Schülerjob): Die Familienkasse zieht je Kind 603 € ab und dazu den Freibetrag nach § 11b Abs. 3 SGB II
      // ohne die erste Stufe (30 % von 520 bis 1.000 €, 10 % bis 1.200 € = höchstens 164 €; § 11b Abs. 2b und Abs. 3 Satz 4 SGB II,
      // DA-KiZ C.2.2.1 Abs. 3 Satz 9-11, Abruf 21.11.2026). SoLo kennt nur die Summe für alle Kinder und zieht 603 € einmal ab.
      // Reicht es mit diesen Abzügen für jedes Kind ab 14 Jahren, ist Kinderzuschlag „möglich“ (nie fälschlich „eher nicht“).
      if (ke > h.minijob) {
        const nErw = Math.max(1, (h.kids14 || 0) + (h.young || 0));
        const frei = sgb2Freibetrag(1200, false) - sgb2Freibetrag(520, false);
        if (estMit(bemHoch, kzKnapp + Math.max(0, ke - nErw * (h.minijob + frei))) > 0) return mk(id, 'vielleicht', 'vielleicht', [['kiz.rand', { max: eur(max) }]]);
      }
      // Ohne Unterhalt der Kinder gäbe es Kinderzuschlag: bleibt „eher nicht“, mit Erklärung (Online-Rechner ohne dieses Einkommen zeigen mehr)
      if (kz > 0 && estMit(bemHoch, keAnr) > 0) return mk(id, 'nein', 'einkoHoch', [zuHoch, ['kiz.kindEinkNein']]);
      return mk(id, 'nein', 'einkoHoch', [zuHoch]);
    }
    // Hilfebedürftigkeit muss mit dem Kinderzuschlag enden (§ 6a Abs. 1 Nr. 3 BKGG): bereinigtes Einkommen nach SGB II (mit Freibetrag
    // für Arbeit) plus Kindergeld, Einkommen der Kinder und geschätzter Kinderzuschlag. Dazu zählt ein (auch fiktives) Wohngeld
    // (DA-KiZ C.4.1 Abs. 7): bis 21.11.2026 ein fester Puffer von 300 €, jetzt die vorsichtige Wohngeld-Schätzung der App (wgVorsichtig;
    // Abgleich KiZ-Merkblatt 7/2026 Nr. 1.3/1.4: Familien bekommen 450 bis 800 € Wohngeld). Plus erweiterter Zugang: es dürfen
    // höchstens 100 € fehlen, wenn die Absetzbeträge aus Arbeit mindestens 100 € sind (§ 6a Abs. 1a BKGG, Quelle bei R.kiz.erweitert; DA-KiZ C.4.2).
    // (Abgleich mit dem KiZ-Lotsen der Familienkasse: bisher mit vollem Netto zu optimistisch.)
    const mitKiz = elternEinkSGB2(h) + h.children * kindergeldFuer(h.heute) + (h.kindZahl || 0) + (h.kindEink || 0) + est;
    const erweitert = haushaltsFreibetrag(h) >= R.kiz.erweitert ? R.kiz.erweitert : 0;
    if (mitKiz + wgVorsichtig(h) + erweitert < gesamtBedarf) return mkE('vielleicht', 'einkoNiedrig', [['kiz.zuNiedrig']]);
    // Reicht es nur mit zusätzlichem Wohngeld, ist der Kinderzuschlag offen: beides beantragen
    const lo = Math.max(10, r10(est)), hi = Math.max(10, r10(estHoch));
    const sch = hi > lo ? ['schaetz.spanne', { a: eur(lo), b: eur(hi) }] : ['schaetz.eins', { a: eur(lo) }];
    mitWeg(sch[1].a, kizWeg(false)); if (sch[1].b) mitWeg(sch[1].b, kizWeg(true));
    if (mitKiz < gesamtBedarf) return mkE('vielleicht', 'vielleicht', [['kiz.mitWg', { max: eur(max) }], sch]);
    // Unterhaltsvorschuss möglich, aber nicht sicher (h.uvgOffen, siehe derive): 45 % davon mindern den Kinderzuschlag (§ 6a Abs. 3 Satz 1
    // und 3 BKGG, https://www.gesetze-im-internet.de/bkgg_1996/__6a.html, Abruf 21.11.2026); wer UVG nicht beantragt, riskiert nach Satz 4
    // den Kinderzuschlag. „Wahrscheinlich“ deshalb nur, wenn es auch mit diesem UVG reicht; sonst „möglich“ (Befund K1).
    const estU = h.uvgOffen > 0 ? estMit(bemessung, kindAnr + h.uvgOffen) : est;
    // Zählt ein Kind ab 18 mit, für das vielleicht kein Kindergeld gezahlt wird (h.jungOffen): nie „wahrscheinlich“ (§ 6a Abs. 1 Nr. 1 BKGG: Kindergeld nötig)
    if (h.jungOffen && est >= R.kiz.ampelGruenAb && estU >= R.kiz.ampelGruenAb) return mkE('vielleicht', 'vielleicht', [['kiz.jungOffen'], ['kiz.ja', { max: eur(max) }], sch]);
    if (est >= R.kiz.ampelGruenAb && estU >= R.kiz.ampelGruenAb) return mkE('ja', 'ja', [['kiz.ja', { max: eur(max) }], sch]);
    return mkE('vielleicht', 'vielleicht', [['kiz.rand', { max: eur(max) }], sch]);
  }

  // ---------------------------------------------------------------
  // Grundsicherungsgeld (SGB II, ehemals Bürgergeld)
  // ---------------------------------------------------------------
  function bedarfTx(level, bedarf) {
    return [[level === 'ja' ? 'bedarfJa' : level === 'vielleicht' ? 'bedarfRand' : 'bedarfNein', { bedarf: eur(bedarf) }]];
  }

  // § 7 Abs. 4 SGB II: Wer eine Altersrente bezieht (auch vor der Regelaltersgrenze), bekommt kein Grundsicherungsgeld.
  // Die App kennt die Rentenart nicht: allein, nur Rente, Alter unbekannt oder ab 60 -> höchstens „möglich“ mit Hinweis.
  // Unterhaltsvorschuss möglich, aber nicht sicher (h.uvgOffenGG, siehe derive; Befund G2): Er ist Einkommen des Kindes bis zu seinem
  // Bedarf (§ 11 Abs. 1 Satz 1, § 9 Abs. 2 SGB II, https://www.gesetze-im-internet.de/sgb_2/__11.html, Abruf 21.11.2026) und vorrangig
  // (§ 12a SGB II). „Wahrscheinlich“ nur, wenn es auch mit diesem UVG noch „wahrscheinlich“ bleibt; sonst „möglich“ ohne Betrag.
  function ggeldUvgOffen(h, r) {
    if (r.level !== 'ja' || !(h.uvgOffenGG > 0)) return r;
    const mit = ggeldRechnung(Object.assign({}, h, { kindZahl: (h.kindZahl || 0) + h.uvgOffenGG, uvgOffenGG: 0 }));
    if (mit.level === 'ja') return r;
    const out = mk(r.id, 'vielleicht', 'vielleicht', r.tx.filter((t) => t[0].indexOf('schaetz.') !== 0).map((t) => (t[0] === 'bedarfJa' ? ['bedarfRand', t[1]] : t)));
    return r.lage ? Object.defineProperty(out, 'lage', { value: r.lage }) : out;
  }
  const wechselBis = (r, key) => {
    const tx = r.tx.map((t) => (t[0] === 'schaetz.eins' ? ['schaetz.bis', { b: t[1].a }] : t[0] === 'schaetz.spanne' ? ['schaetz.bis', { b: t[1].b }] : t));
    const out = mk(r.id, 'vielleicht', r.level === 'ja' ? 'vielleicht' : r.hl, [[key]].concat(tx));
    if (typeof r.est === 'number') Object.defineProperty(out, 'est', { value: r.est });
    return r.lage ? Object.defineProperty(out, 'lage', { value: r.lage }) : out;
  };
  function grundsicherungsgeld(h) {
    const r0 = ggeldUvgOffen(h, ggeldRechnung(h));
    // Wechselmodell: Bedarf des Kindes nur für die Tage im Haushalt, Mehrbedarf zur Hälfte (siehe derive): höchstens „möglich“, Betrag als
    // obere Grenze („bis etwa“), Hinweis vorn (Vollprüfung familie B14, Fable Nr. 26)
    const r = h.uvgWechsel && (r0.level === 'ja' || r0.level === 'vielleicht') ? wechselBis(r0, 'ggeld.wechsel') : r0;
    if ((r.level !== 'ja' && r.level !== 'vielleicht') || h.alter || !altersrenteMoeglich(h)) return r;
    if (h.adults === 1) return mk(r.id, 'vielleicht', 'vielleicht', r.tx.slice(0, 1).concat([['ggeld.vorgezogen']], r.tx.slice(1)));
    // Paar mit Altersrente unter der Regelaltersgrenze (Fable-Nachprüfung 26.11.2026, Nr. 8): Die Person mit Altersrente bekommt kein
    // Grundsicherungsgeld (§ 7 Abs. 4 Satz 1 SGB II), sondern Hilfe zum Lebensunterhalt; der Betrag verteilt sich auf Jobcenter und Sozialamt.
    if (r.tx.some((t) => t[0] === 'ggeld.gemischt')) return r;
    const out = mk(r.id, 'vielleicht', 'vielleicht', r.tx.slice(0, 1).concat([['ggeld.vorgezogen'], ['ggeld.vorgezogenPaar']], r.tx.slice(1)));
    return r.lage ? Object.defineProperty(out, 'lage', { value: r.lage }) : out;
  }
  function ggeldRechnung(h) {
    const id = 'ggeld';
    // Paar, eine Person über der Regelaltersgrenze oder voll erwerbsgemindert: gemischte Bedarfsgemeinschaft (siehe unten)
    // Voll erwerbsgemindert ist hier der Elternteil bzw. eine erwachsene Person der Bedarfsgemeinschaft (h.emEltern), nicht ein Kind mit
    // Behinderung (Werkstatt-Haken bei „Kind ab 18“). Ein dauerhaft voll erwerbsgemindertes Kind ab 18 bekommt eigene Grundsicherung nach
    // § 41 Abs. 3 SGB XII und ist vom Sozialgeld ausgeschlossen (§ 5 Abs. 2 Satz 2, § 19 Abs. 1 Satz 2 SGB II); der erwerbsfähige Elternteil
    // bleibt beim Jobcenter leistungsberechtigt (§ 7 Abs. 1 Satz 1 SGB II). Bis 24.11.2026 prüfte die App h.erwerbsgemindert und sagte
    // Alleinerziehenden mit erwachsenem Kind in der Werkstatt fälschlich „nein, Sozialamt zuständig“ (Quellen: gesetze-im-internet.de/sgb_2/
    // __7.html, __5.html, __19.html, sgb_12/__41.html, Abruf 24.11.2026).
    if (h.asyl) return mk(id, 'nein', 'ausschluss', [['ggeld.asyl']]);
    if (euAusschluss(h)) return mk(id, 'nein', 'ausschluss', [['ggeld.eu']]);
    if (h.alter || h.emEltern) {
      // Paar: Die App kennt nur das Alter der ältesten Person bzw. weiß nur, dass EINE Person voll erwerbsgemindert ist. Die andere
      // Person kann erwerbsfähig sein und ist dann selbst beim Jobcenter leistungsberechtigt (§ 7 Abs. 1 Satz 1, Abs. 3 Nr. 3 SGB II);
      // die ältere bzw. DAUERHAFT voll erwerbsgeminderte Person bekommt Grundsicherung nach § 41 Abs. 2, 3 SGB XII (§ 7 Abs. 1 Satz 1 Nr. 1,
      // § 7a, § 5 Abs. 2 Satz 2 SGB II). Ist die volle Erwerbsminderung nicht dauerhaft, bekommt auch sie Grundsicherungsgeld vom Jobcenter
      // (§ 19 Abs. 1 Satz 2 SGB II). Die App fragt die Dauerhaftigkeit nicht ab; der Text ggeld.gemischt nennt beide Fälle.
      // Quellen: gesetze-im-internet.de/sgb_2/__7.html, __19.html, __5.html, sgb_12/__41.html (Abruf 24.11.2026).
      // Deshalb bei Paaren nie „nein“, auch ohne Kinder; bei laufendem Bezug „schon vorhanden“.
      if (h.adults === 2) {
        if (h.bezug.grundsicherungsgeld) return mk(id, 'na', 'na', [['ggeld.na'], ['ggeld.gemischt']]);
        // Beide bekommen nur Rente, die älteste Person hat die Regelaltersgrenze erreicht: Altersrentner-Paar. Wer Altersrente bezieht,
        // ist vom Grundsicherungsgeld ausgeschlossen (§ 7 Abs. 4 Satz 1 SGB II, https://www.gesetze-im-internet.de/sgb_2/__7.html, Abruf
        // 02.12.2026); zuständig ist das Sozialamt (Grundsicherung im Alter, § 41 SGB XII). Verkaufsreife-Prüfung 02.12.2026, Inhalt Fall 4:
        // „möglich“ neben „unwahrscheinlich“ bei der Grundsicherung im Alter. Der Text nennt die Ausnahme (Witwenrente, teilweise EM-Rente) und seit
        // der Prüfung vom 02.12.2026 (Fable) deren Grenze: nur solange diese Person selbst unter der Regelaltersgrenze ist (§ 7 Abs. 1 Satz 1 Nr. 1, § 7a SGB II).
        const nurRente = (h.pers || []).length > 0 && h.pers.every((x) => x[0] === 'rente' || !(x[1] > 0)) && h.art1 === 'rente' && h.art2 === 'rente';
        if (h.alter && nurRente) return mk(id, 'nein', 'andereStelle', [['ggeld.rentnerPaar']]);
        // Beide über der Altersgrenze (Angabe paarAlter 'ja', Frage zurzeit nur in SoLo Pflege & Rente), keine Kinder im Haushalt: kein
        // Grundsicherungsgeld (§ 7 Abs. 1 Satz 1 Nr. 1, § 7a SGB II, https://www.gesetze-im-internet.de/sgb_2/__7.html, Abruf 05.12.2026)
        if (h.alter && h.paarAlter === 'ja' && h.children === 0) return mk(id, 'nein', 'andereStelle', [['ggeld.sozialamtZustaendig']]);
        return mk(id, 'vielleicht', 'vielleicht', [['ggeld.gemischt']]);
      }
      if (h.emWer && !h.alter) return ohneKindBetrag(ggeldRechnung({ ...h, emEltern: false, emWer: false, erwerbsgemindert: false }), 'ggeld.emWer');
      return mk(id, 'nein', 'andereStelle', [['ggeld.sozialamtZustaendig']]);
    }
    if (h.bezug.grundsicherungsgeld) return mk(id, 'na', 'na', [['ggeld.na']]);
    // Nur das erwachsene Kind ist voll erwerbsgemindert: „Grundsicherung vom Sozialamt“ ist dann in der Regel die Leistung des Kindes
    // (§ 41 Abs. 3 SGB XII). Sie schließt den erwerbsfähigen Elternteil nicht aus (§ 7 Abs. 1 Satz 1, § 5 Abs. 2 Satz 2 SGB II): kein „nein“.
    if (h.bezug.sozialamt && !kindNurEM(h)) return mk(id, 'nein', 'ausschluss', [['ggeld.sozialamt']]);
    // § 7 Abs. 5 SGB II: Schule/Studium, die nach BAföG förderfähig sind, schließen Grundsicherungsgeld in der Regel aus
    // (betriebliche Ausbildung mit Berufsausbildungsbeihilfe: aufstockend möglich). Vollprüfung 24.11.2026 (Befunde B-07, Fable 1, 2):
    // Der Ausschluss gilt „dem Grunde nach“, also auch ab 45 ohne BAföG wegen des Alters (BSG 19.08.2010, B 14 AS 24/09 R; Ausnahme Abendschulen,
    // § 7 Abs. 6 Nr. 3). Er trifft nur die Person in Ausbildung: Partner und Kinder haben eigenen Anspruch, sie selbst Mehrbedarfe nach § 27
    // (https://www.buzer.de/7_SGB_II.htm, Abruf 24.11.2026). Wer bei den Eltern wohnt und BAföG bekommt oder es nur wegen des Einkommens nicht
    // bekommt, ist nicht ausgeschlossen (§ 7 Abs. 6 Nr. 2): dann Rechnung wie bei den Eltern, höchstens „möglich“.
    const ausbAus = h.ausbildung === 'ich' && !h.babBetrieb;
    if (ausbAus && h.wohnform !== 'eltern') {
      if (h.adults === 2 || h.children > 0) return mk(id, 'vielleicht', 'vielleicht', [['ggeld.ausbildungFamilie'], ['ggeld.ausbildung']]);
      // Gegenprüfung PR #194 (Befund 3): Schülerinnen und Schüler mit Bedarf nach § 12 BAföG sind auch mit eigener Wohnung nicht
      // ausgeschlossen, wenn sie BAföG bekommen oder es nur wegen des Einkommens nicht bekommen (§ 7 Abs. 6 Nr. 2 SGB II, buzer.de/7_SGB_II.htm,
      // Abruf 25.11.2026). Die App trennt Schule und Studium nicht: allein höchstens „möglich“, ohne Betrag (Schüler-BAföG zählt als Einkommen).
      return mk(id, 'vielleicht', 'vielleicht', [['ggeld.ausbildung']]);
    }
    // § 12 Abs. 2 SGB II: je Person der Bedarfsgemeinschaft ein Freibetrag nach Alter; Kinder und junge Erwachsene bis 30: 5.000 €
    // Grenzjahr (h.gruppeAlt): „eher nicht“ erst über dem höheren der beiden möglichen Freibeträge
    // Ohne Altersangabe kann die Person auch 50 oder älter sein: „eher nicht“ erst über 20.000 € je Erwachsenem (Gegenprüfung PR #194, Befund 12;
    // § 12 Abs. 2 SGB II, buzer.de/12_SGB_II.htm, Abruf 25.11.2026); darunter über der kleinsten Grenze „möglich“ (vermGrenzen ggeldMin)
    const schonVon = (g) => R.sgb2.schon[g === '' ? '50+' : g] * h.adults + R.sgb2.schon['<30'] * h.children;
    const schon = Math.max(schonVon(h.gruppe), h.gruppeAlt ? schonVon(h.gruppeAlt) : 0);
    if (h.vermoegen > schon) return mk(id, 'nein', 'vermHoch', [['ggeld.verm', { schon: eur(schon) }]].concat(vermBald(h.vermoegen, schon)));
    // Paar: Der Freibetrag gilt je Person nach ihrem eigenen Alter (§ 12 Abs. 2 SGB II, https://www.gesetze-im-internet.de/sgb_2/__12.html,
    // Abruf 21.11.2026; Merkblatt SGB II der BA, Stand 8/2026, Nr. 9.5: Paar 32 und 59 Jahre -> 10.000 + 20.000 €). Die App kennt nur
    // das Alter der ältesten Person (h.gruppe). Liegt das Vermögen über der kleinsten möglichen Grenze (zweite Person unter 30, vermGrenzen
    // ggeldMin), ist es offen: höchstens „möglich“ mit Hinweis. Bis 21.11.2026 galt der Freibetrag der ältesten Person für beide.
    // Seit 24.11.2026 auch allein ohne Geburtsjahr (unter 30 nur 5.000 €) und im Grenzjahr (Befunde Fable 12, 13, B-09).
    const vMin = vermGrenzen(h).ggeldMin;
    // Bei den Eltern (einfache Version, Befund B-06): unter 25 ohne eigenes Kind gehört die Person zur Bedarfsgemeinschaft der Eltern
    // (§ 7 Abs. 3 Nr. 4 SGB II), Regelbedarfsstufe 3 (§ 20 Abs. 2 Satz 2 Nr. 1), das Einkommen der Eltern zählt mit (§ 9 Abs. 2).
    // Ab 25 eigene Bedarfsgemeinschaft, aber Vermutung der Unterstützung durch Verwandte (§ 9 Abs. 5). Beides kennt die App nicht: höchstens „möglich“.
    const eltern = h.wohnform === 'eltern';
    const u25 = eltern && h.adults === 1 && h.children === 0 && h.alterJahre && h.alterJahre < 25;
    const dRegel = u25 ? R.regelbedarf.alleinstehend - R.regelbedarf.jungErwachsener : 0;
    const r0 = ggeldRechnung0(dRegel ? { ...h, regel: h.regel - dRegel, regelElt: h.regelElt - dRegel } : h);
    // Lage der zwei Wege (wegeLage) bleibt erhalten
    const hm = (x, key) => { const o = hoechstensMoeglich(x, key); if (x.lage && o !== x) Object.defineProperty(o, 'lage', { value: x.lage }); return o; };
    // Ausnahme § 9 Abs. 3 SGB II (https://www.gesetze-im-internet.de/sgb_2/__9.html, Abruf 03.12.2026): Schwanger oder mit eigenem Kind unter 6
    // zählen Einkommen und Vermögen der Eltern nicht (§ 9 Abs. 2 Satz 2 gilt nicht). Weiter höchstens „möglich“ (Alter, Haushalt), anderer Text.
    const u25Ausn = eltern && h.adults === 1 && h.alterJahre && h.alterJahre < 25 && (h.schwanger || h.baby === 'bald' || h.kidsU6 > 0);
    const r1 = eltern ? hm(r0, u25Ausn ? 'ggeld.u25Ausnahme' : 'ggeld.u25Eltern') : r0;
    let r = r1;
    if (ausbAus && (r1.level === 'ja' || r1.level === 'vielleicht')) {
      r = mk(r1.id, r1.level, r1.hl, r1.tx.concat([['ggeld.ausbildung']]));
      if (r1.lage) Object.defineProperty(r, 'lage', { value: r1.lage });
    }
    // Betriebliche Ausbildung, nicht bei den Eltern: Berufsausbildungsbeihilfe geht vor (§ 12a SGB II) und zählt als Einkommen; die App
    // rechnet sie nicht (Befund B-02). Volljähriges Kind in Schule oder Studium: sein BAföG zählt als sein Einkommen; ohne BAföG aus anderen
    // Gründen als dem Einkommen der Eltern ist es selbst ausgeschlossen (§ 7 Abs. 5, Abs. 6 Nr. 2 SGB II; Befund B-05).
    // EU-Bürger, die früher gearbeitet haben und jetzt ohne Arbeit sind: Der Arbeitnehmerstatus bleibt nur in bestimmten Fällen
    // (unfreiwillige Arbeitslosigkeit, § 2 Abs. 3 FreizügG/EU; Befund B-08).
    if (h.ausbildung === 'ich' && h.babBetrieb && h.babWohnt) r = hm(r, 'ggeld.babZuerst');
    if (h.ausbildung === 'kind' && h.young > 0) r = hm(r, 'ggeld.kindStudium');
    if (h.eu && !h.euJahre5 && h.euArbeit && !h.selbst && !(h.erwerb && h.brutto > 0)) {
      r = hm(r, 'ggeld.euFrueher');
      // Kinder in der Schule: § 7 Abs. 1 Satz 2 Nr. 2 SGB II schließt nur aus, wer kein Aufenthaltsrecht hat oder es allein zur Arbeitsuche hat
      // (gesetze-im-internet.de/sgb_2/__7.html, Abruf 03.12.2026); ein Recht aus dem Schulbesuch der Kinder (Art. 10 VO (EU) 492/2011,
      // eur-lex.europa.eu CELEX 32011R0492, Abruf 03.12.2026) nennt die Vorschrift nicht. Nur Hinweis, Stufe bleibt „möglich“.
      if ((h.kids > 0 || h.young > 0) && (r.level === 'ja' || r.level === 'vielleicht')) r = mk(r.id, r.level, r.hl, r.tx.concat([['ggeld.euSchule']]));
    }
    const r2 = vMin && h.vermoegen > vMin ? hoechstensMoeglich(r, h.adults === 2 ? 'ggeld.vermAlter' : 'ggeld.vermAlterEins') : r;
    // Nur das erwachsene Kind ist voll erwerbsgemindert: Es kann eigene Grundsicherung beim Sozialamt bekommen (§ 41 Abs. 3 SGB XII, vorrangig
    // nach § 5 Abs. 2 Satz 2, § 19 Abs. 1 Satz 2 SGB II); das Jobcenter rechnet dann für den Elternteil ohne Bedarf und Einkommen des Kindes.
    // Bekommt das Kind im Einzelfall keine Grundsicherung (eigenes Einkommen oder Vermögen), kann es doch zur Bedarfsgemeinschaft zählen
    // („soweit“, § 19 Abs. 1 Satz 2 SGB II; Fachliche Weisungen der BA zu § 19 SGB II, Rz. 19.2 bis 19.4,
    // https://www.arbeitsagentur.de/datei/fw-sgb-ii-19_ba015859.pdf, Abruf 24.11.2026). Die App rechnet den ganzen Haushalt: deshalb
    // höchstens „möglich“ mit Hinweis ggeld.kindGsa, ohne Betrag und ohne Bedarfszeile (beide enthielten das Kind; die Bedarfszeile sagte
    // außerdem „Einkommen knapp darunter oder darüber“, auch wenn es weit darunter lag).
    const r3 = kindNurEM(h) && r2.level === 'nein' && r2.hl === 'einkoHoch' && (h.kindEink || 0) > 0
      ? ggeldRechnung0({ ...h, kindEink: 0 }) : null;
    if (r3 && (r3.level === 'ja' || r3.level === 'vielleicht')) return mk(r2.id, 'vielleicht', 'vielleicht', [['ggeld.kindGsa']]);
    if (!kindNurEM(h) || (r2.level !== 'ja' && r2.level !== 'vielleicht')) return r2;
    const tx = r2.tx.filter((t) => t[0].indexOf('schaetz.') !== 0 && t[0].indexOf('bedarf') !== 0);
    const out = mk(r2.id, 'vielleicht', 'vielleicht', [['ggeld.kindGsa']].concat(tx));
    return r2.lage ? Object.defineProperty(out, 'lage', { value: r2.lage }) : out;
  }
  // Voll erwerbsgemindert ist nur ein erwachsenes Kind mit Behinderung (Werkstatt-Haken bei „Kind ab 18“), nicht der Elternteil
  const kindNurEM = (h) => !!h.erwerbsgemindert && !h.emEltern && (h.bhPerson === 'erwVor25' || h.bhPerson === 'erwNach25');
  // Bezug vom Sozialamt nur des erwachsenen Kindes: Begründung in docs/PRUEFLISTE.md (Marke kind-werkstatt)
  const sozialamtKind = (h) => !!h.bezug.sozialamt && kindNurEM(h);
  const kindOhneKiz = (h) => sozialamtKind(h) || (kindNurEM(h) && h.bhPerson === 'erwVor25' && h.young > 0);
  const sozialamtEigen = (h) => !!h.bezug.sozialamt && !kindNurEM(h);
  const ohneKindBetrag = (r, key) => {
    if (r.level !== 'ja' && r.level !== 'vielleicht') return r;
    const tx = r.tx.filter((t) => t[0].indexOf('schaetz.') !== 0 && t[0].indexOf('bedarf') !== 0);
    return mk(r.id, 'vielleicht', 'vielleicht', [[key]].concat(tx));
  };
  function ggeldRechnung0(h) {
    const id = 'ggeld';
    const freiLo = kindFreiSGB2(h, false), freiHi = kindFreiSGB2(h, true);
    const einkommen = elternEinkSGB2(h) + h.children * kindergeldFuer(h.heute) + unterhaltAnrechenbar(h, false, freiLo);
    const mb = mehrBehSGB2(h), ma = mehrAllg(h, false);
    const bedarf = h.regel + h.miete + (h.mehrAE || 0) + mb.fest + ma.fest;
    const luecke = bedarf - einkommen;
    // Lohn eines Kindes: Freibetrag nach dem geschätzten Brutto (obere Grenze der Spanne, kindFreiSGB2)
    const lueckeHi = luecke + unterhaltAnrechenbar(h, false, freiLo) - unterhaltAnrechenbar(h, false, freiHi);
    mb.offen += ma.offen;
    const behTx = (mb.fest ? [['mehr.teilhabe', { betrag: eur(mb.fest) }]] : []).concat(mb.offen - ma.offen ? [['ggeld.mehrBeh']] : [],
      ma.tx, h.schwanger ? [['mehr.erstausstattung'], ['mehr.stiftung']] : [],
      h.kids > 0 && h.land && h.land !== 'BY' ? [['ggeld.schulbuch']] : [], h.miete > 0 ? [['kdu.angemessen']] : []);
    // Puffer gegen ein falsches „eher nicht“ (Vollprüfung 24.11.2026): Kinder ohne Altersangabe können 14 bis 17 sein (471 statt 390 €,
    // § 23 Nr. 1 SGB II; Befund B-04); bei mehreren Kindern ist offen, wessen Unterhalt es ist (B-03); Alter unbekannt in Ausbildung:
    // Freibetrag nach § 11b Abs. 2b SGB II möglich (B-01).
    const pufferAlter = h.kidsAlter ? 0 : Math.max(0, h.kids - h.kidsU6 - h.kids14) * (R.regelbedarf.kind14 - R.regelbedarf.kind);
    const pufferUnt = h.children > 1 ? Math.max(0, unterhaltAnrechenbar(h, false, freiLo) - unterhaltAnrechenbarMin(h, freiLo)) : 0;
    const puffer2b = h.azubi2b === 'evtl' && h.erwerb ? Math.max(0, elternEinkSGB2(h) - elternEinkSGB2({ ...h, azubi2b: 'ja' })) : 0;
    const pufferKind = Math.max(0, lueckeHi - luecke);
    let r;
    // Sofortzuschlag (§ 72 SGB II) je Kind bzw. jungem Erwachsenen im Haushalt: nur im angezeigten Betrag (Vollprüfung familie B4)
    // Nicht für Kinder, die ihren Bedarf mit eigenem Einkommen (Unterhalt, Unterhaltsvorschuss, Lohn) schon ohne Kindergeld decken: Sie haben
    // keinen Anspruch, und er scheitert nicht nur am Kindergeld (§ 72 Abs. 1 SGB II; Gegenprüfung 25.11.2026, Nr. 4). Die App kennt nur die
    // Summe aller Kinder: deckt sie den Bedarf aller Kinder, kein Sofortzuschlag (vorsichtige Seite).
    const kindDecktMit = (frei) => h.children > 0 && (h.kindZahl || 0) + Math.max(0, (h.kindEink || 0) - frei) >= (h.regel - h.regelElt) + h.miete * h.children / h.persons;
    const sofort = kindDecktMit(freiLo) ? 0 : h.children * R.sofortzuschlag;
    const sofortHi = kindDecktMit(freiHi) ? 0 : h.children * R.sofortzuschlag;
    const sofortTx = sofort > 0 ? [['ggeld.sofort', { sz: eur(R.sofortzuschlag) }]] : [];
    const bLo = r10(luecke + sofort), bHi = r10(lueckeHi + sofortHi);
    const ggWeg = (hoch) => () => ({ art: 'ggeld', h, seite: hoch ? 'hi' : 'lo', regelElt: h.regelElt, regelKind: h.regel - h.regelElt, miete: h.miete, mehrAE: h.mehrAE || 0, mehrBeh: mb.fest, schw: ma.schw, ww: ma.ww, bedarf,
      eink: einkTeile(h), kindergeld: h.children * kindergeldFuer(h.heute), kinder: unterhaltAnrechenbar(h, false, hoch ? freiHi : freiLo), luecke: hoch ? lueckeHi : luecke, sofort: hoch ? sofortHi : sofort });
    const bTx = (level) => { const t = bedarfTx(level, bedarf); mitWeg(t[0][1].bedarf, ggWeg(false)); return t; };
    if (luecke >= R.grundsicherung.sicherAb) r = mk(id, 'ja', 'ja', bTx('ja').concat([bHi > bLo ? ['schaetz.spanne', { a: mitWeg(eur(bLo), ggWeg(false)), b: mitWeg(eur(bHi), ggWeg(true)) }] : ['schaetz.eins', { a: mitWeg(eur(bLo), ggWeg(false)) }]], sofortTx, behTx));
    else if (luecke > -(R.grundsicherung.knappPuffer + mb.offen + (h.mehrAEhoch || 0) - (h.mehrAE || 0) + (h.egFreiOffen || 0) + pufferAlter + pufferUnt + puffer2b + pufferKind)) r = mk(id, 'vielleicht', 'vielleicht', bTx('vielleicht').concat(behTx));
    else return mk(id, 'nein', 'einkoHoch', bTx('nein'));
    // Vorrangige Leistungen (§ 12a Satz 1 und Satz 2 Nr. 2 SGB II): Reichen Wohngeld und Kinderzuschlag zusammen mit dem Einkommen für den
    // Bedarf, gehen sie vor; dann gibt es kein Grundsicherungsgeld (https://www.gesetze-im-internet.de/sgb_2/__12a.html, Abruf 21.11.2026;
    // Fachliche Weisungen der BA zu § 12a SGB II, Stand 01.07.2026, Rz. 12a.11 bis 12a.13, https://www.arbeitsagentur.de/datei/dok_ba029240.pdf,
    // Abruf 21.11.2026). Bis 21.11.2026 rechnete die App die Lücke ohne diese Leistungen und zeigte alle drei Karten „wahrscheinlich“ mit Betrag
    // (docs/entwuerfe/entweder-oder.md, Befunde 1 und 2). Die 3-Monats-Prognose kann die App nicht rechnen: darum „voraussichtlich“.
    return wegeLage(r, wegA(h), luecke, h);
  }
  // Was Weg „Wohngeld und Kinderzuschlag“ vorsichtig gerechnet bringt: Wohngeld mit kleinem Abzug (wgVorsichtig, ohne Mietenstufe Stufe I)
  // und der geschätzte Kinderzuschlag (untere Grenze). Nur Leistungen, die nach den Karten in Frage kommen. null: Weg gibt es nicht.
  function wegA(h) {
    if (h.bezug.grundsicherungsgeld || h.bezug.sozialamt) return null;
    const offen = (x) => !!x && (x.level === 'ja' || x.level === 'vielleicht');
    const wr = wohngeld(h), kr = h.children > 0 ? kinderzuschlag(h) : null;
    if (!offen(wr) && !offen(kr)) return null;
    const wg = offen(wr) ? wgVorsichtig(h) : 0;
    let kz = 0;
    if (offen(kr)) {
      if (typeof kr.est === 'number') kz = kr.est;
      else { const s = kr.tx.find((t) => t[0] === 'schaetz.eins' || t[0] === 'schaetz.spanne'); kz = s ? s[1].a.eur : 0; }
    }
    return { wg, kz, summe: wg + kz, kzOffen: offen(kr), wgOffen: offen(wr), kzReicht: offen(kr) && kr.hl !== 'einkoNiedrig' };
  }
  // Lage der zwei Wege (docs/entwuerfe/entweder-oder.md, Abschnitt 4; Puffer R.wege.puffer):
  // aVor     – Wohngeld (und Kinderzuschlag) decken die Lücke: sie gehen voraussichtlich vor. Grundsicherungsgeld höchstens „möglich“, ohne Betrag.
  // wahl     – es fehlen höchstens 100 € (erweiterter Zugang zum Kinderzuschlag, § 6a Abs. 1a BKGG, Absetzbeträge aus Arbeit mind. 100 €;
  //            https://www.gesetze-im-internet.de/bkgg_1996/__6a.html, DA-KiZ Stand 20.02.2026 C.4.2, Abruf 21.11.2026): echte Wahl.
  // bUeblich – Wohngeld (und Kinderzuschlag) reichen nicht: Grundsicherungsgeld ist der übliche Weg, Wohngeld nur durch Verzicht
  //            (§ 8 Abs. 2 WoGG, https://www.gesetze-im-internet.de/wogg/__8.html, Abruf 21.11.2026).
  // unklar   – weniger als 50 € Abstand: beide Wege „möglich“, kein Vorrang-Satz.
  // rente: Grundsicherung im Alter oder Wohngeld. Hier gibt es KEINEN Vorrang, der den Anspruch nimmt: Im SGB XII fehlt eine Pflicht wie
  // § 12a SGB II, und der Nachrang (§ 2 Abs. 1 SGB XII, https://www.gesetze-im-internet.de/sgb_12/__2.html) ist keine Ausschlussnorm. Wohngeld,
  // das man bekommen könnte, aber nicht bekommt, ist kein Einkommen (BSG, Urteil vom 23.03.2021, B 8 SO 2/20 R,
  // https://www.bsg.bund.de/SharedDocs/Entscheidungen/DE/2021/2021_03_23_B_08_SO_02_20_R.html; alle Abruf 21.11.2026). Das Sozialamt darf die
  // Grundsicherung deshalb nicht ablehnen; es kann Wohngeld selbst betreiben (§ 95 SGB XII). Darum bleibt die Karte Grundsicherung im Alter
  // unverändert (Stufe und Betrag): Lage „wahl“ (echte Wahl) oder, wenn Wohngeld deutlich weniger bringt, „bUeblich“ (Wohngeld nur „möglich“,
  // Verzicht nach § 8 Abs. 2 WoGG). Prüfung 21.11.2026: vorher „aVor“/„unklar“ mit Herabstufung auf „möglich“ ohne Betrag – rechtlich falsch.
  function wegeLage(r, a, luecke, h, rente) {
    if (!a || h.ohneWege) return r;
    const d = a.summe - luecke, P = R.wege.puffer;
    if (rente) return Object.defineProperty(r, 'lage', { value: d <= -P ? 'bUeblich' : 'wahl', configurable: true });
    let lage;
    if (d >= P) lage = 'aVor';
    else if (d > -P) lage = 'unklar';
    // Wahl nur, wenn auch die Karte Kinderzuschlag den erweiterten Zugang für erreichbar hält (kizRechnung0: nicht „Einkommen eher zu niedrig“)
    else if (a.kzReicht && h.children > 0 && -d <= R.kiz.erweitert + P && haushaltsFreibetrag(h) >= R.kiz.erweitert) lage = 'wahl';
    else lage = 'bUeblich';
    // Wohngeldreform 2027 (Nachprüfung Fable PR #375, A3): Ab dem Rechendatum 2027 sind die Wohngeldwerte unbekannt – kein Vorrang und kein
    // „üblicher Weg“ aus alten Wohngeldwerten, beide Wege offen (Lage „unklar“), solange Wohngeld mitzählt. Test [wg-reform27-check].
    if (wgAb27(h) && (a.wgOffen || a.wg > 0)) lage = 'unklar';
    let out = r;
    if (lage === 'aVor') {
      // Kein Betrag: Laien zählen ihn sonst zu Wohngeld und Kinderzuschlag dazu
      const key = a.kzOffen ? (a.wg > 0 || a.wgOffen ? 'ggeld.vorrang' : 'ggeld.vorrangKiz') : 'ggeld.vorrangWg';
      out = mk(r.id, 'vielleicht', 'vorrang', [[key]].concat(r.tx.filter((t) => t[0].indexOf('schaetz.') !== 0)));
    } else if (lage === 'unklar') out = mk(r.id, 'vielleicht', r.level === 'ja' ? 'vielleicht' : r.hl, r.tx.concat([['weg.unklar']]));
    return Object.defineProperty(out, 'lage', { value: lage }); // nicht aufzählbar: nur für evaluateKern
  }

  // ---------------------------------------------------------------
  // Bildung und Teilhabe
  // ---------------------------------------------------------------
  function bildungTeilhabe(h, wg, kz, gg, hlu) {
    const id = 'but';
    if (h.children === 0) return mk(id, 'nein', 'keinKind', [['but.keinKind']]);
    // § 28 Abs. 1 Satz 2, Abs. 7 SGB II (https://www.gesetze-im-internet.de/sgb_2/__28.html, Abruf 24.11.2026): junge Erwachsene nur, solange
    // sie eine allgemein- oder berufsbildende Schule besuchen und keine Ausbildungsvergütung bekommen; die 15 € Teilhabe nur bis 18.
    // Ausgeschlossen ist nur die Ausbildungsvergütung (betriebliche Ausbildung), nicht ein Schülerjob (Vollprüfung familie B10; bis 24.11.2026
    // „nein“ bei jedem Einkommen des Kindes). Ob das Kind zur Schule geht oder studiert, fragt die App nicht: höchstens „möglich“ (B11, Fable 18).
    if (h.kids === 0 && h.ausbildung === 'kindBetrieb') return mk(id, 'nein', 'vorausFehlt', [['but.azubi']]);
    const nurJung = h.kids === 0 && h.young > 0;
    // § 90 Abs. 4 SGB VIII: Kita und Tagespflege ohne Kostenbeitrag bei Grundsicherung, Wohngeld, Kinderzuschlag, Asylbewerberleistungen.
    // Gilt auch für den Hort als Tageseinrichtung (§ 22 Abs. 1 SGB VIII), nicht für Mittagsbetreuung/Offenen Ganztag der Schule
    // (https://www.gesetze-im-internet.de/sgb_8/__90.html, .../__22.html, Abruf 20.11.2026)
    let betreuung = (h.kidsU6 > 0 ? [['but.kita']] : []).concat(h.kids > h.kidsU6 ? [['but.hort']] : []);
    const inhalt = nurJung ? ['but.inhaltJung', { schul: eur(R.but.schulbedarf), teil: eur(R.but.teilhabeMonat) }]
      : h.young === 0 && h.kids > 0 && h.kidsU6 === h.kids ? ['but.inhaltKlein', { teil: eur(R.but.teilhabeMonat) }] : ['but.inhalt', { schul: eur(R.but.schulbedarf), teil: eur(R.but.teilhabeMonat) }];
    // Lernförderung (§ 28 Abs. 5 SGB II, gesondert zu beantragen nach § 37 Abs. 1 Satz 2) und Schülerbeförderung (§ 28 Abs. 4)
    // (gesetze-im-internet.de/sgb_2/__28.html, __37.html, Abruf 03.12.2026): Hinweis bei Schulkindern bzw. jungen Erwachsenen
    if (inhalt[0] !== 'but.inhaltKlein') betreuung = [['but.lern']].concat(betreuung);
    const r = bildungTeilhabe0(h, wg, kz, gg, inhalt, betreuung, hlu);
    // Nur „möglich“, weil der Kinderzuschlag wegen der widersprüchlichen Angaben nur möglich ist (h.jungOffen): sagen, warum (Test [kl-jung])
    if (r.level === 'vielleicht' && kz.tx.some((t) => t[0] === 'kiz.jungOffen')) r.tx.unshift(['kiz.jungOffen']);
    return nurJung ? hoechstensMoeglich(r, 'but.azubi') : r;
  }
  function bildungTeilhabe0(h, wg, kz, gg, inhalt, betreuung, hlu) {
    const id = 'but';
    // Einziges Kind ist das erwachsene Kind in der Werkstatt: kein Schüler im Sinn von § 28 Abs. 1 Satz 2 SGB II, § 34 Abs. 1 SGB XII
    if (h.children === 1 && h.young === 1 && kindNurEM(h)) return mk(id, 'nein', 'vorausFehlt', [['but.azubi']]);
    // Grundsicherung vom Sozialamt nur des erwachsenen Kindes (sozialamtKind): Sie umfasst Bildung und Teilhabe nur für das Kind selbst
    // (§ 42 Nr. 3 SGB XII), nicht für Geschwister. Für diese hängt der Anspruch an Grundsicherungsgeld, Kinderzuschlag oder Wohngeld
    // (§ 28 SGB II, § 6b Abs. 1 BKGG; gesetze-im-internet.de/sgb_12/__42.html, bkgg_1996/__6b.html, Abruf 24.11.2026): kein „bekommst du“,
    // sondern weiter unten nach den drei Karten (dort höchstens „möglich“). Bis 24.11.2026: „bekommst du“.
    if (h.bezug.grundsicherungsgeld || sozialamtEigen(h) || h.bezug.kiz || h.bezug.wohngeld) {
      return mk(id, 'ja', 'ja', [['but.bezug'], inhalt].concat(betreuung));
    }
    // § 3 Abs. 4 AsylbLG: Bildung und Teilhabe auch mit Asylbewerberleistungen (entsprechend §§ 34, 34a, 34b SGB XII), nach 36 Monaten
    // über § 2 Abs. 1 AsylbLG (https://www.gesetze-im-internet.de/asylblg/__3.html, .../__2.html, Abruf 20.11.2026). Die App weiß nicht,
    // ob Asylbewerberleistungen bewilligt sind: „möglich“. Mit Einkommensart „Asylbewerberleistungen“ (h.asylBezug): „bekommst du“ über das
    // Sozialamt; Kita ohne Kostenbeitrag bei Leistungen nach §§ 2, 3 AsylbLG (§ 90 Abs. 4 Satz 2 SGB VIII,
    // https://www.gesetze-im-internet.de/sgb_8/__90.html, Abruf 20.11.2026)
    if (h.asylBezug) return mk(id, 'ja', 'ja', [['but.asylBezug'], inhalt].concat(betreuung));
    if (h.asyl) return mk(id, 'vielleicht', 'butMoeglich', [['but.asyl'], inhalt].concat(betreuung));
    if (wg.level === 'ja' || kz.level === 'ja' || gg.level === 'ja') return mk(id, 'ja', 'butFolgt', [['but.folgt'], inhalt].concat(betreuung));
    // § 34 SGB XII: Bildung und Teilhabe auch für Kinder mit Hilfe zum Lebensunterhalt (gesetze-im-internet.de/sgb_12/__34.html, Abruf 26.11.2026;
    // Fable-Nachprüfung 26.11.2026, Nr. 9). Nur, wenn die Karte die Kinder nennt.
    const hluKinder = !!hlu && hlu.tx.some((t) => t[0] === 'hlu.kinder');
    if (hluKinder && hlu.level === 'ja') return mk(id, 'ja', 'butFolgt', [['but.hlu'], inhalt].concat(betreuung));
    if (hluKinder && hlu.level === 'vielleicht') return mk(id, 'vielleicht', 'butMoeglich', [['but.hlu'], inhalt].concat(betreuung));
    if (wg.level === 'vielleicht' || kz.level === 'vielleicht' || gg.level === 'vielleicht') {
      return mk(id, 'vielleicht', 'butMoeglich', [['but.moeglich'], inhalt].concat(betreuung));
    }
    return mk(id, 'nein', 'vorausFehlt', [['but.fehlt']]);
  }

  // ---------------------------------------------------------------
  // Unterhaltsvorschuss
  // ---------------------------------------------------------------
  function unterhaltsvorschuss(h, gg) {
    const r = uvgKarte(h, gg);
    // § 1 Abs. 2a UVG: Voraussetzung erfüllt das Kind ODER der Elternteil (deutsches Kind, eigener Titel des Kindes,
    // Beschäftigungsduldung). Im Asylverfahren oder mit Duldung daher höchstens „möglich“.
    if (h.asyl && (r.level === 'ja' || r.level === 'vielleicht')) return mk(r.id, 'vielleicht', r.hl === 'angabeFehlt' ? r.hl : 'vielleicht', [['uvg.asyl']].concat(r.tx)); // offene Frage zum Unterhalt bleibt sichtbar
    return r;
  }
  function uvgKarte(h, gg) {
    const id = 'uvg';
    // § 1 Abs. 1 Nr. 1, Abs. 1a UVG: nur bis zum 18. Geburtstag und nur, wenn das Kind beim Elternteil lebt (Heim, Pflege: § 1 Abs. 4 Satz 2)
    if (h.kids === 0) return mk(id, 'nein', 'keinKind', [[h.young > 0 ? 'uvg.volljaehrig' : 'uvg.keinKind']]);
    if (!h.unterhaltFehlt) {
      // Waisenrente eingetragen, Haken fehlt: Ein Elternteil ist wohl gestorben (§ 1 Abs. 1 Nr. 3 b UVG) -> wie mit Haken prüfen,
      // höchstens „möglich“, mit Hinweis auf den Haken
      // Alleinerziehend und Unterhalt nicht beantwortet: keine Aussage statt „unwahrscheinlich“ (Prüfung PC-Ansicht 26.12.2026, Test [uvg-offen]). Leer ist nicht „zahlt genug“.
      // Nicht bei Paaren (die zweite Person kann der andere Elternteil sein, § 1 Abs. 3 UVG) und nicht bei einem Kind im Wechselmodell
      if (!(h.waisen > 0)) return h.unterhaltOffen ? mk(id, 'vielleicht', 'angabeFehlt', [['fehlt.unterhalt']]) : mk(id, 'nein', 'vorausFehlt', [['uvg.unterhalt']]);
      const r = uvgKarte(Object.assign({}, h, { unterhaltFehlt: true }), gg);
      return r.level === 'nein' ? r : mk(id, 'vielleicht', 'vielleicht', [['uvg.waisenHaken']].concat(r.tx));
    }
    // § 1 Abs. 1 Nr. 2 UVG: verheiratet oder verpartnert mit dem neuen Partner -> nicht mehr alleinstehend
    if (h.uvgPartner === 'ehe') return mk(id, 'nein', 'ausschluss', [['uvg.ehe']]);
    // § 1 Abs. 3 UVG: lebt mit dem anderen Elternteil; gilt je Kind (nur gemeinsame Kinder), bei mehreren Kindern daher offen
    if (h.uvgPartner === 'eltern' && h.kids === 1) return mk(id, 'nein', 'ausschluss', [['uvg.elternteil']]);
    // Wechselmodell (BVerwG 12.12.2023, 5 C 9.22): ab 40 % Betreuung durch den anderen Elternteil kein Anspruch
    if (h.uvgWechsel && h.kids === 1) return mk(id, 'nein', 'vorausFehlt', [['uvg.wechsel']]);
    const betrag = ['uvg.ja', { a: eur(uvgSatz(h.heute).bis5), b: eur(uvgSatz(h.heute).bis11), c: eur(uvgSatz(h.heute).bis17) }];
    mitWeg(betrag[1].a, () => ({ art: 'uvg', h, satz: uvgSatz(h.heute), kindergeld: kindergeldFuer(h.heute) }));
    // Hinweise für jeden möglichen Anspruch: Rückwirkung höchstens ein Monat (§ 4 UVG), Mitwirkung (§ 1 Abs. 3 UVG), Änderungen melden
    // (§§ 5, 6 UVG), dauernd getrennt auch bei Klinik/Haft des Ehepartners (§ 1 Abs. 2 UVG), Aufenthaltstitel (§ 1 Abs. 2a UVG)
    const hinweise = [['uvg.frist'], ['uvg.mitwirken'], ['uvg.melden']].concat(h.adults === 1 ? [['uvg.getrennt']] : [], !h.eu && !h.asyl ? [['uvg.titel']] : []);
    // Eigenes Einkommen eines Kindes, das die allgemeinbildende Schule verlassen haben kann (14 bis 17 Jahre), § 2 Abs. 4 UVG
    const kindTx = h.kindEink > 0 && h.kids14 > 0 ? [['uvg.kindEink', { wk: eur(R.uvg.wk), az: eur(R.uvg.azubi) }]] : [];
    // Höchster möglicher Unterhaltsvorschuss (ein Kind von 6 bis 13 kann schon 12 sein, wenn ein Kind 12 oder älter ist)
    const hoch = h.kidsU6 * uvgSatz(h.heute).bis5 + h.kids14 * uvgSatz(h.heute).bis17 + (h.kids - h.kidsU6 - h.kids14) * (h.kinder12 ? uvgSatz(h.heute).bis17 : uvgSatz(h.heute).bis11);
    // Gezahlter Unterhalt und Waisenrente werden je Kind angerechnet (§ 2 Abs. 3 UVG). Die App kennt nur die Summe: Bei einem Kind
    // reicht sie für „unwahrscheinlich“, bei mehreren Kindern nie (ein Kind kann alles bekommen, ein anderes nichts) -> „möglich“.
    const anr = h.unterhalt + (h.waisen || 0);
    if (h.kids === 1 && anr >= hoch) return mk(id, 'nein', 'vorausFehlt', [h.waisen > 0 ? ['uvg.genugW', { u: eur(anr) }] : ['uvg.genug', { u: eur(anr) }]]);
    if (h.uvgKindAnr > 0 && anr + h.uvgKindAnr >= hoch) return mk(id, 'nein', 'vorausFehlt', [['uvg.kindEinkGenug', { e: eur(h.kindEink) }]]);
    // Ab 12 Jahren (§ 1 Abs. 1a UVG): Nr. 1 kein Grundsicherungsgeld des Kindes oder Nr. 2 eigenes Einkommen des Elternteils von
    // mindestens 600 € brutto (ohne Kindergeld). Nr. 1 sicher nur, wenn das Grundsicherungsgeld an Einkommen oder Vermögen scheitert;
    // bei anderen Gründen (Studium, Erwerbsminderung, EU-Ausschluss) kann das Kind trotzdem Leistungen beziehen -> „möglich“.
    const ohneGG = !!gg && gg.level === 'nein' && (gg.hl === 'einkoHoch' || gg.hl === 'vermHoch');
    const ab12 = h.kinder12 && h.bruttoEigen < R.uvg.min12 && !ohneGG ? [['uvg.ab12', { min: eur(R.uvg.min12) }]] : [];
    const teil = anr > 0 ? [h.waisen > 0 ? ['uvg.teilW', { u: eur(anr) }] : ['uvg.teil', { u: eur(anr) }]] : [];
    if (h.uvgPartner === 'eltern') return mk(id, 'vielleicht', 'vielleicht', [['uvg.elternteilMehr'], betrag].concat(teil, kindTx, hinweise));
    if (anr > 0) return mk(id, 'vielleicht', 'vielleicht', teil.concat(ab12, [betrag], kindTx, hinweise));
    if (h.adults === 2 && !h.uvgPartner) return mk(id, 'vielleicht', 'vielleicht', [['uvg.zwei'], betrag].concat(kindTx, hinweise));
    if (h.uvgWechsel) return mk(id, 'vielleicht', 'vielleicht', [['uvg.wechselMehr'], betrag].concat(kindTx, hinweise));
    if (ab12.length) return mk(id, 'vielleicht', 'vielleicht', ab12.concat([betrag], kindTx, hinweise));
    // Einkommen eines Kindes nach der Schule mindert den Betrag: sicher (Ausbildung) oder vielleicht (nur ein Kind, Schule unbekannt)
    if (h.uvgKindAnr > 0 || (kindTx.length && h.kids === 1 && h.kindEink > R.uvg.wk)) return mk(id, 'vielleicht', 'vielleicht', kindTx.concat([betrag], hinweise));
    return mk(id, 'ja', 'ja', [betrag].concat(kindTx, hinweise));
  }

  // ---------------------------------------------------------------
  // Grundsicherung im Alter und bei Erwerbsminderung (SGB XII)
  // ---------------------------------------------------------------
  // Betriebs-, Riester- oder private Rente („davon“ in der Rente enthalten): auf die Renten der Personen der Reihe nach verteilt,
  // höchstens bis zur Höhe der jeweiligen Rente. Ergebnis je Eintrag in pers: Anteil der zusätzlichen Altersvorsorge.
  function zusatzVerteilt(h, betraege) {
    let rest = h.zusatzRente || 0;
    return betraege.map((b, i) => { if (!(h.pers || [['lohn']])[i] || (h.pers || [])[i][0] !== 'rente') return 0; const t = Math.min(rest, Math.max(0, b)); rest -= t; return t; });
  }
  const freiStaffel = (x, p, rs1) => (x > 0 ? Math.min(p.sockel + p.quote * Math.max(0, x - p.sockel), p.max * rs1, x) : 0);

  // Einkommen für die Grundsicherung nach dem SGB XII je Einkommen der Person(en) (§ 82 SGB XII)
  // t (nur für den Rechenweg): nimmt die Teile auf { netto, arbeit, wfbm, eg, grund, vorsorge }
  function gsaEinkommen(h, nettoBasis, t) {
    const pers = h.pers || [['lohn', h.brutto]];
    const sumB = pers.reduce((a, x) => a + x[1], 0);
    const rs1 = R.regelbedarf.alleinstehend;
    // Netto je Einkommen: in der ausführlichen Version anteilig aus dem Haushaltsnetto. Geprüft 01.12.2026 (Raster): nicht wie nettosJe (Rente mit
    // ihrem Brutto, Lohn mit dem Rest). Der Freibetrag für Arbeit ist hier schon höchstens das Lohn-Netto, mehr Lohn erhöht den Betrag nie (Prüfung
    // über Lohn 0 bis 3.000 € neben Rente, ALG, Krankengeld, Elterngeld). nettosJe unterschätzte neben einer Rente das Lohn-Netto (Rente 1.100 € brutto
    // als Netto, real rund 980 €) und damit den Freibetrag: Grundsicherung zu niedrig (z. B. 30 € bei 300 € Lohn / 180 € netto).
    const nettos = pers.map((x) => (h.liste ? x[2] : sumB > 0 ? h.netto * x[1] / sumB : h.netto / pers.length));
    const zus = zusatzVerteilt(h, nettos), zusB = zusatzVerteilt(h, pers.map((x) => x[1]));
    // Freibetrag für Arbeit (§ 82 Abs. 3 Satz 1 SGB XII): 30 %, höchstens 50 % RS 1, je Person aus allen ihren Löhnen zusammen, nie mehr als das Netto.
    // Bezugsgröße (geprüft 26.11.2026): 30 % vom Bruttoeinkommen aus der Tätigkeit, getrennt von den Abzügen nach Abs. 2 (Fachanweisung Hamburg
    // §§ 82–84 SGB XII, Stand 1.1.2022, Ziff. 5.6: „das unbereinigte Einkommen (das Brutto-Einkommen)“; Verwaltungsanweisung Bremen zu § 82, 20.2.2019,
    // Rechenbeispiel „30 % vom Brutto“; Kreis Viersen, Richtlinie § 82, Stand 1.10.2024, 82.5.3). Der Wortlaut sagt nur „Einkommen“; ein Teil der
    // Literatur liest das bereinigte Einkommen (vgl. WD 6 - 3000 - 018/26, Bundestag 16.3.2026: Satz 1 „Einkommen“, Satz 2 „Entgelt“).
    // Deshalb: Betrag und „nein“ nach dem Brutto (herrschende Praxis), „wahrscheinlich“ nur, wenn es auch mit 30 % vom Netto reicht (nettoBasis).
    // Bis 26.11.2026 rechnete die App nur mit 30 % vom Netto (Freibetrag z. B. 240 statt 281,50 € bei 1.000 € brutto / 800 € netto).
    // Ohne Brutto (nur Auszahlung bekannt) zählt das Netto als Bezugsgröße (vorsichtige Seite).
    const lohnP = {}, lohnPB = {};
    pers.forEach((x, i) => { if (x[0] === 'lohn') { const p = h.liste ? x[5] : i + 1; lohnP[p] = (lohnP[p] || 0) + nettos[i]; lohnPB[p] = (lohnPB[p] || 0) + Math.max(x[1] || 0, nettos[i]); } });
    const freiArbeit = Object.keys(lohnP).reduce((a, p) => a + Math.min(R.gsaArbeit.quote * (nettoBasis ? lohnP[p] : lohnPB[p]), R.gsaArbeit.max * rs1, lohnP[p]), 0);
    if (t) Object.assign(t, { netto: pers.reduce((a, x, i) => a + (x[0] === 'ohne' ? 0 : nettos[i]), 0), arbeit: freiArbeit, wfbm: 0, eg: 0, grund: 0, vorsorge: 0 });
    return -freiArbeit + pers.reduce((a, x, i) => {
      const art = x[0], b = x[1];
      const n = nettos[i];
      if (art === 'wfbm') {
        const e = Math.max(0, n - (n < R.wfbm.afoegBis ? R.wfbm.afoeg : 0));
        const frei = Math.min(e, R.wfbm.achtel * rs1 + R.wfbm.rest * Math.max(0, e - R.wfbm.achtel * rs1));
        if (t) t.wfbm += n - (e - frei);
        return a + e - frei;
      }
      if (art === 'lohn') return a + n;
      // Elterngeld: Freibetrag nach § 10 Abs. 5 BEEG wie beim Grundsicherungsgeld (vorsichtige Seite, siehe derive egFrei)
      if (art === 'eg') { const e = Math.max(0, n - (h.egFreiJe && h.egFreiJe[i] ? h.egFreiJe[i].sgbLo : 0)); if (t) t.eg += n - e; return a + e; }
      // Rente: Grundrentenfreibetrag nur auf die gesetzliche Rente (§ 82a), Freibetrag für zusätzliche Altersvorsorge auf Betriebs-, Riester- oder private Rente (§ 82 Abs. 4)
      // § 82a Abs. 1 SGB XII (https://www.gesetze-im-internet.de/sgb_12/__82a.html, Abruf 21.11.2026): 100 € + 30 % „aus der gesetzlichen Rente“,
      // also aus der Bruttorente (Broschüre der Rentenversicherung „Die Grundsicherung“, 5/2026, S. 18: „Brutto Rente 870,00“ -> 281,50 €).
      // Brutto der gesetzlichen Rente: Brutto des Eintrags minus Zusatzrente (anteilig wie beim Wohngeld), mindestens das Netto; höchstens das Netto abgezogen
      if (art === 'rente') { const z = zus[i], gesetzlich = n - z, gesB = Math.max(gesetzlich, b - zusB[i]); const fg = h.grundrente33 ? Math.min(gesetzlich, freiStaffel(gesB, R.grundrente, rs1)) : 0, fv = freiStaffel(z, R.vorsorge, rs1); if (t) { t.grund += fg; t.vorsorge += fv; } return a + n - fg - fv; }
      if (art === 'ohne') return a;
      return a + n;
    }, 0);
  }

  // ---------------------------------------------------------------
  // Hilfe zum Lebensunterhalt (SGB XII, 3. Kapitel, §§ 27 ff.)
  // ---------------------------------------------------------------
  // Für wen (Abruf 25.11.2026, gesetze-im-internet.de/sgb_12/__19.html, __21.html, __27.html; sgb_2/__5.html, __7.html): Menschen, die ihren
  // Lebensunterhalt nicht aus Einkommen und Vermögen decken (§ 19 Abs. 1, § 27 SGB XII) und weder Grundsicherungsgeld bekommen (erwerbsfähig
  // oder in einer Bedarfsgemeinschaft mit einer erwerbsfähigen Person: § 21 SGB XII, § 5 Abs. 2 Satz 1 SGB II) noch Grundsicherung im Alter und
  // bei dauerhafter voller Erwerbsminderung (4. Kapitel, geht vor: § 19 Abs. 2 Satz 2 SGB XII). Die App erkennt:
  //  vorgezogen: Altersrente vor der Regelaltersgrenze (§ 7 Abs. 4 SGB II schließt Grundsicherungsgeld aus; altersrenteMoeglich)
  //  emZeit:     volle Erwerbsminderung (eigene Angabe, nicht Werkstatt, § 41 Abs. 3a): Hilfe zum Lebensunterhalt nur, wenn sie befristet ist
  //  kinder:     Kinder eines alleinstehenden Elternteils mit Grundsicherung im Alter (unter 15 nicht erwerbsfähig, § 7 Abs. 1 Nr. 1 SGB II)
  //  partner:    Partner unter der Regelaltersgrenze mit Altersrente neben einer Person mit Grundsicherung im Alter
  // Ein längerer Klinik- oder Heimaufenthalt (§ 7 Abs. 4 Satz 1, 3 Nr. 1 SGB II; § 27b SGB XII) wird nicht abgefragt.
  // Rechnung wie Grundsicherung im Alter (Regelsätze § 27a, Mehrbedarfe § 30, Unterkunft § 35 mit 1,5-Deckel, Einkommen §§ 82, 82a, Vermögen § 90
  // mit 10.000 € je Person). Unterschiede: Vermutung der Bedarfsdeckung bei Verwandten im Haushalt (§ 39, nicht in der Grundsicherung: § 43 Abs. 5),
  // Mehrbedarf G nur ab der Altersgrenze oder bei voller Erwerbsminderung (§ 30 Abs. 1), Unterhalt (§ 94 Abs. 1a Satz 6: die 100.000-€-Grenze gilt
  // nicht bei Hilfe zum Lebensunterhalt an minderjährige Kinder), kein Antrag nötig (§ 18 Abs. 1: ab Kenntnis des Sozialamts).
  // gsa.antrag (§ 44 SGB XII) und gsa.erben (§ 102 Abs. 5 SGB XII: nur Viertes Kapitel) gelten nicht für die Hilfe zum Lebensunterhalt
  const HLU_WEG = ['gsa.grenz', 'gsa.emDauer', 'gsa.eltern', 'gsa.heim', 'gsa.mzGBeide', 'ggeld.gemischt', 'ggeld.kindGsa', 'gsa.antrag', 'gsa.erben'];
  const HLU_VERWEIS = ['ggeld.vorgezogen', 'gsa.emDauer', 'gsa.eltern'];
  function hilfeLebensunterhalt(h, gsa) {
    const id = 'hlu';
    if (h.asyl) return mk(id, 'nein', 'ausschluss', [['ggeld.asyl']]);
    const werkstatt = !!h.wfbm || (h.pers || []).some((x) => x[0] === 'wfbm');
    const vorgezogen = !h.alter && altersrenteMoeglich(h);
    // emDauer 'ja' (Frage „auf Dauer?“): dann gilt nur die Grundsicherung (§ 19 Abs. 2 Satz 2 SGB XII), keine Hilfe zum Lebensunterhalt wegen Erwerbsminderung
    const emZeit = !h.alter && !h.alterGrenz && !!h.emEltern && !werkstatt && !(h.emDauer === 'ja' && h.emStd === 'unter3');
    const gsaOk = !!gsa && (gsa.level === 'ja' || gsa.level === 'vielleicht' || gsa.level === 'na');
    const rente2 = h.liste ? (h.pers || []).some((x) => x[5] === 2 && x[0] === 'rente' && x[1] > 0) : h.art2 === 'rente';
    // Kinder neben Grundsicherung im Alter: allein oder als Paar über der Altersgrenze (Fable-Nachprüfung 26.11.2026, Nr. 10; beim Paar nur „möglich“,
    // die zweite Person kann erwerbsfähig sein, dann gehören die Kinder zum Jobcenter, § 7 Abs. 3 SGB II)
    const kinder = (h.adults === 1 || (h.adults === 2 && h.alter)) && h.kids > 0 && gsaOk && !kindNurEM(h);
    const partner = h.adults === 2 && h.alter && rente2 && gsaOk;
    if (!vorgezogen && !emZeit && !kinder && !partner) return mk(id, 'nein', 'vorausFehlt', [[h.alter || h.alterGrenz || (h.emDauer === 'ja' && h.emStd === 'unter3') ? 'hlu.gsaVorrang' : 'hlu.voraus']]);
    if (h.bezug.grundsicherungsgeld) return mk(id, 'nein', 'schonGrund', [['hlu.ggBezug']]);
    if (euAusschluss(h)) return mk(id, 'nein', 'ausschluss', [['gsa.eu']]);
    if (h.bezug.sozialamt) return mk(id, 'na', 'na', [['gsa.na']]);
    const unterhalt = ['hlu.unterhalt'];
    // Die Person selbst bekommt Grundsicherung im Alter: Hilfe zum Lebensunterhalt nur für Kinder bzw. Partner, im Betrag der GSA-Karte enthalten
    if (!vorgezogen && !emZeit) {
      // „wahrscheinlich“ nur, wenn sicher (Fable-Nachprüfung 26.11.2026, Nr. 1): allein, Grundsicherung „wahrscheinlich“, alle Kinder sicher unter 15
      // (Alter angegeben, keins 14 bis 17, keins volljährig; § 7 Abs. 1 Nr. 1 SGB II), keine Verwandten oder Mitbewohner (§ 39 SGB XII), nicht bei den
      // Eltern oder im Heim, und das eigene Einkommen der Kinder (Kindergeld, Unterhalt, Waisenrente, Unterhaltsvorschuss, eigener Verdienst) liegt je
      // Kind klar unter dem kleinsten Regelsatz plus Kopfteil der Miete (§ 27 Abs. 2 Satz 3, § 82 Abs. 1 Satz 4 SGB XII)
      const kindEigen = ((h.kindZahl || 0) + (h.kindEink || 0) + h.kids * kindergeldFuer(h.heute)) / h.kids;
      const sicher = kinder && h.adults === 1 && gsa.level === 'ja' && h.kidsAlter && h.kids14 === 0 && h.young === 0 && !h.wohnform && !h.hhAndere &&
        kindEigen < R.regelbedarf.kind0 + h.miete / h.persons - R.grundsicherung.sicherAb;
      const tx = (partner ? [['hlu.partner']] : []).concat(kinder ? [['hlu.kinder']] : [], h.hhAndere === 'wg' ? [['hlu.wg']] : [], h.hhAndere === 'verwandte' ? [['hlu.verwandte']] : [], [unterhalt]);
      return mk(id, sicher ? 'ja' : 'vielleicht', sicher ? 'ja' : 'vielleicht', tx);
    }
    const lage = vorgezogen ? 'hlu.vorgezogen' : 'hlu.emZeit';
    // Mehrbedarf G (§ 30 Abs. 1 SGB XII) bei Altersrente vor der Altersgrenze nur mit voller Erwerbsminderung
    const ohneG = vorgezogen && !h.emEltern && h.mzG;
    const base = grundsicherungAlter(ohneG ? { ...h, mzG: false } : h, { hlu: true });
    if (base.level === 'nein' || base.level === 'na') return mk(id, base.level, base.hl, base.tx.filter((t) => HLU_WEG.indexOf(t[0]) < 0));
    // § 39 Satz 1 SGB XII gilt für alle Personen in derselben Wohnung, auch in einer Wohngemeinschaft (Fable-Nachprüfung 26.11.2026, Nr. 3)
    const extra = (ohneG ? [['hlu.keinG']] : []).concat(h.kids > 0 ? [['hlu.kinder']] : [], h.hhAndere === 'wg' ? [['hlu.wg']] : [], [unterhalt]);
    const ohneBetrag = (key) => mk(id, 'vielleicht', 'vielleicht', [[lage]].concat(key ? [[key]] : [], base.tx.filter((t) => HLU_WEG.indexOf(t[0]) < 0 && t[0].indexOf('schaetz.') !== 0 && t[0].indexOf('bedarf') !== 0), extra));
    // § 39 SGB XII: bei Eltern oder anderen Verwandten im Haushalt vermutet das Amt Unterstützung (widerlegbar; nicht bei Behinderung oder Pflege, Satz 3 Nr. 2)
    if (h.wohnform === 'eltern' || h.hhAndere === 'verwandte') return ohneBetrag('hlu.verwandte');
    // Partner oder Kinder ab 15 können erwerbsfähig sein: dann meist alle beim Jobcenter (§ 7 Abs. 2, 3 SGB II, § 21 SGB XII)
    if (h.adults === 2) return ohneBetrag('hlu.paar');
    if (h.kids14 > 0 || h.young > 0) return ohneBetrag('hlu.kind15');
    // Befristete volle Erwerbsminderung: Den Betrag zeigt schon die Karte Grundsicherung (gleiche Rechnung, entweder oder), hier nicht doppelt
    if (emZeit && gsaOk) return ohneBetrag(null);
    const r = mk(id, 'vielleicht', 'vielleicht', [[lage]].concat(base.tx.filter((t) => HLU_WEG.indexOf(t[0]) < 0), h.wohnform === 'heim' ? [['hlu.heim']] : [], extra));
    return base.lage ? Object.defineProperty(r, 'lage', { value: base.lage }) : r;
  }

  function grundsicherungAlter(h, opt) {
    const id = 'gsa';
    const hlu = !!(opt && opt.hlu);
    if (h.asyl) return mk(id, 'nein', 'ausschluss', [['ggeld.asyl']]);
    // Voll erwerbsgemindert zählt hier erst ab 18 Jahren (§ 41 Abs. 3 SGB XII, https://www.gesetze-im-internet.de/sgb_12/__41.html, Abruf
    // 24.11.2026). Ist nur ein Kind unter 18 in der Werkstatt, gibt es diese Leistung nicht; das Kind bekommt Grundsicherungsgeld in der
    // Bedarfsgemeinschaft des Elternteils (§ 19 Abs. 1 Satz 2, § 23 SGB II). Bis 24.11.2026 zeigte die App hier „wahrscheinlich“ mit Betrag.
    const emAb18 = h.erwerbsgemindert && (h.emEltern || h.bhPerson !== 'minder');
    if (!hlu && !h.alter && !emAb18 && !h.alterGrenz) return mk(id, 'nein', 'vorausFehlt', [[h.erwerbsgemindert && h.bhPerson === 'minder' ? 'gsa.kindU18' : 'gsa.voraus']]);
    if (euAusschluss(h)) return mk(id, 'nein', 'ausschluss', [['gsa.eu']]);
    if (h.bezug.sozialamt) return mk(id, 'na', 'na', [['gsa.na']]);
    // Nur das erwachsene Kind im Haushalt ist voll erwerbsgemindert (Angaben der Eltern): Die Grundsicherung ist die Leistung des Kindes allein.
    // Einkommen und Vermögen der Eltern zählen nicht: § 43 Abs. 1 SGB XII nennt nur Ehegatten und Partner, § 43 Abs. 5 schließt die Vermutung
    // der Bedarfsdeckung im gemeinsamen Haushalt aus (§ 39 Satz 1 nicht anzuwenden), Unterhalt der Eltern erst über 100.000 € Jahreseinkommen
    // (§ 94 Abs. 1a SGB XII); https://www.gesetze-im-internet.de/sgb_12/__43.html, __94.html, Abruf 24.11.2026. Der Bedarf ist nur der des
    // Kindes. Die App kennt Einkommen und Vermögen des Kindes
    // nicht getrennt: weder Betrag noch „nein“ wegen Einkommen oder Vermögen des Haushalts, sondern „möglich“ mit Hinweis.
    // Bis 24.11.2026 rechnete die App hier den ganzen Haushalt („wahrscheinlich, 1.250 €“ bzw. „nein“ bei gut verdienenden Eltern).
    if (kindNurEM(h) && !h.alter && !h.alterGrenz && h.wohnform === '') return mk(id, 'vielleicht', 'vielleicht', [['ggeld.kindGsa'], ['gsa.eltern'], ['gsa.antrag'], ['gsa.erben']]);
    if (h.bezug.grundsicherungsgeld) return mk(id, 'nein', 'schonGrund', [['gsa.ggBezug']]);
    // Frage „auf Dauer?“ (emDauer, zurzeit nur SoLo Pflege & Rente; Rechnen Fund 6): Grundsicherung bei Erwerbsminderung nur bei dauerhafter
    // voller Erwerbsminderung (§ 41 Abs. 3 SGB XII, https://www.gesetze-im-internet.de/sgb_12/__41.html, Abruf 05.12.2026). Auf Zeit: nicht
    // diese Leistung, sondern Hilfe zum Lebensunterhalt (Karte hlu, dort mit Betrag) oder das Jobcenter (§ 8 Abs. 1 SGB II: erwerbsfähig, wer
    // nicht „auf absehbare Zeit“ außerstande ist; Rente wegen des Arbeitsmarkts). Unbekannt: höchstens „möglich“. Nicht bei Werkstatt
    // (gilt als voll erwerbsgemindert) und nicht ab der Altersgrenze.
    const emFrage = !h.alter && !h.alterGrenz && h.emStd === 'unter3' && !h.wfbm;
    if (!hlu && emFrage && h.emDauer === 'nein') return mk(id, 'nein', 'vorausFehlt', [['gsa.emBefristet']]);
    // Barbetrag-Verordnung zu § 90 SGB XII: 10.000 € je volljähriger Person, 500 € je überwiegend unterhaltene Person
    const eigen = h.wohnform !== '';
    const schon = eigen ? R.grundsicherung.schonAllein : R.grundsicherung.schonAllein * h.adults + 500 * h.children;
    if (vermSGB12(h) > schon) return mk(id, 'nein', 'vermHoch', [['gsa.verm', { schon: eur(schon) }]].concat(vermBald(vermSGB12(h), schon)));
    // Bei den Eltern oder im Wohnheim zählt nur der eigene Bedarf der Person (keine Einsatzgemeinschaft mit den Eltern; § 43 Abs. 1, 5, § 94 Abs. 1a SGB XII:
    // Einkommen der Eltern erst über 100.000 € im Jahr; Paragraf am 24.11.2026 berichtigt, vorher nur „§ 43 Abs. 5“). Regelbedarfsstufe 1 bei den Eltern, Stufe 2 im Wohnheim.
    const regelP = h.wohnform === 'heim' ? R.regelbedarf.partner : (h.adults === 2 && !eigen ? R.regelbedarf.partner : R.regelbedarf.alleinstehend);
    // Mehrbedarf Merkzeichen G (§ 30 Abs. 1 SGB XII): 17 % des Regelsatzes der Person
    const mehrG = h.mzG ? R.mehr.g * regelP : 0;
    // § 42b Abs. 3 SGB XII (für die Hilfe zum Lebensunterhalt § 30 Abs. 4 entsprechend): 35 % bei Eingliederungshilfe für Schule oder Ausbildung (ab 15; nicht für die Werkstatt). Kind unter 18: Alter unbekannt -> nur „möglich“
    const rpB = regelBhPerson(h);
    const teilFest = h.teilhabe && !h.wfbm && (h.bhPerson === 'erwVor25' || h.bhPerson === 'erwNach25') ? R.mehr.teilhabe * (h.bhPerson === 'erwNach25' && eigen ? regelP : rpB) : 0;
    const teilOffen = h.teilhabe && !h.wfbm && h.bhPerson === 'minder' && !eigen ? R.mehr.teilhabe * rpB : 0;
    let bedarf, kduOffen = 0;
    // Mehrbedarf G und 35 % für dieselbe Person nicht zusammen (§ 42b Abs. 3 Satz 3 SGB XII): der höhere zählt
    const mehrBeh = h.bhPerson === 'erwNach25' || eigen ? Math.max(mehrG, teilFest) : mehrG + teilFest;
    if (h.wohnform === 'eltern') { bedarf = regelP + (h.mieteGegeben ? h.miete : 0) + mehrBeh; if (!h.mieteGegeben) kduOffen = R.offen.elternKdu; }
    else if (h.wohnform === 'heim') { bedarf = regelP + mehrBeh; kduOffen = R.offen.heimKdu; }
    else bedarf = h.regel + h.miete + (h.mehrAE || 0) + mehrBeh;
    const maG = mehrAllg(h, eigen, regelP);
    bedarf += maG.fest;
    const offen = kduOffen + (h.wfbmEssen ? R.offen.essen : 0) + teilOffen + maG.offen;
    const einkSonst = eigen ? 0 : h.children * kindergeldFuer(h.heute) + unterhaltAnrechenbar(h, true);
    const eink = gsaEinkommen(h) + einkSonst;
    const luecke = bedarf - eink;
    // Vorsichtige Seite (30 % vom Netto statt vom Brutto, § 82 Abs. 3 Satz 1 SGB XII, siehe gsaEinkommen)
    const lueckeN = bedarf - gsaEinkommen(h, true) - einkSonst;
    const gsaWeg = (vorsichtig) => () => {
      const t = {}, summe = gsaEinkommen(h, vorsichtig, t), haus = !eigen, kg = haus ? h.children * kindergeldFuer(h.heute) : 0;
      return { art: 'gsa', h, seite: vorsichtig ? 'lo' : 'hi', regelElt: haus ? h.regelElt : regelP, regelKind: haus ? h.regel - h.regelElt : 0, miete: haus || (h.wohnform === 'eltern' && h.mieteGegeben) ? h.miete : 0, mehrAE: haus ? h.mehrAE || 0 : 0, mehrBeh,
        schw: maG.schw, ww: maG.ww, bedarf, eink: Object.assign(t, { summe }), kindergeld: kg, kinder: einkSonst - kg, luecke: vorsichtig ? lueckeN : luecke };
    };
    const bTx = (level) => { const x = bedarfTx(level, bedarf); mitWeg(x[0][1].bedarf, gsaWeg(false)); return x; };
    // Rente nur brutto eingegeben, keine Kinder im Haushalt: Ob die Person Kinder hat (auch erwachsene), weiß die App nicht. Das geschätzte Netto
    // rechnet ohne Kinderlosen-Zuschlag (§ 55 Abs. 3 SGB XI: +0,6 Punkte, BMG „Finanzierung der Pflegeversicherung“, Stand 14.9.2026) und ist für
    // Kinderlose um 0,6 % der Rente zu hoch. „Unwahrscheinlich“ erst, wenn es auch mit dem kleineren Netto nicht reicht (Vollprüfung Z4, 26.11.2026).
    const pvOffen = h.nettoGeschaetzt && h.kids + h.young === 0 ? (h.pers || []).reduce((a, x) => a + (x[0] === 'rente' ? lohnParam(h.heute || 2026).pvKinderlos * Math.min(x[1] || 0, lohnParam(h.heute || 2026).bbgKV) : 0), 0) : 0;
    const hatRente = (h.pers || []).some((x) => x[0] === 'rente' && x[1] > 0);
    // Antrag wirkt auf den Monatsersten zurück (§ 44 Abs. 2 SGB XII), Bewilligung in der Regel 12 Monate (§ 44 Abs. 3); Erben ersetzen die
    // Grundsicherung nicht (§ 102 Abs. 5 SGB XII); https://www.gesetze-im-internet.de/sgb_12/__44.html, __102.html, Abruf 3.12.2026.
    // Nur bei Erwerbsminderung bei den Eltern, im Wohnheim oder mit Werkstatt (junge Erwachsene); nicht bei der Hilfe zum Lebensunterhalt (HLU_WEG).
    const jungEM = !h.alter && !h.alterGrenz && (h.wfbm || eigen);
    const essenJahr = Math.floor(h.heute || 2026);
    const extra = (h.alterGrenz ? [['gsa.grenz']] : []).concat(h.wfbmEssen ? [['gsa.essen']] : [],
      h.wfbmEssen && R.essenTag[essenJahr] ? [['gsa.essenTag', { betrag: eur2(R.essenTag[essenJahr]), jahr: essenJahr }]] : [], kduOffen ? [[h.wohnform === 'heim' ? 'gsa.heim' : 'gsa.eltern']] : [],
      jungEM ? [['gsa.antrag'], ['gsa.erben']] : [],
      hatRente && !h.grundrente33 ? [['gsa.grundrente', { max: { eur: R.grundrente.max * R.regelbedarf.alleinstehend } }]] : [], teilFest ? [['mehr.teilhabe', { betrag: eur(teilFest) }]] : [], teilOffen ? [['ggeld.mehrBeh']] : [], maG.tx,
      !eigen && h.miete > 0 ? [['kdu.angemessen']] : []);
    // Grundsicherung bei Erwerbsminderung nur bei dauerhafter voller Erwerbsminderung (§ 41 Abs. 3 SGB XII); befristet: Hilfe zum Lebensunterhalt
    // (3. Kapitel, gleiches Amt, gleiche Regelsätze). Die App fragt „dauerhaft“ nicht -> Hinweis (Vollprüfung B16/F11, 24.11.2026)
    if (emFrage && h.emDauer !== 'ja') extra.push(['gsa.emDauer']);
    // Merkzeichen G fragt die App nur für eine Person ab. Der Mehrbedarf von 17 % gilt für jede leistungsberechtigte Person mit Merkzeichen G
    // (§ 30 Abs. 1 SGB XII, https://www.gesetze-im-internet.de/sgb_12/__30.html, Abruf 21.11.2026; Beispiel b) im Merkblatt Grundsicherung
    // der Stadt Bochum: Ehepaar, beide G). Bei Paaren deshalb ein Hinweis, dass der Betrag dann höher ist (vorsichtige Seite).
    if (h.mzG && h.adults === 2 && !eigen) extra.push(['gsa.mzGBeide', { betrag: eur(R.mehr.g * regelP) }]);
    // Paar, Alter der zweiten Person unbekannt (paarAlter 'weiss', Rechnen Fund 9): Ist sie jünger und erwerbsfähig, gehört sie zum Jobcenter
    // (§ 7 Abs. 1 Satz 1 Nr. 1, 2 SGB II, https://www.gesetze-im-internet.de/sgb_2/__7.html, Abruf 05.12.2026) -> höchstens „möglich“ mit Hinweis
    const paarOffen = !eigen && h.alter && h.paarAlter === 'weiss';
    if (paarOffen) extra.push(['gsa.paarWeiss']);
    const ja = !h.alterGrenz && !(emFrage && h.emDauer === 'weiss') && !paarOffen;
    let r;
    if (luecke >= R.grundsicherung.sicherAb) {
      const lo = r10(Math.max(0, lueckeN)), hi = r10(luecke);
      const sch = offen ? ['schaetz.mind', { a: mitWeg(eur(lo), gsaWeg(true)) }] : hi - lo >= 10 && lo >= 10 ? ['schaetz.spanne', { a: mitWeg(eur(lo), gsaWeg(true)), b: mitWeg(eur(hi), gsaWeg(false)) }] : hi - lo >= 10 ? ['schaetz.bis', { b: mitWeg(eur(hi), gsaWeg(false)) }] : ['schaetz.eins', { a: mitWeg(eur(hi), gsaWeg(false)) }];
      const sicher = ja && lueckeN >= R.grundsicherung.sicherAb;
      r = mk(id, sicher ? 'ja' : 'vielleicht', sicher ? 'ja' : 'vielleicht', bTx(lueckeN >= R.grundsicherung.sicherAb ? 'ja' : 'vielleicht').concat([sch], extra));
    } else if (luecke > -(R.grundsicherung.knappPuffer + offen + pvOffen + (eigen || h.kidsAlter ? 0 : Math.max(0, h.kids - h.kidsU6 - h.kids14) * (R.regelbedarf.kind14 - R.regelbedarf.kind)))) r = mk(id, 'vielleicht', 'vielleicht', bTx('vielleicht').concat(extra));
    else return mk(id, 'nein', 'einkoHoch', bTx('nein'));
    // Gemischtes Paar (Vollprüfung 24.11.2026, Befund Fable 17): Arbeitet die zweite Person, bezieht sie Arbeitslosengeld oder leben Kinder
    // im Haushalt, gehören diese in der Regel zum Jobcenter (§ 7 Abs. 2, 3 SGB II). Grundsicherung nach § 43 Abs. 1 SGB XII bekommt nur die
    // Person im Rentenalter bzw. voll erwerbsgemindert, für ihren eigenen Bedarf. Kinder: nur ab 14 Jahren bzw. volljährig (ab 15 erwerbsfähig möglich). Die Rechnung für den ganzen Haushalt passt dann nicht:
    // höchstens „möglich“, ohne Betrag.
    // Ebenso, wenn eine Person des Paars die Altersgrenze noch nicht erreicht hat (paarAlter 'nein') und keine volle Erwerbsminderung angegeben ist
    if (!eigen && h.adults === 2 && ((h.erwerb2 && h.brutto2 > 0) || h.art2 === 'alg' || h.young > 0 || h.kids14 > 0 || (h.alter && h.paarAlter === 'nein' && h.emStd !== 'unter3' && !h.wfbm))) {
      const tx = r.tx.filter((t) => t[0].indexOf('schaetz.') !== 0 && t[0].indexOf('bedarf') !== 0);
      return mk(id, 'vielleicht', 'vielleicht', [['ggeld.gemischt']].concat(tx));
    }
    // Grundsicherung im Alter und Wohngeld gibt es nicht zusammen (§ 7 Abs. 1 Satz 1 Nr. 5 WoGG, https://www.gesetze-im-internet.de/wogg/__7.html,
    // Abruf 21.11.2026). Die Karte bleibt unverändert, auch wenn Wohngeld reichen würde (kein Ausschluss durch § 2 Abs. 1 SGB XII, siehe wegeLage);
    // hier nur die Lage für die Anzeige der zwei Wege. Nur im eigenen Haushalt (bei den Eltern oder im Wohnheim kein Wohngeld).
    if (eigen || offen) return r;
    const wr = wohngeld(h);
    if (wr.level !== 'ja' && wr.level !== 'vielleicht') return r;
    const wg = wgVorsichtig(h);
    return wegeLage(r, { wg, kz: 0, summe: wg, kzOffen: false }, luecke, h, true);
  }

  // ---------------------------------------------------------------
  // BAföG
  // ---------------------------------------------------------------
  // § 8 BAföG (https://www.gesetze-im-internet.de/baf_g/__8.html, Abruf 20.11.2026): Aufenthaltsgestattung ist nicht genannt (nur über
  // Abs. 3: 5 Jahre eigene oder 3 Jahre Erwerbstätigkeit eines Elternteils); Duldung erst nach 15 Monaten Aufenthalt (Abs. 2a).
  // Bei asyl daher höchstens „möglich“ mit Hinweis.
  // EU-Bürger: § 8 Abs. 1 Nr. 2 bis 4 BAföG (gleiche Fundstelle, Abruf 20.11.2026): nur mit Recht auf Daueraufenthalt, als Arbeitnehmer
  // oder Selbstständiger (auch Familienangehörige, also Arbeit der Eltern) oder nach Beschäftigung mit Bezug zur Ausbildung. Ohne Arbeit und
  // unter 5 Jahren (euAusschluss) höchstens „möglich“ mit Hinweis; nicht „unwahrscheinlich“, weil die App die Arbeit der Eltern nicht kennt.
  function bafoeg(h) {
    const r = asylHoechstens(h, bafoeg0(h), 'bafoeg.asyl');
    return euAusschluss(h) ? hoechstensMoeglich(r, 'bafoeg.eu') : r;
  }
  // § 51 Abs. 3 und 4 BAföG: Anrechnung, ab der sicher nichts mehr gezahlt wird (Rest ungerundet unter 9,50 € -> gerundet unter 10 €)
  const bafoegNullGrenze = (bedarf) => bedarf - R.bafoeg.minZahlung + 0.5;
  // ---- BAföG: grobe Betragsschätzung (Spanne) ----
  // Formel (Fundstellen siehe R.bafoeg, gesetze-im-internet.de/baf_g, Abruf 21.11.2026):
  //   Betrag = Bedarf (§§ 13, 13a, 14b) − Anrechnung Einkommen der Eltern (§§ 21, 24, 25, § 11 Abs. 4) bzw. eigenes Einkommen (§ 23),
  //            Einkommen des Ehegatten (§ 25) und Vermögen (§§ 29, 30); auf volle Euro gerundet, unter 10 € keine Zahlung (§ 51 Abs. 3, 4).
  // Was die App nicht weiß, geht als Spanne ein: Wohnen bei den Eltern oder nicht, Kranken-/Pflegeversicherung, Geschwister in
  // förderfähiger Ausbildung (Freibetrag 770 € oder Teilung des Einkommens), Einkommen nach § 21 statt Netto, Trauschein, eigene Kinder.
  // Die untere Grenze nimmt jeweils den ungünstigsten Fall, die obere den günstigsten. Gilt nur für ein Studium (Schulen: andere Sätze).
  const BAF = R.bafoeg;
  const bafZahl = (bedarf, anr) => { const x = Math.round(bedarf - anr); return x >= BAF.minZahlung ? x : 0; };
  function bafBedarf(h, ich) {
    // § 13a: familienversichert 0 € (bis 25 nach § 10 SGB V, über den Ehegatten ohne Altersgrenze); sonst 102 + 35 €, ab 30 bis 185 + 48 €
    const famMoeglich = !ich || h.adults === 2 || !(h.alterJahre >= 25);
    const kvMin = famMoeglich ? 0 : BAF.kvStud, kvMax = ich && h.gruppe !== '<30' ? BAF.kvAb30 : BAF.kvStud;
    // § 14b: 160 € je eigenem Kind unter 14 im Haushalt; sicher nur Kinder unter 6 bei Alleinstehenden, höchstens alle Kinder unter 14
    const zMin = ich && h.adults === 1 ? h.kidsU6 * BAF.kindZuschlag : 0;
    const zMax = ich ? (h.kidsAlter ? h.kids - h.kids14 : h.kids) * BAF.kindZuschlag : 0;
    const wE = BAF.grund + BAF.wohnEltern, wA = BAF.grund + BAF.wohnAus;
    return { eltern: [wE + kvMin + zMin, wE + kvMax + zMax], aus: [wA + kvMin + zMin, wA + kvMax + zMax] };
  }
  // Einkommen je Person (Brutto b, Netto n) aus den Angaben; ohne Liste wird das Netto nach dem Brutto aufgeteilt
  function bafPers(h) {
    if (h.liste) return h.pers.map((x, i) => ({ art: x[0], b: x[1], n: x[2], aus: !!x[3], selbst: !!x[4], p: x[5] || 1, i }));
    return h.pers.map((x, i) => ({ art: x[0], b: x[1], n: h.brutto > 0 ? h.netto * x[1] / h.brutto : (i === 0 ? h.netto : 0), selbst: !!x[4], p: i + 1, i }));
  }
  // Höchster möglicher Elterngeld-Freibetrag beim BAföG: § 1 Nr. 2 Buchst. f BAföG-EinkommensV (https://www.buzer.de/s1.htm?a=1&g=BAf%C3%B6G-EinkommensV,
  // Abruf 24.11.2026) zählt Elterngeld nur, „soweit es die nach § 10 BEEG anrechnungsfreien Beträge übersteigt“; das BAföG ist in § 10 Abs. 5
  // BEEG nicht ausgenommen, also gelten Abs. 1, 3, 4 (https://www.buzer.de/10_BEEG.htm): 300 €, bei ElterngeldPlus 150 €, je Kind der Geburt,
  // ohne Bedingung „Einkommen vor der Geburt“ – wie beim Wohngeld. Für die untere Schätzung (lo, „eher nicht“) der höchste mögliche Betrag
  // (wgHi aus derive egFrei, falls vorhanden; sonst 300 € je Kind der Geburt). Bis 24.11.2026: immer 300 €, auch bei Mehrlingen.
  const bafEgFreiMax = (h, x) => (h.egFreiJe && h.egFreiJe[x.i] ? h.egFreiJe[x.i].wgHi : R.elterngeldFrei * (h.egMehr || 1));
  // Monatliches Einkommen nach § 21 BAföG [lo, hi] aus dem heutigen Einkommen. hi: nie kleiner als das Netto (Sozialpauschale 22,3 %
  // bzw. 16,5 %/38,8 % ist mindestens so hoch wie die tatsächlichen Beiträge), lo: Lohn nach § 21 (Steuer = Brutto − Netto − Beiträge);
  // Studierende selbst (Werkstudenten zahlen weniger Beiträge): Steuer höchstens Brutto − Netto. Andere Einkommen: Elterngeld bis 300 € je Kind
  // der Geburt frei (§ 10 Abs. 1, 4 BEEG, siehe bafEgFreiMax), Unterhalt für sich selbst zählt nur versteuert (lo 0), Rente lo 80 %, sonst lo 50 % (Annahme, vorsichtig).
  function bafEink(h, nurP, student) {
    const ps = bafPers(h).filter((x) => !nurP || x.p === nurP);
    let lo = 0, hi = 0, untHi = 0;
    const L = ps.filter((x) => x.art === 'lohn' && !x.selbst && x.b > 0);
    if (L.length) {
      const bL = L.reduce((a, x) => a + x.b, 0), nL = Math.max(0, L.reduce((a, x) => a + x.n, 0));
      const basis = L.reduce((a, x) => { const e = Math.max(0, x.b - BAF.wkJahr / 12); return a + e - Math.min(e * BAF.pausch, BAF.pauschMaxJahr / 12); }, 0);
      const sv = student ? 0 : L.reduce((a, x) => a + svMonat(x.b, lohnAnnahmen(h, x.p)), 0);
      const recht = Math.max(0, basis - Math.max(0, bL - nL - sv));
      lo += student ? recht : Math.min(recht, nL); hi += student ? basis : Math.max(recht, nL);
    }
    ps.forEach((x) => {
      if (L.indexOf(x) >= 0 || x.art === 'ohne') return;
      const n = Math.max(0, x.n);
      hi += n;
      if (x.art === 'unt') untHi += n;
      const nEg = Math.max(0, n - bafEgFreiMax(h, x));
      // Lohn ohne Brutto: Sozialpauschale 22,3 % und Arbeitnehmer-Pauschbetrag statt der echten Beiträge -> lo 80 % minus 80 € (Annahme)
      lo += x.art === 'eg' ? nEg : x.art === 'unt' ? 0 : x.art === 'rente' ? 0.8 * n : x.art === 'lohn' && !x.selbst ? Math.max(0, 0.8 * n - 80) : 0.5 * n;
    });
    return { lo, hi, untHi };
  }
  // Einkommen der Eltern nach § 21 BAföG für die EINSTUFUNG beim Kind (Befund B1, Rechenplan 21.11.2026; bis dahin das Netto).
  // § 21 Abs. 1 BAföG (https://www.gesetze-im-internet.de/baf_g/__21.html, Abruf 21.11.2026): positive Einkünfte (Lohn minus
  // Arbeitnehmer-Pauschbetrag 1.230 €/Jahr, § 9a EStG) minus Einkommensteuer (hier: Brutto − Netto − geschätzte echte Beiträge);
  // Abs. 2 Satz 1 Nr. 1: statt der Beiträge die Sozialpauschale 22,3 %, höchstens 17.200 €/Jahr (rentenversicherungspflichtige
  // Arbeitnehmer; R.bafoeg.pausch, pauschMaxJahr). Das ist für jede Person mit Lohn und bekanntem Brutto „wie amtlich“, nur mit dem
  // heutigen statt dem vorletzten Jahr (§ 24 Abs. 1) – das war beim Netto genauso. Ohne bekanntes Brutto (nur Auszahlung) oder bei
  // anderen Einkommen weiß die App die Einkünfte nach § 21 nicht: für „wahrscheinlich“ (ja) dann das Netto wie bisher (nie zu günstig),
  // für „eher nicht“ (nein) die vorsichtige untere Schätzung (Lohn aus der Auszahlung wie oben, Unterhalt für sich selbst 0 €,
  // Elterngeld bis 300 € frei, sonst das Netto).
  function bafEink21(h) {
    let ja = 0, nein = 0, sumN = 0, basisL = 0, steuerL = 0, bruttoL = 0, zahlL = 0;
    bafPers(h).forEach((x) => {
      sumN += x.n;
      if (x.art === 'ohne') return;
      const n = Math.max(0, x.n);
      if (x.art === 'lohn' && !x.selbst && x.b > 0) {
        const e = Math.max(0, x.b - BAF.wkJahr / 12), basis = e - Math.min(e * BAF.pausch, BAF.pauschMaxJahr / 12);
        const steuer = x.aus ? 0 : Math.max(0, x.b - n - svMonat(x.b, lohnAnnahmen(h, x.p)));
        nein += Math.max(0, basis - steuer);
        if (x.aus) ja += n; else { basisL += basis; steuerL += steuer; bruttoL += x.b; zahlL++; }
        return;
      }
      ja += n;
      // wie bisher: Unterhalt für sich selbst ganz, Elterngeld bis zum höchsten möglichen Freibetrag abgezogen (300 € je Kind der Geburt, § 10 BEEG;
      // Betrag laut Eingabe; ohne Liste das Brutto-Feld)
      nein += n - (x.art === 'unt' ? (h.liste ? n : x.b) : x.art === 'eg' ? Math.min(bafEgFreiMax(h, x), h.liste ? n : x.b) : 0);
    });
    // Prüfung 21.11.2026: Für „wahrscheinlich“ zählt als Steuer höchstens die Lohnsteuer, die das Finanzamt am Ende festsetzt, nicht alles,
    // was zwischen Brutto und Netto fehlt. Grund: Abgezogen wird nur die „zu leistende Einkommensteuer“ (§ 21 Abs. 1 Satz 3 Nr. 3 BAföG, laut
    // Steuerbescheid, § 24 Abs. 2); der Freibetrag 2.540 € gilt nur für verheiratete Eltern (§ 25 Abs. 1 Nr. 1,
    // https://www.gesetze-im-internet.de/baf_g/__25.html, Abruf 21.11.2026), sie werden zusammen veranlagt (Splitting). Ein Netto mit
    // Steuerklasse IV/V oder I, mit Betriebsrente, Pfändung oder anderen Abzügen ließe die Steuer sonst zu hoch und das Einkommen zu klein
    // erscheinen (falsches „wahrscheinlich“). Paar: Splittingtarif auf den gemeinsamen Lohn (Steuerklasse III, zweiter Pauschbetrag vorab
    // abgezogen); allein: Steuerklasse wie lohnAnnahmen. Ohne Kirchensteuer und Solidaritätszuschlag (vorsichtig).
    if (zahlL) {
      const o = lohnAnnahmen(h, 1);
      const amt = h.adults === 2 ? lohnsteuerMonat(Math.max(0, bruttoL - (zahlL - 1) * BAF.wkJahr / 12), Object.assign({}, o, { stkl: 3 })).lst : lohnsteuerMonat(bruttoL, o).lst;
      ja += Math.max(0, basisL - Math.min(steuerL, amt));
    }
    // Rest des Netto, der keiner Person zugeordnet ist (Kapitalerträge über dem Freibetrag, h.netto): wie bisher voll
    const rest = Math.max(0, h.netto - sumN);
    return { ja: ja + rest, nein: nein + rest };
  }
  // Spanne in Text-Schlüssel: untere Grenze auf 10 € ab-, obere aufgerundet (die Spanne enthält den gerechneten Wert sicher)
  function bafSchaetz(min, max) {
    const a = Math.floor(min / 10) * 10, b = Math.ceil(max / 10) * 10;
    if (max < BAF.minZahlung) return null;
    if (min < BAF.minZahlung) return ['schaetz.bis', { b: eur(b) }];
    return a >= b ? ['schaetz.eins', { a: eur(a) }] : ['schaetz.spanne', { a: eur(a), b: eur(b) }];
  }
  const bafWohnTx = (bd, aMax, aMin) => ['bafoeg.betragWohnen', { a: eur(bafZahl(bd.eltern[0], aMax)), b: eur(bafZahl(bd.eltern[1], aMin)), c: eur(bafZahl(bd.aus[0], aMax)), d: eur(bafZahl(bd.aus[1], aMin)) }];
  // Anrechnung des Elterneinkommens E bei ns Geschwistern, davon k in förderfähiger Ausbildung (§ 25 Abs. 1, 3, 4; § 11 Abs. 4)
  function bafAnrEltern(h, E, k) {
    const ns = Math.max(0, h.children - 1), mitFb = ns - k;
    const fb = (h.adults === 2 ? BAF.freiPaar : BAF.freiAllein) + mitFb * BAF.jeKind;
    const q = Math.max(0, BAF.anrechFrei - BAF.anrechFreiKind * mitFb);
    return Math.max(0, E - fb) * q / (1 + k);
  }
  // eMitte: Einkommen für die Einstufung „eher nicht“ (Netto wie bisher, ohne Unterhalt für sich selbst, Elterngeld bis 300 € frei)
  function bafAnrElternSpanne(h, eMitte) {
    const e = bafEink(h, 0, false), ns = Math.max(0, h.children - 1);
    let aMin = Infinity, aMax = 0, aMitteMin = Infinity;
    for (let k = 0; k <= ns; k++) {
      aMin = Math.min(aMin, bafAnrEltern(h, e.lo, k)); aMax = Math.max(aMax, bafAnrEltern(h, e.hi, k));
      aMitteMin = Math.min(aMitteMin, bafAnrEltern(h, eMitte == null ? e.lo : eMitte, k));
    }
    // eigenes Einkommen der Kinder (kindEink): vorsichtig voll auf die untere Grenze; anderer Elternteil bei Alleinstehenden unbekannt
    aMax += h.kindEink || 0;
    if (h.adults === 1) aMax = Infinity;
    return { aMin, aMax, aMitteMin };
  }
  function bafSchaetzKind(h) {
    const bd = bafBedarf(h, false), s = bafAnrElternSpanne(h);
    const sch = bafSchaetz(bafZahl(bd.eltern[0], s.aMax), bafZahl(bd.aus[1], s.aMin));
    if (!sch) return [];
    return [sch, bafWohnTx(bd, s.aMax, s.aMin), ['bafoeg.schule']].concat(h.adults === 1 ? [['bafoeg.andererElternteil']] : [], [['bafoeg.kindHinweis']]);
  }
  // Studierende selbst: eigenes Einkommen (§ 23), Einkommen des Ehegatten (§ 25 Abs. 1 Nr. 2, Abs. 4), Vermögen (§§ 29, 30)
  function bafSchaetzIch(h, vermMin, vermMax) {
    const bd = bafBedarf(h, true);
    const ab30 = h.gruppe === '30-39' || h.gruppe === '40-49';
    const ei = bafEink(h, h.adults === 2 ? 1 : 0, true);
    const fbMin = BAF.freiEigen, fbMax = BAF.freiEigen + (h.adults === 2 ? BAF.freiEigenPartner : 0) + h.children * BAF.jeKind;
    let aMax = Math.max(0, ei.hi - ei.untHi - fbMin) + ei.untHi + vermMax / BAF.bwzMonate;
    const aMin = Math.max(0, ei.lo - fbMax) + vermMin / BAF.bwzMonate;
    if (h.adults === 2) { const ep = bafEink(h, 2, false); aMax += Math.max(0, ep.hi - BAF.freiAllein) * BAF.anrechFrei; }
    // § 11 Abs. 3 Nr. 2 (Abruf 21.11.2026): Das Einkommen der Eltern bleibt nur außer Betracht, wer BEI BEGINN des Ausbildungsabschnitts
    // schon 30 war. Die App kennt nur das Alter heute. Sicher genug erst ab 37 (30 + längste Regelstudienzeit rund 6 1/2 Jahre) oder in
    // der Gruppe 40 bis 49; sonst (unter 37, Alter unbekannt) untere Grenze 0 = „bis etwa“. Vermögen nicht angegeben: ebenso.
    const beginnAb30 = h.gruppe === '40-49' || (ab30 && h.alterJahre >= 37);
    if (!beginnAb30 || h.fehlt.vermoegen) aMax = Infinity;
    const sch = bafSchaetz(bafZahl(bd.eltern[0], aMax), bafZahl(bd.aus[1], aMin));
    if (!sch) return [];
    return [sch, bafWohnTx(bd, aMax, aMin), ['bafoeg.schule']];
  }
  function bafoeg0(h) {
    const id = 'bafoeg';
    if (!h.ausbildung) return mk(id, 'nein', 'vorausFehlt', [['bafoeg.keine']]);
    if (h.ausbildung === 'kindBetrieb') return mk(id, 'nein', 'vorausFehlt', [['bafoeg.betrieb']]);
    // Betriebliche Ausbildung der Person selbst: kein BAföG (§ 2 Abs. 1 BAföG), sondern Berufsausbildungsbeihilfe (§ 56 SGB III);
    // Vollprüfung 24.11.2026, Befunde B-02 / Fable 6
    if (h.ausbildung === 'ich' && h.babBetrieb) return mk(id, 'nein', 'vorausFehlt', [['bafoeg.betrieb']]);
    if (h.ausbildung === 'kind') {
      // Das mitgezählte Baby ist kein Kind in Ausbildung (Gegenprüfung 25.11.2026, Nr. 9); als Geschwister zählt es beim Freibetrag mit
      if (h.children - (h.babyDa || 0) === 0) return mk(id, 'nein', 'vorausFehlt', [['bafoeg.keinKind']]);
      const fb = (h.adults === 2 ? R.bafoeg.freiPaar : R.bafoeg.freiAllein) + Math.max(0, h.children - 1) * R.bafoeg.jeKind;
      const p = { fb: eur(fb) };
      const e21 = bafEink21(h);
      if (e21.ja <= fb) return mk(id, 'ja', 'ja', [['bafoeg.kindJa', p]].concat(bafSchaetzKind(h)));
      // Unterhalt eines Elternteils für sich selbst zählt beim BAföG nur, wenn er versteuert wird (Realsplitting, § 21 Abs. 1 BAföG
      // i. V. m. § 22 Nr. 1a EStG): ohne ihn unter der Grenze -> höchstens „möglich“
      // § 25 Abs. 4 BAföG: angerechnet wird nur der Teil über dem Freibetrag, davon 50 % minus 5 % je Kind mit Freibetrag (Abruf 21.11.2026).
      // „Eher nicht“ erst, wenn diese Anrechnung den höchsten Bedarf (bedarfMax) übersteigt, und zwar auch dann, wenn Geschwister in
      // förderfähiger Ausbildung sind (dann kein Freibetrag 770 € für sie, Einkommen geteilt nach § 11 Abs. 4); sonst „möglich“
      // (bafAnrEltern mit k = 0 ist genau die Anrechnung (e21.nein − fb) × Quote; das Minimum über k deckt sie mit ab)
      const kleinste = bafAnrElternSpanne(h, e21.nein).aMitteMin;
      if (kleinste <= bafoegNullGrenze(R.bafoeg.bedarfMax)) {
        return mk(id, 'vielleicht', 'vielleicht', [['bafoeg.kindRand', p]].concat(bafSchaetzKind(h)));
      }
      return mk(id, 'nein', 'einkoHoch', [['bafoeg.kindNein', p]]);
    }
    // ich selbst: Elterneinkommen unbekannt
    // § 10 Abs. 3 BAföG: Altersgrenze 45 bei Beginn (Ausnahmen möglich); ab 50 unwahrscheinlich
    if (h.gruppe === '50+' || (h.gruppe === '40-49' && !bafoegAlter(h))) {
      return mk(id, h.gruppe === '50+' ? 'nein' : 'vielleicht', h.gruppe === '50+' ? 'vorausFehlt' : 'vielleicht', [['bafoeg.alter']]);
    }
    // § 29 Abs. 1 (Abruf 21.11.2026): 15.000 € bis zur Vollendung des 30. Lebensjahres (sonst 45.000 €), dazu 2.300 € NUR für den
    // Ehegatten oder Lebenspartner und je Kind des Auszubildenden. Trauschein und eigene Kinder fragt die App nicht: Einstufung mit dem
    // größten Freibetrag (vermGrenze), Betrag als Spanne zwischen kleinstem (vermBasis) und größtem Freibetrag.
    const vermBasis = h.gruppe === '<30' ? R.bafoeg.vermBis29 : R.bafoeg.vermAb30;
    const vermGrenze = vermBasis + R.bafoeg.vermJePerson * ((h.adults === 2 ? 1 : 0) + h.children);
    const bedarfIch = R.bafoeg.bedarfMax + R.bafoeg.kindZuschlag * h.children; // § 14b Kinderbetreuungszuschlag
    // § 30 BAföG (Abruf 21.11.2026): nur der Betrag über dem Freibetrag, geteilt durch 12 Monate, mindert das BAföG. „Eher nicht“ erst,
    // wenn das mehr ist als der höchste Bedarf; darunter „möglich“ mit Hinweis
    const verm = h.vermoegen + (h.autoWert || 0);
    const vermUeber = verm - vermGrenze, vermUeberMax = Math.max(0, verm - vermBasis);
    if (vermUeber / R.bafoeg.bwzMonate > bafoegNullGrenze(bedarfIch)) return mk(id, 'nein', 'vermHoch', [['bafoeg.vermHoch', { verm: eur(vermGrenze) }]]);
    const sch = bafSchaetzIch(h, Math.max(0, vermUeber), vermUeberMax);
    // ab 30 (§ 11 Abs. 3 Nr. 2): Hinweis, dass das Einkommen der Eltern dann nicht zählt; sonst der bisherige Hinweis auf die Eltern
    const ichTx = h.gruppe === '30-39' || h.gruppe === '40-49' ? [['bafoeg.ab30']] : [['bafoeg.ich']];
    if (vermUeber > 0) return mk(id, 'vielleicht', 'vielleicht', [['bafoeg.vermTeil', { verm: eur(vermGrenze), monat: eur(Math.round(vermUeber / R.bafoeg.bwzMonate)) }]].concat(ichTx, sch));
    if (vermUeberMax > 0) return mk(id, 'vielleicht', 'vielleicht', [['bafoeg.vermEvtl', { verm: eur(vermBasis), monat: eur(Math.round(vermUeberMax / R.bafoeg.bwzMonate)) }]].concat(ichTx, sch));
    return mk(id, 'vielleicht', 'vielleicht', ichTx.concat(sch));
  }

  // ---------------------------------------------------------------
  // Pflegegeld und Entlastungsbetrag
  // ---------------------------------------------------------------
  function pflege(h) {
    const id = 'pflege';
    if (h.pflegeAntrag) return mk(id, 'vielleicht', 'vielleicht', [['pflege.antrag']]);
    if (h.pflegegrad === 0) return mk(id, 'nein', 'vorausFehlt', [['pflege.keiner']]);
    // Dauerhaft im Pflegeheim: kein Pflegegeld (§ 37 Abs. 1 SGB XI: nur statt häuslicher Pflegehilfe) und kein Entlastungsbetrag (§ 45b Abs. 1
    // SGB XI: nur bei häuslicher Pflege). Die Pflegekasse zahlt den Leistungsbetrag nach § 43 Abs. 2 SGB XI an das Heim, bei Pflegegrad 1 einen
    // Zuschuss (§ 43 Abs. 3). https://www.gesetze-im-internet.de/sgb_11/__37.html, __43.html, __45b.html, Abruf 05.12.2026. Bis 05.12.2026 hieß
    // es auch im Heim „wahrscheinlich“ (Verkaufsreife-Prüfung Pflege, Rechnen Fund 7). Mehr zum Heim steht auf der Karte Hilfe zur Pflege.
    if (h.pflegeHeim) return mk(id, 'nein', 'vorausFehlt', [h.pflegegrad === 1 && pf27(h.heute) ? ['pflege.heim1neu', { betrag: eur(R.pflegeHeim[1]) }] : h.pflegegrad === 1 ? ['pflege.heim1', { betrag: eur(R.pflegeHeim[1]) }] : ['pflege.heim', { betrag: eur(R.pflegeHeim[h.pflegegrad]), pg: h.pflegegrad }]]);
    const W = pflegeWerte(h.heute);
    // Ab 2027: Entlastungsbetrag bei Pflegegrad 1 nur, wenn die Person schon am 31.12.2026 Pflegegrad 1 hatte (§ 144 Abs. 8 SGB XI, bis 30.06.2028).
    // Das fragt die App nicht: höchstens „möglich“; ab Juli 2028 gibt es ihn nicht mehr
    if (h.pflegegrad === 1 && W.neu) return h.heute >= 2028.5 - 1e-9 ? mk(id, 'nein', 'vorausFehlt', [['pflege.pg1ende'], ['pflege.zeit']]) : mk(id, 'vielleicht', 'vielleicht', [['pflege.pg1neu', { ent: eur(W.entl) }], ['pflege.zeit']]);
    if (h.pflegegrad === 1) return mk(id, 'ja', 'ja', [['pflege.pg1', { ent: eur(R.pflege.entlastung) }], ['pflege.zeit']]);
    const pg = h.pflegegrad;
    // Besondere Wohnform der Eingliederungshilfe (Wohnheim): Die Pflegekasse zahlt pauschal 15 % der Vergütung, höchstens 278 € im Monat, an die
    // Einrichtung (§ 43a SGB XI); Pflegegeld nur anteilig für Tage zu Hause (§ 43a Satz 3, § 38 SGB XI). Wer in der Wohnform gepflegt wird, weiß die
    // App nicht sicher -> „möglich“ (Vollprüfung B07, 24.11.2026; vorher „wahrscheinlich“ mit vollem Pflegegeld)
    if (h.wohnform === 'heim') return mk(id, 'vielleicht', 'vielleicht', [['pflege.wohnform', { quote: R.pflege43a.quote, max: eur(R.pflege43a.max) }], ['pflege.zeit']]);
    // Pflegende in Vollrente nach der Regelaltersgrenze sind rentenversicherungsfrei (§ 5 Abs. 4 Satz 1 Nr. 1 SGB VI): keine Beiträge nach § 44 SGB XI,
    // außer mit Teilrente (Vollprüfung B12)
    // Ab 2027 auch nicht mehr mit Teilrente: Beiträge bei Altersrente nur bis zum Monat der Regelaltersgrenze (§ 44 Abs. 1 Satz 2 SGB XI n. F.)
    const renteAlt = h.alter ? [[W.neu ? 'pflege.renteAlt27' : 'pflege.renteAlt']] : [];
    return mk(id, 'ja', 'ja', [[W.neu ? 'pflege.pg2neu' : 'pflege.pg2', { geld: eur(W.geld[pg]), pg, ent: eur(W.entl) }],
      // Pflegegeld ruht nicht: erste 8 Wochen Krankenhaus/Reha (§ 34 Abs. 2 Satz 2 SGB XI), Ausland bis 8 Wochen im Jahr (§ 34 Abs. 1 Nr. 1 Satz 2),
      // in EU/EWR/Schweiz gar nicht (§ 34 Abs. 1a); Rentenbeiträge der Pflegeperson ebenso (§ 34 Abs. 3). Geltende Fassung, Abruf 03.12.2026
      ['pflege.weiter'],
      // Pflegedienst statt Angehörige (Sachleistung, auch kombiniert), Tages- und Nachtpflege zusätzlich
      ['pflege.sach', { sach: eur(R.pflegeSach[pg]), tages: eur(R.pflegeTages[pg]) }],
      // Pflegende Angehörige: Rentenversicherung (§ 44 SGB XI), Pflege-Pauschbetrag (§ 33b Abs. 6 EStG), Steuerermäßigung (§ 35a EStG), Pflegezeit
      ['pflege.rente'], ['pflege.renteWeiter']].concat(renteAlt, [['pflege.pauschbetrag', { betrag: eur(R.pflegePausch[pg]) }], ['pflege.steuer35a'], ['pflege.zeit']]));
  }

  // ---------------------------------------------------------------
  // Menschen mit Behinderung, Rente, Ausbildung, Wohnen (neue Karten)
  // ---------------------------------------------------------------
  const gdbEff = (h) => h.gdb || (h.behinderung ? '100' : '');
  const gdbNum = (h) => { const g = gdbEff(h); return g === 'H' ? 100 : g ? Number(g) : 0; };
  const hatBeh = (h) => !!(h.bhPerson || gdbEff(h) || h.gdbAntrag || h.erwerbsgemindert || h.pflegegrad > 0 || h.pflegeAntrag || h.blind || h.wfbm);
  const keinBeh = (id) => mk(id, 'nein', 'keinBeh', [[id + '.keine']]);

  // Kindergeld für volljährige Kinder mit Behinderung (§ 32 Abs. 4 Satz 1 Nr. 3 EStG)
  function kindergeldBeh(h) {
    const id = 'kgBeh';
    if (h.bhPerson === 'erwNach25') return mk(id, 'nein', 'vorausFehlt', [['kgBeh.nach25']]);
    if (h.bhPerson !== 'erwVor25') return keinBeh(id);
    if (h.bezug.kindergeld) return mk(id, 'na', 'na', [['kgBeh.na']]);
    if (h.bhEinkHoch) return mk(id, 'nein', 'einkoHoch', [['kgBeh.hoch', { gfb: eur(gfbFuer(h.heute)) }]]);
    // Gleiche Aufenthalts-Voraussetzung wie beim Kindergeld: § 62 Abs. 2 EStG (https://www.gesetze-im-internet.de/estg/__62.html,
    // Abruf 20.11.2026): Gestattung nicht genannt, Duldung nur als Beschäftigungsduldung (Nr. 5) -> bei asyl höchstens „möglich“
    if (h.bhSelbst) return asylHoechstens(h, mk(id, 'ja', 'ja', [['kgBeh.ja', { kg: eur(kindergeldFuer(h.heute)) }]]), 'kindergeld.asyl');
    return asylHoechstens(h, mk(id, 'vielleicht', 'vielleicht', [['kgBeh.pruefen', { gfb: eur(gfbFuer(h.heute)) }]]), 'kindergeld.asyl');
  }

  // Erwerbsminderungsrente (§ 43 SGB VI; Quelle: Deutsche Rentenversicherung)
  function erwerbsminderungsrente(h) {
    const id = 'emrente';
    // Das Geburtsjahr gilt der ältesten erwachsenen Person. Bei einem Paar kann die jüngere Person die Regelaltersgrenze noch nicht
    // erreicht haben und erwerbsgemindert sein (die Frage nach der Erwerbsminderung gilt „einer erwachsenen Person“): dann nicht
    // verneinen, sondern höchstens „vielleicht“ (§ 43 Abs. 1 und 2 SGB VI: Rente bis zur Regelaltersgrenze; §§ 35, 235 SGB VI).
    const altPaar = h.alter && h.adults === 2 && h.paarAlter !== 'ja'; // paarAlter 'ja': beide über der Altersgrenze (Frage in SoLo Pflege & Rente)
    if (h.alter && !altPaar) return mk(id, 'nein', 'vorausFehlt', [['emrente.alter']]);
    if (h.bezug.emrente) return mk(id, 'na', 'na', [['emrente.na'], emHinzuTx(h)]);
    if (altPaar) {
      // Auch bei „vielleicht“ den Hinweis auf die Regelaltersgrenze zeigen: Ist die ältere Person betroffen, gibt es die Rente nicht
      const r = emrenteJung(h, id);
      return r.level === 'ja' || r.level === 'vielleicht' ? mk(id, 'vielleicht', 'vielleicht', r.tx.concat([['emrente.alter']])) : r;
    }
    const r = emrenteJung(h, id);
    // Rente als Einkommen angegeben und erwerbsgemindert, unter der Regelaltersgrenze: meist ist das schon die Erwerbsminderungsrente
    // (Verkaufsreife-Prüfung 02.12.2026, Inhalt Fall 12: volle EM-Rente 780 € -> Karte „wahrscheinlich“ als neuer Anspruch). Die Karte
    // zeigt höchstens „möglich“ mit dem Hinweis vorn (andere Renten wie die Witwenrente; beim Paar kann die Rente der anderen Person gehören).
    const hatRente = (h.pers || []).some((x) => x[0] === 'rente' && x[1] > 0);
    if (hatRente && (h.emStd === 'unter3' || h.emStd === '3bis6') && (r.level === 'ja' || r.level === 'vielleicht')) {
      // Prüfung 02.12.2026 (Fable): Welche Rente es ist, fragt die App nicht. Neben einer Witwen-, Unfall- oder Betriebsrente oder einer
      // Rente wegen teilweiser Erwerbsminderung kann die (volle) Erwerbsminderungsrente zusätzlich zustehen (§ 43 Abs. 1, 2 SGB VI,
      // gesetze-im-internet.de/sgb_6/__43.html, Abruf 02.12.2026). „Du bekommst es schon“ wäre dann eine falsche feste Aussage:
      // auch allein nur „möglich“, der Hinweis steht vorn (bis dahin allein „schon vorhanden“).
      return grenzEm(h, mk(id, 'vielleicht', 'vielleicht', [['emrente.laeuft']].concat(r.tx)));
    }
    return grenzEm(h, r);
  }
  // Regelaltersgrenze je nach Geburtsmonat (h.alterGrenz, wie bei der Grundsicherung im Alter): Die Rente wegen Erwerbsminderung gibt es nur
  // bis zum Erreichen der Regelaltersgrenze (§ 43 Abs. 1 und 2 SGB VI, https://www.gesetze-im-internet.de/sgb_6/__43.html; Jahrgänge
  // § 235 Abs. 2 SGB VI, https://www.gesetze-im-internet.de/sgb_6/__235.html, Abruf 12.12.2026). Den Geburtsmonat fragt die App nicht:
  // höchstens „möglich“ mit Hinweis. Bis 12.12.2026 „wahrscheinlich“ (Fallbibliothek F337).
  function grenzEm(h, r) {
    if (!h.alterGrenz || (r.level !== 'ja' && r.level !== 'vielleicht')) return r;
    return mk(r.id, 'vielleicht', 'vielleicht', r.tx.concat([['emrente.alter'], ['rag.grenz']]));
  }
  function emrenteJung(h, id) {
    // Werkstatt: gilt als voll erwerbsgemindert; Rente nach 20 Jahren Wartezeit (§ 43 Abs. 6 SGB VI), sonst wie üblich
    if (!h.emStd && h.wfbm) return h.wfbmJahre >= 20 ? mk(id, 'ja', 'ja', [['emrente.wfbm20']]) : mk(id, 'vielleicht', 'vielleicht', [['emrente.werkstatt']]);
    if (!h.emStd && h.arbeitSit === 'krank' && h.krankWochen && h.krankWochen !== 'unter6') return mk(id, 'vielleicht', 'vielleicht', [['emrente.unklar']]);
    if (!h.emStd) return mk(id, 'nein', 'vorausFehlt', [['emrente.keine']]);
    if (h.emStd === 'unklar') return mk(id, 'vielleicht', 'vielleicht', [['emrente.unklar']]);
    const art = h.emStd === 'unter3' ? 'emrente.voll' : 'emrente.teil';
    // Werkstatt vor der Frage „5 Jahre eingezahlt“ (Verkaufsreife-Prüfung Pflege 05.12.2026, Rechnen Fund 2): Die allgemeine Wartezeit muss
    // VOR Eintritt der Erwerbsminderung erfüllt sein (§ 43 Abs. 2 Satz 1 Nr. 3 SGB VI). Wer schon vorher voll erwerbsgemindert war (in der
    // Werkstatt der übliche Fall, § 43 Abs. 2 Satz 3 Nr. 1), braucht 20 Jahre (§ 43 Abs. 6, § 50 Abs. 2 SGB VI;
    // https://www.gesetze-im-internet.de/sgb_6/__43.html, .../__50.html, Abruf 05.12.2026). Ob die 5 Jahre vor der Werkstatt lagen, fragt
    // die App nicht: ohne 20 Werkstatt-Jahre höchstens „möglich“. Bis 05.12.2026: „wahrscheinlich“ mit „Die Wartezeit ist erfüllt“.
    if (h.wfbm) return h.wfbmJahre >= 20 ? mk(id, 'ja', 'ja', [[art], ['emrente.wfbm20'], emHinzuTx(h)]) : mk(id, 'vielleicht', 'vielleicht', [[art], ['emrente.werkstatt'], emHinzuTx(h)]);
    if (h.em5) return mk(id, 'ja', 'ja', [[art], ['emrente.ja'], emHinzuTx(h)]);
    return mk(id, 'vielleicht', 'vielleicht', [[art], ['emrente.warte'], emHinzuTx(h)]);
  }
  // Hinzuverdienstgrenzen (§ 96a Abs. 1c SGB VI) aus der monatlichen Bezugsgröße des Jahres (2027 erst nach Verkündung der SV-Rechengrößen, sv27)
  function emHinzuTx(h) {
    const hj = h.heute ? Number(h.heute) : (new Date().getFullYear() + new Date().getMonth() / 12);
    const bg = sv27(hj) ? R.famvers.bezug2027 : R.famvers.bezug2026;
    return ['emrente.hinzu', { voll: eur2(R.emHinzu.voll * bg), teil: eur2(R.emHinzu.teilMin * bg) }];
  }

  // Netto grob als Anteil vom Brutto: 60 % (Steuerklasse V, hohe Abzüge) bis 72 %, bei kleinem Brutto (bis 2.000 €) bis 80 %.
  // Obere Grenze mindestens so hoch wie das Netto in Steuerklasse III (Paar, oft mit Kindern, wenig oder keine Lohnsteuer):
  // nettoIII = Brutto minus Sozialversicherung (sv, beim Arbeitslosengeld pauschal 20 %) minus Lohnsteuer und Soli in Steuerklasse III.
  const nettoSpanne = (b, nettoIII) => [R.alg.netto[0], Math.max(b <= R.alg.kleinBis ? R.alg.nettoKlein : R.alg.netto[1], b > 0 ? nettoIII / b : 0)];

  // Arbeitslosengeld I (§§ 136 ff. SGB III). Verfügbar ist nur, wer eine Beschäftigung ausüben „kann und darf“ (§ 138 Abs. 1 Nr. 3,
  // Abs. 5 Nr. 1 SGB III, https://www.gesetze-im-internet.de/sgb_3/__138.html, Abruf 20.11.2026): im Asylverfahren oder mit Duldung
  // hängt das an der Arbeitserlaubnis -> höchstens „möglich“ mit Hinweis
  function alg1(h) {
    return asylHoechstens(h, algRente(h, algGrenz(h, alg10(h))), 'alg1.asyl');
  }
  // Regelaltersgrenze je nach Geburtsmonat (h.alterGrenz): kein Arbeitslosengeld ab dem Monat nach Erreichen der Regelaltersgrenze
  // (§ 136 Abs. 2 SGB III, https://www.gesetze-im-internet.de/sgb_3/__136.html; Jahrgänge § 235 Abs. 2 SGB VI,
  // https://www.gesetze-im-internet.de/sgb_6/__235.html, Abruf 12.12.2026). Den Geburtsmonat fragt die App nicht: höchstens „möglich“
  // mit Hinweis (wie die Grundsicherung im Alter). Bis 12.12.2026 „wahrscheinlich“ mit Dauer und Betrag (Fallbibliothek F377).
  function algGrenz(h, r) {
    if (!h.alterGrenz || (r.level !== 'ja' && r.level !== 'vielleicht')) return r;
    return mk(r.id, 'vielleicht', 'vielleicht', r.tx.filter((x) => x[0] !== 'alg1.alter').concat([['alg1.alter'], ['rag.grenz']]));
  }
  // Rente als Einkommen jeder erwachsenen Person (dann bekommt sie auch die arbeitslose Person): Bei einer Altersrente oder einer Rente wegen
  // voller Erwerbsminderung ruht das Arbeitslosengeld (§ 156 Abs. 1 Satz 1 Nr. 3, 4 SGB III, gesetze-im-internet.de/sgb_3/__156.html,
  // Abruf 03.12.2026); bei Witwenrente oder Rente wegen teilweiser Erwerbsminderung nicht. Welche Rente es ist, fragt die App nicht:
  // höchstens „möglich“ mit Hinweis vorn (wie emrente.laeuft). Bis 03.12.2026 „wahrscheinlich“ mit Betrag neben laufender Rente.
  function algRente(h, r) {
    if (r.level !== 'ja' && r.level !== 'vielleicht') return r;
    const pers = h.pers || [], hat = (p) => pers.some((x, i) => x[0] === 'rente' && x[1] > 0 && (h.liste ? x[5] === p : i === p - 1));
    if (!(hat(1) && (h.adults !== 2 || hat(2)))) return r;
    return mk(r.id, 'vielleicht', 'vielleicht', [['alg1.rente']].concat(r.tx));
  }
  function alg10(h) {
    const id = 'alg1';
    const melden = ['alg1.melden'];
    if (h.art1 === 'alg' || (h.adults === 2 && h.art2 === 'alg') || (h.pers || []).some((x) => x[0] === 'alg' && x[1] > 0)) return mk(id, 'na', 'na', [['alg1.na']]);
    // Krankengeld läuft aus: Arbeitslosengeld trotz eingeschränkter Leistungsfähigkeit (Nahtlosigkeit, § 145 SGB III)
    // Auch hier gilt § 136 Abs. 2 SGB III (kein Anspruch ab der Regelaltersgrenze; gesetze-im-internet.de/sgb_3/__136.html, Abruf 24.11.2026,
    // docs/PRUEFLISTE.md `alter-paar`; Lücke gefunden mit dem Zufallsabgleich unpassender Karten 03.12.2026):
    // allein über der Grenze „nein“, beim Paar (Alter der ältesten Person) „möglich“ mit Hinweis. Bis 03.12.2026 auch mit 80 Jahren „möglich“.
    if (h.arbeitSit === 'krank' && h.krankWochen === 'ende') {
      if (h.alter && h.adults !== 2) return mk(id, 'nein', 'vorausFehlt', [['alg1.alter']]);
      return mk(id, 'vielleicht', 'vielleicht', [['alg1.nahtlos']].concat(h.alter ? [['alg1.alter']] : [], [melden]));
    }
    if (h.arbeitSit !== 'arbeitslos') return mk(id, 'nein', 'vorausFehlt', [['alg1.keine']]);
    // Bei einem Paar gilt das Geburtsjahr der ältesten Person; die jüngere kann arbeitslos sein und die Grenze noch nicht erreicht haben
    // (§ 136 Abs. 2 SGB III: kein Anspruch erst ab der Regelaltersgrenze) – dann nicht verneinen.
    if (h.alter && h.adults !== 2) return mk(id, 'nein', 'vorausFehlt', [['alg1.alter']]);
    if (h.alter) return mk(id, 'vielleicht', 'vielleicht', [['alg1.zeit'], ['alg1.alter'], melden]);
    // Selbstständige: Arbeitslosengeld nur mit freiwilliger Arbeitslosenversicherung (§ 28a SGB III)
    if (h.selbst) return mk(id, 'vielleicht', 'vielleicht', [['alg1.selbst'], melden]);
    if (!h.algZeit) return mk(id, 'vielleicht', 'vielleicht', [['alg1.zeit'], melden]);
    // Minijob ist arbeitslosenversicherungsfrei (§ 27 Abs. 2 SGB III): zählt nicht für den Anspruch
    if (h.lohnVorher > 0 && h.lohnVorher <= R.minijob) return mk(id, 'vielleicht', 'vielleicht', [['alg1.minijob', { mini: eur(h.minijob) }], melden]);
    const zwischen = h.lohnVorher > 0 && h.lohnVorher <= h.minijob; // siehe miniUebergang
    const p = h.children > 0 ? R.alg.satzKind : R.alg.satz;
    const tx = (zwischen ? [miniUebergang(h)] : []).concat([['alg1.ja', { p: Math.round(p * 100) }]]);
    // Paar: Das Alter gilt der ältesten Person; die arbeitslose Person kann jünger sein und eine kürzere Dauer haben
    // (§ 147 Abs. 2 SGB III, https://www.gesetze-im-internet.de/sgb_3/__147.html, Abruf 24.11.2026). Vom Alter hängt die Dauer erst ab
    // 30 Versicherungsmonaten ab (15, 18, 24 Monate ab 50, 55, 58 Jahren); darunter (6, 8, 10, 12 Monate) gilt sie für jedes Alter.
    // Deshalb beim Paar nur dann keine konkrete Dauer, wenn eine Zeile mit Altersgrenze in Frage kommt.
    const algAlterOffen = h.adults === 2 && R.alg.dauer.some((r) => r[1] > 0 && h.algMonate >= r[0]);
    if (h.algMonate && !algAlterOffen) {
      const row = R.alg.dauer.find((r) => h.algMonate >= r[0] && h.alterJahre >= r[1]);
      tx.push(['alg1.dauer', { m: row[2] }]);
    } else tx.push(['alg1.dauerMin']);
    if (h.lohnVorher > 0) {
      // Früherer Lohn (Prüfrunde 9, A4): ab 2027 kann er aus 2026 oder 2027 sein. Untere Grenze mit der Beitragsbemessungsgrenze 2026, obere mit 2027
      const b = Math.min(h.lohnVorher, R.alg.bbg), bHi = Math.min(h.lohnVorher, sv27(h.heute) ? R.alg.bbg2027 : R.alg.bbg);
      // § 153 Abs. 1 SGB III (https://www.gesetze-im-internet.de/sgb_3/__153.html, Abruf 21.11.2026): Leistungsentgelt = Brutto minus
      // Sozialversicherungspauschale 20 % minus Lohnsteuer und Soli. Merkblatt 1 für Arbeitslose (BA), Abschnitt 4: Bemessungsentgelt 80 € am Tag
      // (das sind 2.433,33 € Monatslohn), Steuerklasse III, Kind -> 42,88 € am Tag (1.286,40 € im Monat); muss in der Spanne liegen
      // Seit 02.12.2026 (Verkaufsreife-Prüfung, Inhalt: Spanne bei Steuerklasse V und hohen Löhnen bis etwa 10 % zu hoch): Die Lohnsteuer hängt
      // von der Steuerklasse zu Jahresbeginn ab (§ 153 Abs. 2 SGB III), die die App nicht fragt. Untere Grenze: Leistungsentgelt in Steuerklasse V
      // (höchste Lohnsteuer, die beim Arbeitslosengeld vorkommt), obere: Steuerklasse III (niedrigste). Lohnsteuer nach dem Programmablaufplan
      // mit der Vorsorgepauschale des § 153 Abs. 1 Satz 4 (ermäßigter KV-Satz, PV-Satz ohne Zuschlag und Abschläge, BBG der RV), ohne
      // Kinderfreibeträge (Satz 3 Nr. 1: keine Freibeträge, die nicht jedem zustehen). Untere Grenze auf 10 € ab-, obere aufgerundet.
      // Bis 02.12.2026: 60 % vom Brutto als untere Grenze (4.500 € in Steuerklasse V: 1.620 € statt etwa 1.480 €).
      // gesetze-im-internet.de/sgb_3/__153.html, __149.html, __151.html, Abruf 02.12.2026.
      // Prüfung 02.12.2026 (Fable): Bemessungsentgelt ist das Entgelt je Kalendertag (§ 151 Abs. 1 SGB III; Fachliche Weisungen der BA zu
      // § 151, Stand 02/2026, Rz. 151.8: Summe der Entgelte geteilt durch die belegten Kalendertage, im Jahr 365); die Lohnsteuer wird vom
      // Tageslohn mal 360 gerechnet (§ 39b Abs. 2 Satz 2 EStG), gezahlt wird der volle Monat mit 30 Tagen (§ 154 Satz 2 SGB III). Bei gleichem
      // Monatslohn liegt das Arbeitslosengeld deshalb rund 1,4 % unter der Rechnung mit dem Monatslohn (4.500 €, Steuerklasse V: 1.468,50 €
      // statt 1.486 €; die untere Grenze 1.480 € lag darüber). Darum rechnet die App mit Tagesentgelt x 30.
      // gesetze-im-internet.de/sgb_3/__151.html, __153.html, __154.html, estg/__39b.html, estg/__32a.html, Abruf 02.12.2026.
      const tag = (x) => Math.round(x * 12 / 365 * 100) / 100 * 30;
      const le = (stkl, bm) => { const t = lohnsteuerMonat(bm, { stkl, heute: h.heute }); return Math.max(0, bm * (1 - R.alg.svPausch) - t.lst - t.soli); };
      const lo = Math.floor(le(5, tag(b)) * p / 10) * 10, hi = Math.ceil(le(3, tag(bHi)) * p / 10) * 10;
      tx.push(lo >= hi ? ['schaetz.eins', { a: eur(hi) }] : ['schaetz.spanne', { a: eur(lo), b: eur(hi) }]);
    }
    // Sperrzeit bei eigener Kündigung oder Aufhebungsvertrag (§ 159 SGB III); Nebeneinkommen 165 € frei (§ 155 SGB III)
    tx.push(['alg1.sperrzeit', { wochen: R.alg.sperrWochen }], ['alg1.neben', { frei: eur(R.alg.nebenFrei) }], melden);
    return mk(id, zwischen ? 'vielleicht' : 'ja', zwischen ? 'vielleicht' : 'ja', tx);
  }
  // Früherer Lohn zwischen der Minijob-Grenze 2026 und der von 2027 (Prüfrunde 9, A4, Fehlerart „Wert nach heute statt nach Zeitraum“): 2026 war er
  // versicherungspflichtig, 2027 ist er ein Minijob. Der Check fragt nicht, aus welchem Jahr der Lohn ist → „möglich“ mit beiden Grenzen. Test [r9-lohnvorher]
  function miniUebergang(h) { return ['mini.uebergang', { alt: eur(R.minijob), mini: eur(h.minijob) }]; }

  // Krankengeld (§§ 44 ff. SGB V)
  // Ab 1.1.2027 (GKV-Beitragssatzstabilisierungsgesetz vom 24.7.2026, BGBl. 2026 I Nr. 228, Art. 1 Nr. 18 b, 20, 21, in Kraft nach Art. 8 Abs. 2):
  // Reha-Antrag bzw. Antrag auf Regelaltersrente (nur diese, § 51 Abs. 2) auf Aufforderung binnen 4 statt 10 Wochen (§ 51 Abs. 1, 2 SGB V n. F.) -> Tipp s.krankengeld.tip27 (siehe evaluate);
  // endet das Arbeitsverhältnis während der Arbeitsunfähigkeit, ab dem Folgetag 60 % / mit Kind 67 % vom Netto (§ 47 Abs. 2a n. F.) -> Hinweis
  // krank.ende27 (die App fragt nicht, ob das Arbeitsverhältnis endet; die Schätzung gilt für ein fortbestehendes); kein Krankengeld bei
  // Teilrente wegen Alters über zwei Drittel der Vollrente (§ 50 Abs. 1 Satz 1 Nr. 1 n. F.) -> krank.rente27. Umschaltung mit heute >= 2027.
  function krankengeld(h) {
    const id = 'krankengeld';
    if (h.art1 === 'kg' || (h.adults === 2 && h.art2 === 'kg') || (h.pers || []).some((x) => x[0] === 'kg' && x[1] > 0)) return mk(id, 'na', 'na', [['krank.na'], ['krank.78']]);
    if (h.arbeitSit !== 'krank') return mk(id, 'nein', 'vorausFehlt', [['krank.keine']]);
    if (h.krankWochen === 'ende') return mk(id, 'nein', 'vorausFehlt', [['krank.ende']]);
    // Selbstständige: Krankengeld nur mit Wahlerklärung oder Wahltarif der Krankenkasse (§ 44 Abs. 2 Nr. 2, § 53 Abs. 6 SGB V)
    if (h.selbst) return mk(id, 'vielleicht', 'vielleicht', [['krank.selbst'], ['krank.78']]);
    // Minijob (bis zur Minijob-Grenze): nicht krankenversichert über die Arbeit, daher kein Krankengeld (§ 7 SGB V, § 44 SGB V)
    if (h.lohnVorher > 0 && h.lohnVorher <= R.minijob) return mk(id, 'nein', 'vorausFehlt', [['krank.minijob', { mini: eur(h.minijob) }]]);
    const zwischen = h.lohnVorher > 0 && h.lohnVorher <= h.minijob; // siehe miniUebergang
    const tx = (zwischen ? [miniUebergang(h)] : []).concat([[h.krankWochen === 'unter6' ? 'krank.lfz' : 'krank.ja']]);
    // Rente: Vollrente wegen Alters oder Rente wegen voller Erwerbsminderung beendet den Anspruch auf Krankengeld (§ 50 Abs. 1 Satz 1 Nr. 1
    // SGB V); Teilrente wegen Alters oder Rente wegen teilweiser Erwerbsminderung kürzen es, wenn sie nach Beginn der Arbeitsunfähigkeit
    // beginnen (§ 50 Abs. 2 SGB V; https://www.gesetze-im-internet.de/sgb_5/__50.html, Abruf 20.11.2026). Welche Rente es ist, fragt die
    // App nicht: bei Einkommensart Rente (erste Person) höchstens „möglich“, Hinweis vorn, Betrag nur als Obergrenze
    const rente = (h.pers || []).some((x, i) => x[0] === 'rente' && x[1] > 0 && (h.liste ? x[5] : i + 1) === 1);
    if (rente) tx.unshift([h.heute >= 2027 ? 'krank.rente27' : 'krank.rente']);
    if (h.heute >= 2027) tx.push(['krank.ende27']);
    if (h.lohnVorher > 0) {
      // Untere Grenze der Spanne mit der Beitragsbemessungsgrenze 2026, obere mit 2027: Beginn der Krankheit ist nicht bekannt (Prüfrunde 9, A4)
      const b = Math.min(h.lohnVorher, R.krank.bbg), bHi = Math.min(h.lohnVorher, sv27(h.heute) ? R.krank.bbg2027 : R.krank.bbg);
      // Netto grob 60-72 % des Bruttos; Krankengeld = min(70 % brutto, 90 % netto), abzüglich der Beiträge
      const kgv = (q, x) => r10(Math.min(R.krank.satz * x, R.krank.nettoMax * x * q) * (1 - R.krank.abzug));
      // Krankengeld rechnet mit dem echten Netto (§ 47 Abs. 1 SGB V): obere Grenze mindestens das Netto in Steuerklasse III (nettoLohn)
      const spanne = (x) => nettoSpanne(x, nettoLohn(x, { stkl: 3, heute: h.heute }).netto);
      tx.push(['schaetz.spanne', { a: eur(kgv(spanne(b)[0], b)), b: eur(kgv(spanne(bHi)[1], bHi)) }]);
    }
    tx.push(['krank.78']);
    const sicher = h.krankWochen !== 'unter6' && !rente && !zwischen;
    return mk(id, sicher ? 'ja' : 'vielleicht', sicher ? 'ja' : 'vielleicht', tx);
  }

  // Elterngeld (BEEG)
  // Ein Monatsbetrag. vor/nach: Netto vor bzw. nach der Geburt (nach: null = keine Arbeit nach der Geburt), kinder: Kinder dieser Geburt,
  // bonus: Geschwisterbonus sicher, plus: ElterngeldPlus statt Basiselterngeld. Regeln und Quellen bei R.eg.
  function elterngeldBerechnen(netto, opt) {
    const E = R.eg, o = opt || {};
    // Elterngeld-Netto: vom Netto noch ein Zwölftel des Arbeitnehmer-Pauschbetrags ab (§ 2c Abs. 1 BEEG: 1.230 € / 12 = 102,50 €; der Schnellrechner des Bundes zieht nur 83,33 € ab, siehe R.eg)
    const n = Math.max(0, netto - E.pausch);
    let q = E.satz;
    // § 2 Abs. 2 BEEG: 0,1 Prozentpunkte für je (volle) 2 € Abstand zur Grenze
    if (n < E.grenzeUnten) q = Math.min(1, E.satz + Math.floor((E.grenzeUnten - n) / 2) * 0.001);
    else if (n > E.grenzeOben) q = Math.max(E.satzHoch, E.satz - Math.floor((n - E.grenzeOben) / 2) * 0.001);
    const ohne = Math.min(E.max, n * q); // ohne Einkommen nach der Geburt (§ 2 Abs. 1)
    // § 2 Abs. 3: mit Einkommen nach der Geburt der Prozentsatz (nach dem Einkommen VOR der Geburt) des Unterschieds, vor höchstens 2.770 €;
    // das Netto danach wie das davor um das Zwölftel des Pauschbetrags gemindert (§ 2 Abs. 1 Satz 3, § 2c Abs. 1)
    let kern = o.nach > 0 ? Math.min(E.max, q * Math.max(0, Math.min(n, E.deckel) - Math.max(0, o.nach - E.pausch))) : ohne;
    const f = o.plus ? 0.5 : 1; // § 4a Abs. 2 Satz 3: Mindestbetrag, Mindest-Geschwisterbonus und Mehrlingszuschlag halbiert
    kern = Math.max(E.min * f, kern);
    // § 4a Abs. 2 Satz 2: ElterngeldPlus höchstens die Hälfte des Basiselterngelds ohne Einnahmen. Am Kern gedeckelt: Geschwisterbonus (10 %)
    // und Mehrlingszuschlag kommen beim Basiselterngeld genauso dazu und werden beim ElterngeldPlus halbiert, das Ergebnis ist dasselbe.
    if (o.plus) kern = Math.min(kern, Math.max(E.min, ohne) / 2);
    const bonus = o.bonus ? Math.max(E.bonusMin * f, kern * E.bonus) : 0; // § 2a Abs. 1: 10 %, mindestens 75 €
    return kern + bonus + E.mehrling * f * Math.max(0, (o.kinder || 1) - 1); // § 2a Abs. 4: je 300 € ab dem zweiten Kind der Geburt
  }
  // Elterngeld-Netto nach §§ 2c, 2e, 2f BEEG aus dem eingegebenen Netto (Befund E2, 21.11.2026). Amtlich: Brutto − Steuern (Lohnsteuer,
  // Solidaritätszuschlag, Kirchensteuer 8 % nach dem Programmablaufplan, § 2e) − Sozialabgaben pauschal 21 % (§ 2f) − 1/12 des
  // Arbeitnehmer-Pauschbetrags (§ 2c, zieht elterngeldBerechnen ab). SoLo fragt nur das Netto: Es rechnet daraus das Brutto zurück
  // (bruttoAusNetto, Steuerklasse wie lohnAnnahmen; Kinder vor der Geburt für die Pflegeversicherung) und ersetzt die echten Beiträge durch
  // die Pauschale. Die Steuer bleibt dabei die im Netto enthaltene (gleiche Annahmen hin und zurück). Folge: Elterngeld-Netto = Netto +
  // echte Beiträge − 21 % des Bruttos; bei gesetzlich Versicherten 2026 je nach Kinderzahl (Pflegeversicherung) etwa 0,85 % des Bruttos weniger
  // bis 0,75 % mehr als das Netto (kinderlos 21,75 %, ein Kind 21,15 %, fünf Kinder 20,15 % echte Beiträge; Prüfung 21.11.2026).
  // Nicht nachgebaut (Betrag bleibt beim Netto): Minijob (§ 2f Abs. 2 Satz 2: keine Abzüge, Netto = Brutto) und Übergangsbereich bis 2.000 €
  // (§ 2f Abs. 2 Satz 3 mit § 344 Abs. 4 SGB III). Privat Versicherte, Beamte, Kirchensteuer und ein anderes Steuerjahr (§ 2e Abs. 1: Programmablaufplan
  // vom 1. Januar des Vorjahres der Geburt) kennt die App nicht; der Betrag bleibt eine Schätzung (Text eg.ja: „etwa“).
  function egNettoAmtlich(h, netto, nachGeburt) {
    if (!(netto > 0)) return netto;
    const kinder = (h.kids || 0) + (h.young || 0) - (!nachGeburt && h.baby === 'da' ? (h.egKinder || 1) : 0) + (nachGeburt && h.baby === 'bald' ? (h.egKinder || 1) : 0);
    const o = lohnAnnahmen(Object.assign({}, h, { kids: Math.max(0, kinder), young: 0 }), 1);
    const P = lohnParam(o.heute || 2026);
    const brutto = bruttoAusNetto(netto, o);
    if (brutto <= P.uebergang) return netto;
    return Math.round((netto + svMonat(brutto, o) - R.eg.svPausch * brutto) * 100) / 100;
  }
  function elterngeld(h) {
    const id = 'elterngeld';
    if (!h.baby) return mk(id, 'nein', 'vorausFehlt', [['eg.keine']]);
    if ((h.pers || []).some((x) => x[0] === 'eg' && x[1] > 0)) return mk(id, 'na', 'na', [['eg.na']]);
    if (h.asyl) return mk(id, 'vielleicht', 'vielleicht', [['eg.asyl']]);
    // Einkommensgrenze § 1 Abs. 8 BEEG (https://www.gesetze-im-internet.de/beeg/__1.html, Abruf 24.11.2026): zu versteuerndes Einkommen im
    // letzten Jahr vor der Geburt über 175.000 € (Paar: beide zusammen) -> kein Elterngeld. Die App kennt nur das heutige Brutto aus Arbeit
    // (Selbstständige: Gewinn). Über 175.000 € Brutto im Jahr höchstens „möglich“ mit der Grenze vorn (Vollprüfung familie B5). Kein „eher
    // nicht“: Vom zu versteuernden Einkommen gehen außer Werbungskosten und Vorsorgeaufwendungen auch Kinderfreibeträge, Kinderbetreuungskosten,
    // Kirchensteuer u. a. ab (§ 2 Abs. 5 EStG; Paar 2 × 110.000 € mit Kind etwa 174.600 €), und es zählt das Jahr vor der Geburt, nicht das
    // heutige Brutto (Gegenprüfung 25.11.2026, Nr. 1; bis dahin „eher nicht“ ab 175.000 € / 0,8).
    const jahrArbeit = 12 * (h.pers || []).reduce((a, x) => a + (x[0] === 'lohn' ? x[1] : 0), 0);
    const grenzeTx = ['eg.grenze', { grenze: eur(R.eg.einkommenGrenze) }];
    const r = elterngeld0(h);
    if (!(jahrArbeit > R.eg.einkommenGrenze) || (r.level !== 'ja' && r.level !== 'vielleicht')) return r;
    return mk(id, 'vielleicht', r.level === 'ja' ? 'vielleicht' : r.hl, [grenzeTx].concat(r.tx.filter((t) => t[0] !== 'eg.grenze')));
  }
  function elterngeld0(h) {
    const id = 'elterngeld';
    const monate = R.eg.monate + R.eg.partner; // Paare zusammen 14, Alleinerziehende allein 14 (§ 4 Abs. 4, 6 BEEG)
    const tx = [];
    const kinder = h.egKinder, mehr = { zuschlag: eur(R.eg.mehrling) };
    if (h.egVor == null) {
      tx.push(['eg.ohneBetrag', { min: eur(R.eg.min), max: eur(R.eg.max) }]);
      if (kinder > 1) tx.push(['eg.mehrlingeOhne', mehr]);
    } else {
      // Geschwisterbonus (§ 2a Abs. 1 BEEG): 10 %, mindestens 75 €, wenn im Haushalt ein weiteres Kind unter 3 oder zwei unter 6 leben.
      // SoLo kennt nur Kinder unter 6: zwei oder mehr sicher, eines nur als Hinweis (ob es unter 3 ist, weiß SoLo nicht).
      // Mehrlinge: Mitgezählt werden nur Kinder, für die es keinen Mehrlingszuschlag gibt (§ 2a Abs. 1 Satz 2), also das erste Kind der Geburt;
      // ist das Baby schon da, stecken alle Kinder der Geburt in kidsU6.
      const geschw = h.baby === 'bald' ? h.kidsU6 : Math.max(0, h.kidsU6 - kinder);
      const vor = egNettoAmtlich(h, h.egVor, false), nach = h.egNach > 0 ? egNettoAmtlich(h, h.egNach, true) : h.egNach;
      const o = { nach, kinder, bonus: geschw >= 2 };
      const basis = elterngeldBerechnen(vor, o), plus = elterngeldBerechnen(vor, Object.assign({ plus: true }, o));
      tx.push(['eg.ja', { basis: eur(basis), plus: eur(plus), monate }], ['schaetz.eins', { a: eur(r10(basis)) }]);
      // § 4 Abs. 6 BEEG (gleichzeitig Basiselterngeld nur 1 Monat), § 4b BEEG (Partnerschaftsbonus), Abruf 24.11.2026 (Vollprüfung familie B20, Fable 27)
      if (h.adults === 2) tx.push(['eg.paar']);
      if (h.egNach > 0) {
        const kern = elterngeldBerechnen(vor, { nach });
        tx.push([kern <= R.eg.min ? 'eg.teilzeitMin' : 'eg.teilzeit', { nach: eur(h.egNach), deckel: eur(R.eg.deckel), min: eur(R.eg.min) }],
          ['eg.teilzeitPlus', { halb: eur(elterngeldBerechnen(vor, { kinder, bonus: o.bonus }) / 2) }],
          ['eg.teilzeitStunden']); // § 1 Abs. 1 Nr. 4, Abs. 6 Nr. 1 BEEG: höchstens 32 Wochenstunden im Durchschnitt des Lebensmonats
      } else tx.push(['eg.teilzeitOffen']);
      if (kinder > 1) tx.push([kinder >= 3 ? 'eg.mehrlingeDrei' : 'eg.mehrlinge', mehr]);
      if (geschw >= 2) tx.push(['eg.geschwister', { min: eur(R.eg.bonusMin) }]);
      else if (geschw === 1) tx.push(['eg.geschwisterVielleicht', { min: eur(R.eg.bonusMin) }]);
    }
    // § 1 Abs. 7 BEEG: Drittstaatsangehörige nur mit bestimmten Titeln (Vollprüfung familie B9)
    tx.push(['eg.mutterschaft'], ['eg.grenze', { grenze: eur(R.eg.einkommenGrenze) }]);
    if (!h.eu) tx.push(['familie.titel']);
    return mk(id, h.egVor == null ? 'vielleicht' : 'ja', h.egVor == null ? 'vielleicht' : 'ja', tx);
  }

  // Einkommensgrenze § 85 Abs. 1 SGB XII (https://www.gesetze-im-internet.de/sgb_12/__85.html, Abruf 21.11.2026): zweifache Regelbedarfsstufe 1
  // + Aufwendungen für die Unterkunft + Familienzuschlag 70 % der Regelbedarfsstufe 1, „auf volle Euro aufgerundet“ (563 € -> 395 €), je weitere Person.
  // Unterkunft MIT Heizung (ganze Warmmiete): BSG, Urteil vom 30.04.2020, B 8 SO 1/19 R, Leitsatz: Auch ab dem 1.1.2016 sind die Heizkosten
  // als Aufwendungen für die Unterkunft einzustellen (https://www.bsg.bund.de/SharedDocs/Entscheidungen/DE/2020/2020_04_30_B_08_SO_01_19_R.html,
  // Abruf 21.11.2026; ambulante Leistungen). § 85 nennt die Heizung nicht. Manche Träger rechnen trotzdem ohne Heizung (Pflegestützpunkte
  // Berlin, Informationsblatt Nr. 37, 12/2025); die Karte bleibt deshalb „möglich“ und nennt die Grenze mit „etwa“.
  function hzpGrenze(h) {
    const rs1 = R.regelbedarf.alleinstehend;
    return R.hzp.grund * rs1 + h.miete + Math.ceil(R.hzp.familie * rs1) * (h.persons - 1);
  }

  // Hilfe zur Pflege (SGB XII, 7. Kapitel): wenn Pflegekasse und eigenes Geld nicht reichen (Pflegedienst, Tagespflege, Heim)
  function hilfeZurPflege(h) {
    const id = 'hzp';
    if (h.pflegegrad < 1 && !h.pflegeAntrag) return mk(id, 'nein', 'vorausFehlt', [['hzp.keine']]);
    // EU-Bürger ohne Arbeit, unter 5 Jahren: keine Leistungen nach § 23 Abs. 1 SGB XII (umfasst Hilfe zur Pflege), Ausnahmen Härte
    // (Satz 6) und nach 5 Jahren (Satz 7) – § 23 Abs. 3 SGB XII, https://www.gesetze-im-internet.de/sgb_12/__23.html, Abruf 20.11.2026.
    // Gleiche Logik und Stufe wie bei der Grundsicherung im Alter (euAusschluss)
    if (euAusschluss(h)) return mk(id, 'nein', 'ausschluss', [['sh.eu']]);
    if (vermSGB12(h) > R.grundsicherung.schonAllein * h.adults + 500 * h.children) return mk(id, 'nein', 'vermHoch', [['hzp.verm']].concat(vermBald(vermSGB12(h), R.grundsicherung.schonAllein * h.adults + 500 * h.children)));
    // § 23 Abs. 2 SGB XII: keine Sozialhilfe für Leistungsberechtigte nach § 1 AsylbLG (https://www.gesetze-im-internet.de/sgb_12/__23.html,
    // Abruf 20.11.2026). Nach 36 Monaten SGB XII entsprechend (§ 2 Abs. 1 AsylbLG), davor nur im Einzelfall (§ 6 Abs. 1 AsylbLG,
    // https://www.gesetze-im-internet.de/asylblg/__6.html, Abruf 20.11.2026)
    // Barbetrag im Heim (§ 27b Abs. 3 Satz 2 Nr. 1 SGB XII): mindestens 27 % der Regelbedarfsstufe 1, aus R berechnet
    const barbetrag = ['hzp.barbetrag', { betrag: eur2(R.barbetragQuote * R.regelbedarf.alleinstehend) }];
    if (h.asyl) return mk(id, 'vielleicht', 'vielleicht', [['hzp.asyl'], ['hzp.heim'], barbetrag]);
    // Pflegegrad 1: Hilfe zur Pflege nur für Pflegehilfsmittel, Wohnumfeld, digitale Pflegeanwendungen und den Entlastungsbetrag (§ 63 Abs. 2
    // SGB XII, https://www.buzer.de/63_SGB_XII.htm, Abruf 24.11.2026). Bis 24.11.2026 „nein“ (Vollprüfung B06)
    if (h.pflegegrad === 1 && !h.pflegeAntrag) return mk(id, 'vielleicht', 'vielleicht', [['hzp.pg1']]);
    // Dauerhaft im Pflegeheim (Angabe pflegeHeim, Pflegegrad 2 bis 5): Leistungsbetrag der Pflegekasse (§ 43 Abs. 2 SGB XI) und Zuschlag auf den
    // Eigenanteil an den pflegebedingten Aufwendungen (§ 43c SGB XI: 15 % bis 12 Monate, 30 % über 12, 50 % über 24, 75 % über 36 Monate);
    // stationäre Hilfe zur Pflege, wenn häusliche oder teilstationäre Pflege nicht möglich ist (§ 65 SGB XII); Sozialhilfe setzt ein, sobald der
    // Träger von der Notlage erfährt (§ 18 Abs. 1 SGB XII). Die Einkommensgrenze (§ 85 SGB XII) steht hier nicht: Bei längerem Aufenthalt im
    // Heim kann das Amt auch Einkommen unter der Grenze verlangen (§ 88 Abs. 1 Satz 2 SGB XII). https://www.gesetze-im-internet.de/sgb_11/__43.html,
    // __43c.html, https://www.gesetze-im-internet.de/sgb_12/__65.html, __18.html, __88.html, Abruf 05.12.2026 (Rechnen Fund 7)
    if (h.pflegeHeim) {
      const z = R.pflegeHeimZuschlag;
      return mk(id, 'vielleicht', 'vielleicht', [['hzp.heimKasse', { betrag: eur(R.pflegeHeim[h.pflegegrad]), pg: h.pflegegrad, z1: z[0], z2: z[1], z3: z[2], z4: z[3] }], ['hzp.heim'], barbetrag, ['hzp.wohngeld']]);
    }
    const grenze = hzpGrenze(h);
    // Dauerhaft im Heim: Mietzuschuss möglich (§ 3 Abs. 1 Satz 2 Nr. 3 WoGG; StMB-Seite Wohngeld „auch bei … dauerhafter Aufnahme im Heim“), nicht
    // neben Grundsicherung oder Hilfe zum Lebensunterhalt (§ 7 Abs. 1 Satz 1 Nr. 5, 6 WoGG); Hilfe zur Pflege schließt Wohngeld nicht aus.
    // https://www.gesetze-im-internet.de/wogg/__3.html, __7.html, https://www.stmb.bayern.de/wohnen/wohnraum_nutzen/wohngeld/index.php, Abruf 3.12.2026
    return mk(id, 'vielleicht', 'vielleicht', [[h.netto <= grenze ? 'hzp.unter' : 'hzp.ueber', { grenze: eur(grenze) }], ['hzp.heim'], barbetrag, ['hzp.wohngeld']]);
  }

  // Mutterschaftsgeld: für angestellte (auch Minijob) oder arbeitslose Schwangere in der Schutzfrist
  function mutterschaftsgeld(h) {
    const id = 'mutter';
    if (!h.baby) return mk(id, 'nein', 'vorausFehlt', [['mu.keine']]);
    const pers = h.pers || [];
    // Vollprüfung familie B6, B7 (§ 24i Abs. 1 Satz 1, Abs. 2 letzter Satz SGB V, https://www.gesetze-im-internet.de/sgb_5/__24i.html, Abruf
    // 24.11.2026): Mitglieder mit Anspruch auf Krankengeld bekommen Mutterschaftsgeld, „andere Mitglieder“ in Höhe des Krankengeldes. Also auch
    // mit Krankengeld (bis 24.11.2026: „nein“). Selbstständige nur als gesetzlich Versicherte mit Krankengeld-Anspruch (Wahlerklärung), ohne
    // Arbeitgeberzuschuss: höchstens „möglich“ (bis 24.11.2026: „wahrscheinlich“ mit dem Text zum Arbeitgeber).
    const lohn = pers.filter((x) => x[0] === 'lohn' && x[1] > 0 && !x[4]), selbst = pers.some((x) => x[0] === 'lohn' && x[1] > 0 && x[4]);
    const alg = pers.some((x) => x[0] === 'alg' && x[1] > 0), kg = pers.some((x) => x[0] === 'kg' && x[1] > 0);
    const M = R.mutter, p = { tag: eur(M.tag), bas: eur(M.bas), vor: M.vor, nach: M.nach, nachLang: M.nachLang };
    if (!lohn.length && !alg && !kg) {
      if (selbst) return mk(id, 'vielleicht', 'vielleicht', [['mu.selbst'], ['mu.frist', p]]);
      // Bundesstiftung Mutter und Kind: nur für werdende Mütter über eine Schwangerschaftsberatungsstelle, kein Rechtsanspruch, nicht als Einkommen
      // angerechnet (§§ 2, 4, 5 MuKStiftG, gesetze-im-internet.de/mukstiftg/, Abruf 03.12.2026)
      return mk(id, 'nein', 'vorausFehlt', [['mu.ohne']].concat(h.baby === 'bald' ? [['mehr.stiftung']] : []));
    }
    const tx = [[lohn.length ? 'mu.lohn' : alg ? 'mu.alg' : 'mu.kg', p]];
    if (lohn.some((x) => x[1] <= h.minijob)) tx.push(['mu.minijob', p]);
    tx.push(['mu.frist', p]);
    if (h.baby === 'da') return mk(id, 'vielleicht', 'vielleicht', [['mu.da', p]].concat(tx));
    // Bei zwei Erwachsenen weiß die App nicht, wer schwanger ist und wer das Einkommen hat
    return h.adults === 1 ? mk(id, 'ja', 'ja', tx) : mk(id, 'vielleicht', 'vielleicht', tx.concat([['mu.wer']]));
  }

  // Kinderkrankengeld: Eltern mit Arbeitseinkommen, Kind unter 12 krank (Alter der Kinder unbekannt, daher „möglich“)
  function kinderkrankengeld(h) {
    const id = 'kkg';
    if (h.kids === 0) return mk(id, 'nein', 'keinKind', [['kkg.keine']]);
    const pers = h.pers || [];
    if (!pers.some((x) => x[0] === 'lohn' && x[1] > h.minijob)) return mk(id, 'nein', 'vorausFehlt', [['kkg.ohne']]);
    // Nur zeigen, wenn es gerade passt: ein Kind ist krank und muss zu Hause betreut werden (§ 45 SGB V)
    if (!h.kindKrank) return mk(id, 'nein', 'vorausFehlt', [['kkg.nurKrank']]);
    const T = h.heute >= 2027 ? R.kkg[2027] : R.kkg[2026];
    return mk(id, 'vielleicht', 'vielleicht', [[h.alleinerz ? 'kkg.ae' : 'kkg.ja', { tage: h.alleinerz ? T.ae : T.tage, max: h.alleinerz ? T.maxAe : T.max, satz: R.kkg.satz, hoechst: eur2(sv27(h.heute) ? R.kkg.hoechst2027 : R.kkg.hoechst) }], ['kkg.hinweis']]);
  }

  // Bayerisches Landespflegegeld (BayLPflGG): Pflegegrad 2 bis 5, Hauptwohnsitz Bayern, einkommensunabhängig, Antrag beim Landesamt für Pflege
  function landespflegegeld(h) {
    const id = 'lpg';
    if (h.land && h.land !== 'BY') return mk(id, 'nein', 'land', [['lpg.land']]);
    if (h.pflegegrad < 2 && !h.pflegeAntrag) return mk(id, 'nein', 'vorausFehlt', [['lpg.keine']]);
    // Bundesland nicht angegeben: nur „möglich“ (Hauptwohnsitz in Bayern, Art. 2 BayLPflGG; Vollprüfung F8, 24.11.2026)
    if (!h.land) return mk(id, 'vielleicht', 'vielleicht', [['lpg.ohneLand', { betrag: eur(R.lpg.betrag) }]]);
    // lpg.antrag: Auszahlung bis 31. Januar des Folgejahres (Art. 2 Abs. 4 Satz 2 BayLPflGG, https://www.gesetze-bayern.de/Content/Document/BayLPflGG-2, Abruf 21.11.2026);
    // im Text „in der Regel“, weil der Antrag noch bis 3 Monate nach Ende des Pflegegeldjahres gestellt werden kann (Art. 3 Abs. 1 Satz 1)
    const tx = [['lpg.ja', { betrag: eur(R.lpg.betrag), stand: R.lpg.stand }], ['lpg.antrag']];
    return h.pflegegrad >= 2 ? mk(id, 'ja', 'ja', tx) : mk(id, 'vielleicht', 'vielleicht', [['lpg.pflegeAntrag', { betrag: eur(R.lpg.betrag) }]]);
  }

  // Blindenhilfe (§ 72 SGB XII): ergänzt das Landesblindengeld, wenn Einkommen und Vermögen gering sind
  function blindenhilfe(h) {
    const id = 'blh';
    if (h.blind !== 'blind') return mk(id, 'nein', h.blind ? 'vorausFehlt' : 'keinBeh', [[h.blind ? 'blh.hoch' : 'blh.keine']]);
    // EU-Bürger ohne Arbeit, unter 5 Jahren: § 23 Abs. 3 Satz 1 SGB XII schließt „Leistungen nach Absatz 1“ aus; Blindenhilfe ist Sozialhilfe
    // im Einzelfall nach § 23 Abs. 1 Satz 3. Ausnahmen Härte (Satz 6) und nach 5 Jahren (Satz 7)
    // (https://www.gesetze-im-internet.de/sgb_12/__23.html, Abruf 20.11.2026). Gleiche Logik und Stufe wie Grundsicherung im Alter
    if (euAusschluss(h)) return mk(id, 'nein', 'ausschluss', [['sh.eu']]);
    // § 23 Abs. 2 SGB XII: keine Sozialhilfe für Leistungsberechtigte nach § 1 AsylbLG (Status, nicht tatsächlicher Bezug); nach 36 Monaten
    // § 2 Abs. 1 AsylbLG (https://www.gesetze-im-internet.de/sgb_12/__23.html, Abruf 20.11.2026)
    if (h.asyl) return mk(id, 'vielleicht', 'vielleicht', [['blh.asyl']]);
    if (vermSGB12(h) > R.grundsicherung.schonAllein * h.adults + 500 * h.children) return mk(id, 'nein', 'vermHoch', [['blh.verm']].concat(vermBald(vermSGB12(h), R.grundsicherung.schonAllein * h.adults + 500 * h.children)));
    const grenze = hzpGrenze(h);
    const tx = [h.netto <= grenze ? ['blh.unter', { grenze: eur(grenze) }] : ['blh.ueber', { grenze: eur(grenze), prozent: Math.round(R.blh.einsatzUeber * 100) }],
      [h.land === 'BY' ? 'blh.bayern' : 'blh.landAnders']];
    // Höhe: Blindenhilfe minus Landesblindengeld (voll angerechnet, § 72 Abs. 1 Satz 1), wo das Landesblindengeld belegt ist. Ohne Bundesland
    // kein Landesbetrag (Vollprüfung F8, 24.11.2026; vorher bayerischer Betrag).
    // NRW mit bekanntem Alter (allein lebend, Geburtsjahr) ab 60: 473 € (§ 2 Abs. 1 GHBG) -> Unterschied zur Blindenhilfe; unter 60 entspricht das
    // Landesblindengeld der Blindenhilfe, dann kein Restbetrag (kein Text)
    const nw60 = h.land === 'NW' && h.bhPerson !== 'erwVor25' && h.adults === 1 && h.alterJahre >= R.landBlind.nw.alter;
    const B = R.blhBetrag, landB = h.land === 'BY' ? R.beh.blind.blind : nw60 ? R.landBlind.nw.ab60 : h.land ? R.landBlind.land[h.land] : 0;
    tx.push(['blh.betrag', { betrag: eur2(B.erw), kind: eur2(B.kind), stand: B.stand }]);
    // Mit Pflegegrad 2 bis 5 wird Pflegegeld angerechnet: auf die Blindenhilfe 50 % des Pflegegelds PG 2 bzw. 40 % des Pflegegelds PG 3, höchstens
    // 50 % der Blindenhilfe (§ 72 Abs. 1 Satz 2 SGB XII, https://www.buzer.de/72_SGB_XII.htm), auf das Bayerische Blindengeld 46 % bzw. 33 %
    // (Art. 4 Abs. 1 BayBlindG, https://www.gesetze-bayern.de/Content/Document/BayBlindG-4), beide Abruf 24.11.2026. Beispiel PG 3: (951,92 − 239,60)
    // − (809 − 197,67) = 100,99 €. Andere Länder rechnen anders: dort mit Pflegegrad kein Restbetrag (Vollprüfung F15; vorher 142,92 € ohne Anrechnung).
    if (landB && h.bhPerson !== 'minder' && !(h.pflegegrad >= 2 && h.land !== 'BY')) {
      let blhNetto = B.erw, landNetto = landB;
      if (h.pflegegrad >= 2) {
        const pg2 = h.pflegegrad === 2;
        blhNetto = B.erw - Math.min(pg2 ? pflegeWerte(h.heute).geld[2] * 0.5 : pflegeWerte(h.heute).geld[3] * 0.4, 0.5 * B.erw);
        landNetto = Math.max(20, landB - (pg2 ? pflegeWerte(h.heute).geld[2] * 0.46 : pflegeWerte(h.heute).geld[3] * 0.33));
      }
      const rest = Math.round(Math.max(0, blhNetto - landNetto) * 100) / 100;
      tx.push(['blh.differenz', { land: BL_NAME[h.land], landbetrag: eur2(Math.round(landNetto * 100) / 100), rest: eur2(rest) }]);
    }
    if (h.bhPerson === 'minder') tx.push(['blh.kind']);
    if (h.pflegegrad >= 2) tx.push(['blh.pflege']);
    tx.push(['blh.heim']);
    return mk(id, 'vielleicht', 'vielleicht', tx);
  }

  // Leistungen nach dem Asylbewerberleistungsgesetz
  function asylbewerber(h) {
    const id = 'asylblg';
    if (!h.asyl && !h.human) return mk(id, 'nein', 'vorausFehlt', [['asyl.keine']]);
    if (h.asylBezug) return mk(id, 'na', 'na', [['asyl.na'], ['asyl.analog']]);
    // Humanitäre Aufenthaltserlaubnis: AsylbLG nur mit § 23 Abs. 1, § 25 Abs. 4 Satz 1, § 25 Abs. 5 unter 18 Monaten (§ 1 Abs. 1 Nr. 3 AsylbLG),
    // nicht mit § 23a oder § 25 Abs. 3 (dann § 1 Abs. 2 AsylbLG): höchstens „möglich“. Ausreisepflichtig ohne Duldung (§ 1 Abs. 1 Nr. 5): in
    // manchen Fällen kein Anspruch oder nur eingeschränkte bzw. kurze Leistungen (§ 1 Abs. 4, § 1a Abs. 1 AsylbLG): höchstens „möglich“
    // (gesetze-im-internet.de/asylblg/__1.html, __1a.html, Abruf 03.12.2026; Funde AWO/Paritätischer/DRK 03.12.2026).
    const r = asylbewerber0(h);
    return h.human ? hoechstensMoeglich(r, 'human.sozial') : h.ausreise ? hoechstensMoeglich(r, 'asyl.ausreise') : r;
  }
  function asylbewerber0(h) {
    const id = 'asylblg';
    // § 7 AsylbLG (https://www.gesetze-im-internet.de/asylblg/__7.html, Abruf 03.12.2026; Befunde B-15 / Fable 3): Einkommen und Vermögen sind vorher
    // aufzubrauchen (Abs. 1). Frei: 25 % vom Lohn, höchstens 50 % der Bedarfsstufe (Abs. 3), 200 € Vermögen je Person (Abs. 5).
    // Grob gerechnet mit den Regelbedarfen nach dem SGB II als obere Grenze (Analogleistungen nach § 2 AsylbLG) plus Miete.
    // Einkommen mehr als 100 € über diesem Bedarf: „eher nicht“. Vermögen über dem Freibetrag: „möglich“ (nach dem Verbrauch kann der Anspruch
    // entstehen; eine feste Schwelle nennt das Gesetz nicht – Gegenprüfung PR #194, Befund 7).
    const bedarf = h.regel + h.miete;
    // Lohn-Netto ohne Liste anteilig nach dem Brutto (geprüft 01.12.2026, Raster): Der Freibetrag zählt nur für „eher nicht“ (lueckeHoch). Ist er
    // anteilig zu hoch (Partner mit Arbeitslosengeld), bleibt es bei „möglich“ (sichere Seite); nettosJe könnte neben einer Rente zu niedrig rechnen
    // und ein falsches „eher nicht“ geben. Deshalb hier nicht umgestellt.
    const lohnNetto = h.erwerb || h.erwerb2 ? (h.pers || []).reduce((a, x) => a + (x[0] === 'lohn' ? (h.liste ? x[2] : (h.brutto > 0 ? h.netto * x[1] / h.brutto : 0)) : 0), 0) : 0;
    const frei = Math.min(R.asylblg.lohnFrei * lohnNetto, 0.5 * R.regelbedarf.alleinstehend * h.adults);
    // Elterngeld: Freibetrag nach § 10 Abs. 5 BEEG gilt ausdrücklich auch beim AsylbLG (wie SGB II/XII, derive egFrei; Fable-Nachprüfung Nr. 5,
    // buzer.de/10_BEEG.htm, Abruf 26.11.2026). Für „eher nicht“ mit dem höheren möglichen Freibetrag (egFreiOffen). Bis 26.11.2026: voll angerechnet.
    const luecke = bedarf - Math.max(0, h.netto - frei - (h.egFreiSGB || 0));
    const lueckeHoch = bedarf - Math.max(0, h.netto - frei - (h.egFreiSGB || 0) - (h.egFreiOffen || 0));
    const vermUeber = h.vermoegen - R.asylblg.vermFrei * h.persons;
    const tx = [['asyl.einkommen'], ['asyl.ja'], ['asyl.analog']];
    if (lueckeHoch < -R.grundsicherung.knappPuffer) return mk(id, 'nein', 'einkoHoch', tx);
    // Die Grundleistungen (§ 3a AsylbLG) liegen unter den Regelbedarfen: „wahrscheinlich“ nur ohne eigenes Einkommen und Vermögen
    if (vermUeber > 0 || h.netto > 0 || luecke < R.grundsicherung.sicherAb) return mk(id, 'vielleicht', 'vielleicht', tx);
    return mk(id, 'ja', 'ja', [['asyl.ja'], ['asyl.analog']]);
  }

  // Altersrente für schwerbehinderte Menschen (§§ 37, 236a SGB VI)
  function schwerbRente(h) {
    const id = 'srente';
    // Paar: Das Geburtsjahr gilt der ältesten Person; die jüngere kann noch unter der Regelaltersgrenze sein (Geburtsjahr unbekannt)
    if (h.alter && h.adults !== 2) return mk(id, 'nein', 'vorausFehlt', [['srente.alter']]);
    if (!(gdbNum(h) >= 50) && !h.gdbAntrag) return keinBeh(id);
    // Die Behinderung gehört einem Kind unter 18: Diese Rente betrifft nur Erwachsene mit eigener Schwerbehinderung (§ 37 SGB VI;
    // Verkaufsreife-Prüfung 02.12.2026, Inhalt Fall 6: Kind mit GdB 80 -> Karte „möglich“ passte nicht)
    if (h.bhPerson === 'minder') return mk(id, 'nein', 'keinBeh', [['srente.kind']]);
    if (h.alter) return mk(id, 'vielleicht', 'vielleicht', [['srente.allg', { abschlag: R.srente.abschlag }], ['srente.alter']]);
    const j = h.gebJahr;
    // Paar: Das Geburtsjahr gilt der ältesten Person, die Person mit Behinderung kann jünger sein (spätere Altersgrenze) – allgemeiner Hinweis
    if (!(j >= 1900 && j <= 2010) || h.adults === 2) return mk(id, 'vielleicht', 'vielleicht', [['srente.allg', { abschlag: R.srente.abschlag }]]);
    const frei = j <= 1951 ? R.srente.bis1951 : j >= 1964 ? R.srente.frei : R.srente.frei - 2 + R.rag[j] / 12;
    const jm = (x) => { const y = Math.floor(x + 1e-9); return [y, Math.round((x - y) * 12)]; };
    const [fj, fm] = jm(frei), [gj, gm] = jm(frei - R.srente.frueher);
    return mk(id, 'vielleicht', 'vielleicht', [['srente.alter2', { fj, fm, gj, gm, abschlag: R.srente.abschlag }]]);
  }

  // Eingliederungshilfe (SGB IX Teil 2, bei seelischer Behinderung von Kindern § 35a SGB VIII)
  function eingliederungshilfe(h) {
    const id = 'eingl';
    if (!hatBeh(h)) return keinBeh(id);
    // nur Pflegebedürftigkeit im Rentenalter, ohne Hinweis auf Behinderung: hier nicht vorschlagen (dafür gibt es die Pflegekarten)
    if (h.alter && !h.bhPerson && !gdbEff(h) && !h.blind && !h.wfbm && !h.erwerbsgemindert) return keinBeh(id);
    if (h.bezug.eingl) return mk(id, 'na', 'na', [['eingl.na']]);
    // § 100 Abs. 2 SGB IX: Leistungsberechtigte nach § 1 AsylbLG erhalten keine Eingliederungshilfe
    // (https://www.gesetze-im-internet.de/sgb_9_2018/__100.html, Abruf 20.11.2026). Nach 36 Monaten Teil 2 SGB IX entsprechend (§ 2 Abs. 1
    // AsylbLG), davor im Einzelfall (§ 6 Abs. 1 AsylbLG); Kinder mit seelischer Behinderung: Jugendamt, mit Duldung oder rechtmäßigem
    // Aufenthalt (§ 6 Abs. 2 SGB VIII, https://www.gesetze-im-internet.de/sgb_8/__6.html, Abruf 20.11.2026)
    if (h.asyl) return mk(id, 'vielleicht', 'vielleicht', [['eingl.asyl']]);
    // Humanitäre Aufenthaltserlaubnis (h.human, §§ 23, 23a, 25 Abs. 3 bis 5 AufenthG): Mit § 23 Abs. 1, § 25 Abs. 4 Satz 1 und § 25 Abs. 5
    // (unter 18 Monaten) gilt das AsylbLG (§ 1 Abs. 1 Nr. 3 AsylbLG) und damit § 100 Abs. 2 SGB IX (keine Eingliederungshilfe; nach 36 Monaten
    // § 2 Abs. 1 AsylbLG: Teil 2 SGB IX entsprechend, davor § 6 Abs. 1 AsylbLG im Einzelfall). Sonst § 100 Abs. 1 SGB IX: Ermessen, Anspruch
    // mit befristetem Aufenthaltstitel und voraussichtlich dauerhaftem Aufenthalt. Kinder mit seelischer Behinderung: § 35a, § 6 Abs. 2 SGB VIII
    // (rechtmäßiger Aufenthalt). Die App kennt den Paragrafen des Titels nicht: höchstens „möglich“, Hinweis vorn.
    // Quellen: gesetze-im-internet.de/sgb_9_2018/__100.html, asylblg/__1.html, asylblg/__2.html, asylblg/__6.html, sgb_8/__6.html (Abruf 06.12.2026)
    if (h.human) return mk(id, 'vielleicht', 'vielleicht', [['human.eingl'], [h.bhPerson === 'minder' ? 'eingl.kind' : 'eingl.erw']]);
    if (h.bhPerson === 'minder') return mk(id, 'vielleicht', 'vielleicht', [['eingl.kind']]);
    return mk(id, 'vielleicht', 'vielleicht', [['eingl.erw']]);
  }

  // Behinderten-Pauschbetrag (§ 33b EStG)
  function pauschbetrag(h) {
    const id = 'pausch';
    const g = gdbEff(h);
    // 7.400 € für blinde und hilflose Menschen (§ 33b Abs. 3 Satz 3 EStG); dem Merkzeichen H steht Pflegegrad 4 oder 5 gleich (§ 65 Abs. 2 Satz 2
    // EStDV, https://www.gesetze-im-internet.de/estdv_1955/__65.html), ohne festgestellten GdB (Finanzverwaltung NRW „Steuererleichterungen für
    // Menschen mit einer Behinderung“), Abruf 24.11.2026. Blind ohne GdB-Angabe: Nachweis Merkzeichen Bl fehlt evtl. noch -> „möglich“.
    // Bis 24.11.2026 zählte nur das Merkzeichen H (Vollprüfung B01/B02).
    const hilflos = g === 'H' || h.blind === 'blind' || h.pflegegrad >= 4;
    // Seit 1.1.2026 zählt eine neue oder geänderte GdB-Feststellung nur nach elektronischer Übermittlung auf Antrag (mit Steuer-ID) ans Finanzamt;
    // ältere gültige Ausweise/Bescheide gelten weiter (§ 65 Abs. 3a, § 84 Abs. 3h EStDV, gesetze-im-internet.de, Abruf 03.12.2026)
    if (!g && !hilflos && h.gdbAntrag) return mk(id, 'vielleicht', 'vielleicht', [['pausch.laeuft'], ['pausch.elektronisch']]);
    if (!g && !hilflos) return keinBeh(id);
    const tx = [hilflos ? ['pausch.hilflos', { betrag: eur(R.beh.pausch.H) }] : ['pausch.ja', { betrag: eur(R.beh.pausch[g]) }]];
    if (g) tx.push(['pausch.elektronisch']);
    // Fahrtkostenpauschale (§ 33 Abs. 2a EStG): 900 € ab GdB 80 oder GdB 70 mit Merkzeichen G; 4.500 € bei aG, Bl, TBl oder H, Pflegegrad 4 und 5
    // wie H (§ 33 Abs. 4 EStG mit § 65 Abs. 2 Satz 2 EStDV; Finanzverwaltung NRW, Abruf 24.11.2026)
    if (hilflos || h.mzAG) tx.push(['pausch.fahrt', { betrag: eur(4500) }]);
    else if (gdbNum(h) >= 80 || (gdbNum(h) >= 70 && h.mzG)) tx.push(['pausch.fahrt', { betrag: eur(900) }]);
    if (h.alter || h.netto * 12 < gfbFuer(h.heute)) tx.push(['pausch.steuer']);
    if (g === 'H' && h.pflegegrad < 2) tx.push(['pflege.pauschbetrag', { betrag: eur(R.pflegePausch.H) }]);
    if (h.bhPerson === 'minder' || h.bhPerson === 'erwVor25') tx.push(['pausch.kind']);
    return !g && h.blind === 'blind' && !(h.pflegegrad >= 4) ? mk(id, 'vielleicht', 'vielleicht', tx) : mk(id, 'ja', 'ja', tx);
  }

  // Schwerbehindertenausweis und Nachteilsausgleiche (§ 2 SGB IX, § 208 SGB IX). § 2 Abs. 2 SGB IX verlangt Wohnsitz, gewöhnlichen
  // Aufenthalt oder Arbeitsplatz „rechtmäßig“ im Inland (https://www.gesetze-im-internet.de/sgb_9_2018/__2.html, Abruf 20.11.2026);
  // mit Duldung besteht der Anspruch auf Feststellung, wenn der Aufenthalt voraussichtlich länger als 6 Monate dauert (BSG 29.04.2010,
  // B 9 SB 2/09 R, Leitsatz, rechtsprechung-im-internet.de, Abruf 20.11.2026). Die Prognose kennt die App nicht -> höchstens „möglich“ mit Hinweis
  function ausweis(h) {
    return asylHoechstens(h, ausweis0(h), 'ausweis.asyl');
  }
  function ausweis0(h) {
    const id = 'ausweis';
    const g = gdbNum(h);
    if (!gdbEff(h) && h.gdbAntrag) return mk(id, 'na', 'na', [['ausweis.laeuft']]);
    if (gdbEff(h) && g >= 50) {
      // Wertmarke ohne Eigenbeteiligung nur für blinde und hilflose Menschen (und bei Grundsicherung u. a.), § 228 Abs. 4 SGB IX
      // (https://www.gesetze-im-internet.de/sgb_9_2018/__228.html, Abruf 05.12.2026); aG: Kfz-Steuer frei (§ 3a Abs. 1 KraftStG), Wertmarke gegen Eigenbeteiligung.
      // Bis 24.11.2026 hieß es auch bei aG „kostenlos“ (Vollprüfung B03).
      const frei = gdbEff(h) === 'H' || h.blind === 'blind'; // H, Bl, TBl
      // Kind unter 18: Zusatzurlaub und Kündigungsschutz gelten nur für Beschäftigte (§§ 168, 208 SGB IX) -> eigener Text (Vollprüfung B14)
      const kind = h.bhPerson === 'minder';
      return mk(id, 'ja', 'ja', [kind ? ['ausweis.schwerKind'] : h.alter ? ['ausweis.schwerRente'] : ['ausweis.schwer', { tage: R.beh.zusatzurlaub }]]
        .concat(h.alter || kind ? [] : [['ausweis.kuendigung']], frei ? [['ausweis.frei']] : h.mzAG ? [['ausweis.ag']] : h.mzG || h.mzGl ? [['ausweis.g']] : [], h.mzGl ? [['ausweis.gl']] : [], h.mzAG || h.blind === 'blind' ? [['ausweis.park']] : []));
    }
    // Gleichstellung (§ 2 Abs. 3 SGB IX) hilft nur für einen Arbeitsplatz: allein lebend über der Regelaltersgrenze kein Nutzen (Vollprüfung B15)
    if (gdbEff(h) && g >= 30 && h.alter && h.adults === 1) return mk(id, 'nein', 'vorausFehlt', [['ausweis.niedrigRente']]);
    if (gdbEff(h) && g >= 30) return mk(id, 'vielleicht', 'vielleicht', [['ausweis.gleich']]);
    if (gdbEff(h)) return mk(id, 'nein', 'vorausFehlt', [['ausweis.niedrig']]);
    if (hatBeh(h)) return mk(id, 'vielleicht', 'vielleicht', [['ausweis.antrag']]);
    return keinBeh(id);
  }

  // Landesblindengeld Bayern (Art. 1 BayBlindG; ZBFS, Stand 1.7.2026). Art. 1 und 3 BayBlindG schließen Asylsuchende nicht aus
  // (https://www.gesetze-bayern.de/Content/Document/BayBlindG-1, .../BayBlindG-3, Abruf 20.11.2026), aber § 9 Abs. 1 AsylbLG schließt
  // Leistungen nach „vergleichbaren Landesgesetzen“ aus (https://www.gesetze-im-internet.de/asylblg/__9.html, Abruf 20.11.2026). Ob das
  // Landesblindengeld darunter fällt, steht nicht im Gesetz -> bei asyl höchstens „möglich“ mit Hinweis
  function blindengeld(h) {
    // Humanitäre Aufenthaltserlaubnis: mit § 23 Abs. 1 (Krieg), § 25 Abs. 4 Satz 1, § 25 Abs. 5 unter 18 Monaten gilt das AsylbLG (§ 1 Abs. 1 Nr. 3),
    // also auch § 9 Abs. 1 AsylbLG: ebenso höchstens „möglich“ (gesetze-im-internet.de/asylblg/__1.html, Abruf 03.12.2026; Prüfung 03.12.2026)
    return h.human ? hoechstensMoeglich(blindengeld0(h), 'blindengeld.asyl') : asylHoechstens(h, blindengeld0(h), 'blindengeld.asyl');
  }
  function blindengeld0(h) {
    const id = 'blindengeld';
    if (!h.blind) return keinBeh(id);
    // Andere Länder: Jedes Land hat ein eigenes Landesblindengeld (eigene Gesetze und Beträge). Blinde Menschen bekommen es überall,
    // meist unabhängig vom Einkommen; hochgradig Sehbehinderte nur in einigen Ländern. Die Beträge der Länder sind in den Quellen
    // widersprüchlich, daher nur eine Spanne und keine feste Zahl (Prüfliste).
    if (h.land && h.land !== 'BY') {
      if (h.blind !== 'blind') return mk(id, 'vielleicht', 'vielleicht', [['blindengeld.hochLand']]);
      const LB = R.landBlind, st = LB.stand, land = BL_NAME[h.land];
      // Blindes Kind unter 18: Kinderbetrag des Landes (Fable-Nachprüfung Nr. 7). NRW für eine allein lebende erwachsene Person mit Geburtsjahr:
      // unter 60 Höhe der Blindenhilfe, ab 60 473 € (§ 2 Abs. 1 GHBG); sonst (Alter der blinden Person unbekannt) die Spanne.
      const nwAlter = h.land === 'NW' && h.bhPerson !== 'minder' && h.bhPerson !== 'erwVor25' && h.adults === 1 && h.alterJahre > 0 ? h.alterJahre : 0;
      const fest = h.bhPerson === 'minder' ? LB.kind[h.land] : nwAlter ? (nwAlter >= LB.nw.alter ? LB.nw.ab60 : R.blhBetrag.erw) : LB.land[h.land];
      const t1 = h.bhPerson === 'minder' && h.land === 'SN' ? ['blindengeld.landKindAlter', { land, alter: String(LB.kindSN.alter), betrag: eur2(LB.kindSN.unter), betrag2: eur2(LB.kindSN.ab), stand: st }]
        : fest ? [h.bhPerson === 'minder' ? 'blindengeld.landKind' : 'blindengeld.landBetrag', { land, betrag: eur2(fest), stand: st }]
          : ['blindengeld.landJa', { von: eur(LB.von), bis: eur(LB.bis) }];
      return mk(id, 'ja', 'ja', [t1].concat(h.pflegegrad >= 2 ? [['blindengeld.pflegeLand']] : []));
    }
    const b = R.beh.blind;
    // Bundesland nicht angegeben: Blindengeld gibt es in jedem Land, aber in eigener Höhe -> Spanne und den bayerischen Betrag nur als Beispiel;
    // Sehbehindertengeld nur in einigen Ländern -> „möglich“ (Vollprüfung F8, 24.11.2026; vorher bayerischer Betrag als feste Zusage)
    if (!h.land) {
      const bsp = ['blindengeld.ohneLand', { betrag: eur2(h.blind === 'blind' ? b.blind : b.hoch), stand: b.stand }];
      if (h.blind !== 'blind') return mk(id, 'vielleicht', 'vielleicht', [['blindengeld.hochLand'], bsp]);
      return mk(id, 'ja', 'ja', [['blindengeld.landJa', { von: eur(R.landBlind.von), bis: eur(R.landBlind.bis) }], bsp].concat(h.pflegegrad >= 2 ? [['blindengeld.pflegeLand']] : []));
    }
    const tx = [[h.blind === 'blind' ? 'blindengeld.blind' : 'blindengeld.hoch', { betrag: eur2(h.blind === 'blind' ? b.blind : b.hoch), stand: b.stand }]];
    // Art. 4 Abs. 1 Satz 2 BayBlindG (https://www.gesetze-bayern.de/Content/Document/BayBlindG-4, Abruf 21.11.2026): PG 2: 46 % des Pflegegeldes
    // nach § 37 Abs. 1 Satz 3 Nr. 1 SGB XI (Pflegegrad 2); PG 3 bis 5 einheitlich 33 % des Betrags nach Nr. 2 (Pflegegeld Pflegegrad 3 = 197,67 €);
    // Mindestzahlbetrag 20 € (Abs. 4). ZBFS-Infoblatt Blindengeld 7/2026: 611,33 € bei Pflegegrad 3 bis 5
    if (h.pflegegrad >= 2) {
      const grund = h.blind === 'blind' ? b.blind : b.hoch;
      const anrech = h.pflegegrad === 2 ? 0.46 * pflegeWerte(h.heute).geld[2] : 0.33 * pflegeWerte(h.heute).geld[3];
      const rest = Math.max(20, Math.round((grund - anrech) * 100) / 100);
      tx.push(['blindengeld.pflege', { pg: String(h.pflegegrad), kuerz: eur2(Math.round(anrech * 100) / 100), rest: eur2(rest) }]);
    }
    tx.push(['blindengeld.land']);
    return mk(id, 'ja', 'ja', tx);
  }

  // Übersicht der Pflegeleistungen (Pflege-Startkachel, „Welche Unterstützung gibt es?“): je Leistung ab welchem Pflegegrad sie gilt
  // (0 = auch ohne Pflegegrad), Betrag je Pflegegrad (null = kein fester Betrag), Einheit (monat, jahr, mass = je Maßnahme), „bis“ = Höchstbetrag,
  // Art (konto = Geld aufs Konto, budget = die Pflegekasse bezahlt Rechnungen, zuschuss, frei = kostenlos, schutz = Absicherung) und Rechtsgrundlage.
  // Pflegegrad 1: nur, was dort gilt (§ 28a SGB XI).
  function pflegeLeistungen(heute) {
    const W = pflegeWerte(heute), N = R.pnog2027;
    const je = (b, ab) => { const o = {}; for (let g = 1; g <= 5; g++) o[g] = g >= ab ? (typeof b === 'object' ? b[g] : b) : null; return o; };
    const U = R.pflegeUnterst;
    return [
      { id: 'geld', ab: 2, art: 'konto', betrag: je(W.geld, 2), einheit: 'monat', bis: false, recht: '§ 37 SGB XI' },
      { id: 'dienst', ab: 2, art: 'budget', betrag: je(R.pflegeSach, 2), einheit: 'monat', bis: true, recht: '§ 36 SGB XI' },
      { id: 'entl', ab: W.entlAb, art: 'budget', betrag: je(W.entl, W.entlAb), einheit: W.entlEinheit, // ab 2027 Pflegegrad 1 nur Bestand (Text pfl.pu.entl.pg1.27), ab 01.07.2028 gar nicht mehr (§ 144 Abs. 8)
        bis: true, recht: '§ 45b SGB XI' },
      { id: 'verh', ab: 2, art: 'budget', betrag: je(R.entlastungsbudget, 2), einheit: 'jahr', bis: true, recht: W.neu ? '§§ 39, 39b, 42 SGB XI' : '§§ 39, 42, 42a SGB XI', verh: W.neu ? je(N.verh, 2) : null },
      { id: 'tages', ab: 2, art: 'budget', betrag: je(R.pflegeTages, 2), einheit: 'monat', bis: true, recht: '§ 41 SGB XI' },
      { id: 'kombi', ab: 2, art: 'konto', betrag: null, recht: '§ 38 SGB XI' },
      { id: 'hilfs', ab: 1, art: 'budget', betrag: je(R.beh.verbrauch, 1), einheit: 'monat', bis: true, recht: '§ 40 Abs. 2 SGB XI' },
      { id: 'notruf', ab: 1, art: 'zuschuss', betrag: null, recht: '§ 40 Abs. 1 SGB XI' },
      { id: 'umbau', ab: 1, art: 'zuschuss', betrag: je(R.beh.wohnumfeld, 1), einheit: 'mass', bis: true, recht: '§ 40 Abs. 4 SGB XI' },
      { id: 'wg', ab: 1, art: 'zuschuss', betrag: je(U.wohngruppe, 1), einheit: 'monat', bis: false, recht: '§ 45f SGB XI' },
      // Pflege im Heim (§ 43 SGB XI) mit Leistungszuschlag auf den Eigenanteil (§ 43c SGB XI); nur Information, keine eigene Karte (Vollprüfung B08)
      { id: 'heim', ab: W.neu ? 2 : 1, art: 'budget', betrag: je(R.pflegeHeim, W.neu ? 2 : 1), einheit: 'monat', bis: true, recht: '§§ 43, 43a, 43c SGB XI' },
      { id: 'kurs', ab: 0, art: 'frei', betrag: null, recht: '§ 45 SGB XI' },
      { id: 'beratung', ab: 0, art: 'frei', betrag: null, recht: '§§ 7a, 7c, 37 Abs. 3 SGB XI' },
      { id: 'rente', ab: 2, art: 'schutz', betrag: null, recht: '§ 44 SGB XI' },
      { id: 'zeit', ab: 1, art: 'schutz', betrag: null, recht: 'PflegeZG, FPfZG, § 44a SGB XI' }
    ];
  }
  // Was bei einem Pflegegrad gilt (0 = noch keiner): Liste aus pflegeLeistungen, Betrag für diesen Pflegegrad als Zahl
  function pflegeFuer(pg, heute) {
    pg = [1, 2, 3, 4, 5].indexOf(Number(pg)) >= 0 ? Number(pg) : 0;
    return pflegeLeistungen(heute).filter((l) => pg >= l.ab && (pg > 0 || l.ab === 0))
      .map((l) => ({ ...l, wert: l.betrag && pg ? l.betrag[pg] : null }));
  }
  // Kombinationsleistung (§ 38 SGB XI): anteiliges Pflegegeld, wenn der Pflegedienst nur einen Teil des Sachleistungsbudgets nutzt
  function pflegeKombi(pg, sachGenutzt, heute) {
    const geld = pflegeWerte(heute).geld;
    if (!geld[pg]) return 0;
    const anteil = Math.min(1, Math.max(0, sachGenutzt / R.pflegeSach[pg]));
    return Math.round(geld[pg] * (1 - anteil) * 100) / 100;
  }

  // Verhinderungspflege, Pflegehilfsmittel, Wohnumfeld (SGB XI)
  function pflegeplus(h) {
    const id = 'pflegeplus';
    if (h.pflegeAntrag) return mk(id, 'vielleicht', 'vielleicht', [['pflegeplus.antrag']]);
    if (h.pflegegrad === 0) return mk(id, 'nein', 'vorausFehlt', [['pflegeplus.keiner']]);
    // Dauerhaft im Pflegeheim: Verhinderungspflege setzt Pflege „in häuslicher Umgebung“ voraus (§ 39 Abs. 1 SGB XI), der Zuschuss zum Wohnumfeld
    // soll die häusliche Pflege ermöglichen (§ 40 Abs. 4 SGB XI); https://www.gesetze-im-internet.de/sgb_11/__39.html, __40.html, Abruf
    // 05.12.2026. Pflegehilfsmittel zum Verbrauch (§ 40 Abs. 2) nennt der Wortlaut nicht ausdrücklich nur für zu Hause: Text deshalb vorsichtig
    // („für die Pflege zu Hause gedacht“, Nachfrage beim Heim oder bei der Pflegekasse). Rechnen Fund 7
    if (h.pflegeHeim) return mk(id, 'nein', 'vorausFehlt', [['pflegeplus.heim']]);
    const neu = pf27(h.heute);
    const tx = [[neu ? 'pflegeplus.mittel27' : 'pflegeplus.mittel', { verbrauch: eur(R.beh.verbrauch), wohn: eur(R.beh.wohnumfeld) }], ['pflegeplus.frist', { quote: R.pflegeHmZuzahl.quote, max: eur(R.pflegeHmZuzahl.max) }]];
    if (h.pflegegrad >= 2) tx.push(neu ? ['pflegeplus.budget27', { betrag: eur(R.entlastungsbudget), verh: eur(R.pnog2027.verh[h.pflegegrad]), pg: h.pflegegrad }] : ['pflegeplus.budget', { betrag: eur(R.entlastungsbudget) }]);
    // Besondere Wohnform (§ 43a SGB XI): Leistungen für die Pflege zu Hause nur anteilig bzw. für Tage zu Hause -> „möglich“ (Vollprüfung B07)
    if (h.wohnform === 'heim' && h.pflegegrad >= 2) return mk(id, 'vielleicht', 'vielleicht', [['pflege.wohnform', { quote: R.pflege43a.quote, max: eur(R.pflege43a.max) }]].concat(tx));
    return mk(id, 'ja', 'ja', tx);
  }

  // Budget für Arbeit (§ 61 SGB IX)
  function budgetArbeit(h) {
    const id = 'arbeit';
    // Werkstatt-Leistungen in der Regel längstens bis zur Regelaltersgrenze (§ 58 Abs. 1 Satz 3 SGB IX, Abruf 24.11.2026). Paar: Das
    // Geburtsjahr gilt der ältesten Person; die jüngere kann in der Werkstatt arbeiten -> nicht wegen des Alters verneinen.
    if (!h.wfbm || (h.alter && h.adults !== 2)) return mk(id, 'nein', 'vorausFehlt', [['arbeit.keine']]);
    return mk(id, 'vielleicht', 'vielleicht', [['arbeit.ja', { prozent: R.beh.budgetProzent }]]);
  }

  // Befreiung vom Rundfunkbeitrag
  function rundfunk(h, gg, gsa, weitere) {
    const res = rundfunk0(h, gg, gsa, weitere || {});
    // Merkzeichen RF: Die Ermäßigung gibt es schon heute, unabhängig von einer Leistung (§ 4 Abs. 2 RBeitrStV) → immer nennen
    if (h.mzRF && res.level === 'vielleicht' && !res.tx.some((x) => x[0] === 'rundfunk.rf')) res.tx.push(['rundfunk.rf']);
    res.tx.push(['rundfunk.mehr']);
    return res;
  }
  // Rundfunkbeitrag an die Leistung koppeln (Auftrag David 25.12.2026): Steht eine befreiende Leistung im Ergebnis, gibt es keine eigene Karte, sondern eine Zeile
  // in deren Karte (r.rundfunk = Textschlüssel); die Karte Rundfunk trägt dann an: [ids], src/app.js blendet sie aus. Eigene Karte bleibt: Leistung läuft schon („ja“),
  // Merkzeichen RF, oder keine befreiende Leistung im Ergebnis. Befreiend nur § 4 Abs. 1 RBeitrStV (Nr. 1, 2, 3, 4, 5 a/b, 7, 10): nie Wohngeld, Kinderzuschlag, ALG I.
  // BAföG und BAB nur für die Person selbst und nicht bei den Eltern (Nr. 5); Leistung eines Kindes befreit die Eltern nicht (Abs. 3).
  // rfk.knapp: Ablehnung, weil das Einkommen um weniger als den Beitrag über der Grenze liegt = Härtefall (Abs. 6 Satz 2); nicht bei Ausbildung (dort scheitert es am Ausschluss, nicht am Einkommen). Stand: docs/gesetze-stand.json „RBeitrStV § 4“, Abruf 03.12.2026
  const RF_BEFREIT = ['ggeld', 'gsa', 'hlu', 'asylblg', 'hzp', 'blh', 'bafoeg', 'bab'], RF_KNAPP = ['ggeld', 'gsa', 'hlu'];
  function rundfunkKoppeln(h, results) {
    const rf = results.find((r) => r.id === 'rundfunk');
    if (!rf || rf.level !== 'vielleicht' || h.mzRF || h.bezug.grundsicherungsgeld || sozialamtEigen(h) || h.asylBezug) return;
    const eigen = (id, r) => (id === 'bafoeg' || id === 'bab' ? h.ausbildung === 'ich' && h.wohnform !== 'eltern'
      : id === 'hzp' || id === 'blh' ? h.bhPerson !== 'minder' : id === 'gsa' ? !kindNurEM(h) && !r.tx.some((t) => t[0] === 'gsa.eltern') : true);
    const ziel = results.filter((r) => RF_BEFREIT.indexOf(r.id) >= 0 && (r.level === 'ja' || r.level === 'vielleicht') && eigen(r.id, r));
    if (!ziel.length) return;
    rf.an = ziel.map((r) => r.id);
    ziel.forEach((r) => { r.rundfunk = r.level === 'vielleicht' && RF_KNAPP.indexOf(r.id) >= 0 && !r.tx.some((t) => /^ggeld\.ausbildung/.test(t[0])) ? 'rfk.knapp' : 'rfk.mit'; });
  }
  // Antragszeit (Text s.rundfunk.tip): Die Befreiung beginnt mit dem Ersten des Monats, in dem der Nachweis gilt, rückwirkend höchstens drei Jahre vor dem
  // Ersten des Antragsmonats (§ 4 Abs. 4 Satz 1 und 2 RBeitrStV, gesetze-bayern.de Dokument RBeitrStV-4, abgerufen 21.11.2026) – keine Zwei-Monats-Frist.
  // Überschrift „möglich“ beim Rundfunkbeitrag (Vertriebsreife-Prüfung Pflege 13.12.2026, Fund 3): eigene Zeile h.rfMoeglich statt h.butMoeglich
  // („wenn eine andere Leistung bewilligt wird“ ließ hoffen, dass Wohngeld befreit). Befreien nur die Leistungen nach § 4 Abs. 1 Nr. 1–10
  // RBeitrStV (u. a. Grundsicherung, Hilfe zum Lebensunterhalt, Asylbewerberleistungen, BAföG/BAB nicht bei den Eltern, Hilfe zur Pflege,
  // Blindenhilfe); Wohngeld steht nicht darin (gesetze-bayern.de Dokument RBeitrStV-4, Abruf 13.12.2026, gespeicherte Fassung 22.10.2026).
  function rundfunk0(h, gg, gsa, w) {
    const id = 'rundfunk';
    if (h.bezug.grundsicherungsgeld || sozialamtEigen(h)) return mk(id, 'ja', 'ja', [['rundfunk.bezug']]);
    if (sozialamtKind(h)) { const r = rundfunk0({ ...h, bezug: { ...h.bezug, sozialamt: false } }, gg, gsa, w); return mk(id, r.level, r.hl, [['rundfunk.kindGsa']].concat(r.tx)); }
    // § 4 Abs. 1 Nr. 4 RBeitrStV: Empfänger von Leistungen nach dem Asylbewerberleistungsgesetz (https://bravors.brandenburg.de/vertraege/rbstv/5,
    // Abruf 20.11.2026; gleicher Staatsvertrag in allen Ländern). Mit Bezug (h.asylBezug) „bekommst du“, sonst „möglich“
    if (h.asylBezug) return mk(id, 'ja', 'ja', [['rundfunk.asyl']]);
    if (h.asyl) return mk(id, 'vielleicht', 'rfMoeglich', [['rundfunk.asyl']]);
    if (gg.level === 'ja' || gsa.level === 'ja') return mk(id, 'vielleicht', 'rfMoeglich', [['rundfunk.folgt']]);
    // § 4 Abs. 1 Nr. 1 RBeitrStV: Hilfe zum Lebensunterhalt (3. Kapitel SGB XII) befreit (gesetze-bayern.de Dokument RBeitrStV-4, Abruf 25.11.2026)
    if (w.hlu && (w.hlu.level === 'ja' || w.hlu.level === 'vielleicht')) return mk(id, 'vielleicht', 'rfMoeglich', [['rundfunk.hlu']]);
    // In Ausbildung allein: Grundsicherungsgeld nur „möglich“ (Schüler-BAföG, § 7 Abs. 6 Nr. 2 SGB II); die Befreiung folgt dann aus dem
    // BAföG (§ 4 Abs. 1 Nr. 5 Buchst. a RBeitrStV), nicht aus dem Härtefall
    if (gg.level === 'vielleicht' && gg.tx[0] && gg.tx[0][0] === 'ggeld.ausbildung' && w.baf && (w.baf.level === 'ja' || w.baf.level === 'vielleicht')) return mk(id, 'vielleicht', 'rfMoeglich', [['rundfunk.weitere']].concat(h.mzRF ? [['rundfunk.rf']] : []));
    if (gg.level === 'vielleicht' || gsa.level === 'vielleicht') return mk(id, 'vielleicht', 'rfMoeglich', [['rundfunk.haerte']]);
    // § 4 Abs. 1 RBeitrStV, weitere Befreiungsgründe: Hilfe zur Pflege (SGB XII), Blindenhilfe (§ 72 SGB XII), BAföG nicht bei den Eltern
    const okW = (r) => r && (r.level === 'ja' || r.level === 'vielleicht');
    // Berufsausbildungsbeihilfe, nicht bei den Eltern (§ 4 Abs. 1 Nr. 5 Buchst. b RBeitrStV, gesetze-bayern.de Dokument RBeitrStV-4,
    // Abruf 24.11.2026; Befund B-12): die BAB-Karte ist nur „möglich“, wenn die Person nicht bei den Eltern wohnt
    if (okW(w.hzp) || okW(w.blh) || ((okW(w.baf) || okW(w.bab)) && h.ausbildung === 'ich' && h.wohnform !== 'eltern')) return mk(id, 'vielleicht', 'rfMoeglich', [['rundfunk.weitere']].concat(h.mzRF ? [['rundfunk.rf']] : []));
    if (h.mzRF) return mk(id, 'vielleicht', 'vielleicht', [['rundfunk.rf']]);
    return mk(id, 'nein', 'vorausFehlt', [['rundfunk.nein']]);
  }

  // Befreiung von Zuzahlungen der Krankenkasse (§ 62 SGB V)
  function zuzahlung(h) {
    const id = 'zuzahl';
    // Die Belastungsgrenze von 2 % gilt für alle gesetzlich Versicherten (§ 62 Abs. 1 SGB V, https://www.buzer.de/62_SGB_V.htm, Abruf 24.11.2026);
    // bis 24.11.2026 „nein“ ohne Behinderung oder Pflegegrad (Vollprüfung F7)
    // Ohne Behinderung, Pflegegrad, Rente oder Grundsicherung erreicht man die Grenze selten: „eher nicht“ mit Hinweis, dass sie trotzdem gilt
    // Zahnersatz-Härtefall (§ 55 Abs. 2 SGB V: doppelter Festzuschuss = Regelversorgung ganz bei geringem Einkommen, SGB II/XII, BAföG, Heim über
    // Sozialhilfe); Heil- und Kostenplan prüft die Kasse vor Beginn der Behandlung (§ 87 Abs. 1a SGB V). gesetze-im-internet.de, Abruf 03.12.2026
    const zahn = ['zuzahl.zahn'];
    if (!hatBeh(h) && !h.alter && !h.bezug.grundsicherungsgeld && !h.bezug.sozialamt) return mk(id, 'nein', 'keinBeh', [['zuzahl.keine'], zahn]);
    const tx = [['zuzahl.grenze']];
    // Mit Grundsicherungsgeld bzw. Hilfe zum Lebensunterhalt/Grundsicherung im Alter zählt als Bruttoeinnahme für die ganze Bedarfsgemeinschaft nur
    // der Regelbedarf (Stufe 1) (§ 62 Abs. 2 Satz 5 und 6 SGB V, gesetze-im-internet.de, Abruf 03.12.2026) -> Grenze im Jahr aus R berechnet
    const rs1 = R.regelbedarf.alleinstehend;
    if (h.bezug.grundsicherungsgeld || h.bezug.sozialamt) tx.push(['zuzahl.bezug', { rb: eur(rs1), grenze2: eur2(rs1 * 12 * 0.02), grenze1: eur2(rs1 * 12 * 0.01) }]);
    // Chroniker-Richtlinie § 2: GdB mindestens 60 oder Pflegegrad 3 bis 5 (bei Dauerbehandlung)
    if (gdbNum(h) >= 60 || h.pflegegrad >= 3) tx.push(['zuzahl.chron']);
    // Fahrten zur ambulanten Behandlung (§ 60 SGB V, Krankentransport-Richtlinie): bei aG, Bl, H oder Pflegegrad 3 (mit Einschränkung) bis 5;
    // für Krankenfahrten gilt die Genehmigung dann als erteilt (§ 60 Abs. 1 Satz 5 SGB V, https://www.buzer.de/60_SGB_V.htm, Abruf 24.11.2026)
    if (gdbEff(h) === 'H' || h.mzAG || h.blind === 'blind' || h.pflegegrad >= 3) tx.push(['zuzahl.fahrt']);
    tx.push(zahn);
    return mk(id, 'vielleicht', 'vielleicht', tx);
  }

  // Berufsausbildungsbeihilfe (§§ 56 ff. SGB III): nur Voraussetzungen, keine Berechnung
  function bab(h) {
    const id = 'bab';
    // § 60 Abs. 3 SGB III (https://www.gesetze-im-internet.de/sgb_3/__60.html, Abruf 20.11.2026): mit Aufenthaltsgestattung keine
    // Berufsausbildungsbeihilfe, mit Duldung erst nach 15 Monaten Aufenthalt -> bei asyl Hinweis vorn
    const asyl = h.asyl ? [['bab.asyl']] : [];
    if (h.ausbildung === 'kindBetrieb') return mk(id, 'vielleicht', 'vielleicht', asyl.concat([['bab.kind']]));
    if (h.ausbildung !== 'ich' || !h.babBetrieb) return mk(id, 'nein', 'vorausFehlt', [['bab.keine']]);
    if (!h.babWohnt) return mk(id, 'nein', 'vorausFehlt', [['bab.wohnen']]);
    return mk(id, 'vielleicht', 'vielleicht', asyl.concat([['bab.ja']]));
  }

  // Arbeitnehmer-Pauschbetrag beim WBS (im Jahr): Zum Jahreseinkommen zählen die positiven Einkünfte nach § 2 Abs. 1 und 2 EStG
  // (Art. 6 Abs. 1 BayWoFG, https://www.gesetze-bayern.de/Content/Document/BayWoFG-6, Abruf 21.11.2026; über Art. 4 Abs. 1 BayWoBindG
  // auch für den WBS; Bund: § 21 Abs. 1 WoFG, https://www.gesetze-im-internet.de/wofg/__21.html, Abruf 21.11.2026). Beim Lohn sind
  // Einkünfte der Lohn nach Werbungskosten, mindestens nach dem Arbeitnehmer-Pauschbetrag von 1.230 € (§ 9a Satz 1 Nr. 1 Buchst. a EStG,
  // https://www.gesetze-im-internet.de/estg/__9a.html, Abruf 21.11.2026). Erst danach kommen die pauschalen Abzüge von je 10 %
  // (Art. 6 Abs. 3 BayWoFG, § 23 WoFG). Der Pauschbetrag gilt einmal je Person (höchstens bis zur Höhe ihres Lohns); nicht bei
  // Selbstständigen (Gewinn). Eigenes Einkommen der Kinder (Ausbildungsvergütung, Minijob) mindestens einmal (sicher nur ein Pauschbetrag,
  // weil die App die Summe aller Kinder kennt). Gegenprobe (Prüfung 21.11.2026): Schleswig-Holstein, Anlage 1 Einkommensgrenzen ab 06.01.2026
  // (https://transparenz.schleswig-holstein.de/dataset/cc6f7aed-dd80-444d-94b4-468fe9d64ece/resource/8e11315d-a9a5-4e59-9ffb-fb55ed29d57b/download/anl.-1_einkommensgrenzen_2026.pdf,
  // Abruf 21.11.2026): 1 Person, Angestellte, Bruttoeinkommen 34.087 € bei Grenze 23.000 € = 23.000 / 0,7 + 1.230; die Fußnote nennt die
  // Werbungskostenpauschale nach § 9a EStG für einen Erwerbstätigen (Orientierungswert). Nach dem Gesetz gilt der Pauschbetrag je Person mit Lohn.
  function wbsWerbung(h) {
    const topf = {};
    (h.pers || []).forEach(function (x, i) {
      if (x[4] || !(x[0] === 'lohn' || x[0] === 'wfbm') || !(x[1] > 0)) return;
      const p = h.liste ? x[5] : i + 1;
      topf[p] = (topf[p] || 0) + x[1] * 12;
    });
    const erw = Object.keys(topf).reduce((a, p) => a + Math.min(R.wgWerbung.lohn, topf[p]), 0);
    return erw + Math.min(R.wgWerbung.lohn, (h.kindEink || 0) * 12);
  }
  // Wohnberechtigungsschein Bayern: Jahres-Einkommensgrenze nach Art. 4 Abs. 1 BayWoBindG (17.500 / 27.500 €, + 5.000 € je weitere Person,
  // + 1.300 € je Kind; https://www.gesetze-bayern.de/Content/Document/BayWoBindG-4, Abruf 21.11.2026). Mit hoechst: Höchstwerte nach
  // Art. 11 Abs. 1 BayWoFG, bis zu denen eine Gemeinde die Grenze anheben darf (Art. 4 Abs. 3 BayWoBindG). Prüfung 21.11.2026: vorher nur „Art. 11 BayWoFG“.
  function wbsGrenze(h, hoechst) {
    const w = R.wbs;
    const ein = hoechst ? w.maxEin : w.ein, zwei = hoechst ? w.maxZwei : w.zwei, weitere = hoechst ? w.maxWeitere : w.weitere, kind = hoechst ? w.maxKind : w.kind;
    const basis = h.persons <= 1 ? ein : zwei + (h.persons - 2) * weitere;
    // Art. 4 Abs. 1 Satz 4 BayWoBindG: Eine bestehende Schwangerschaft zählt wie ein Kind (Abruf 24.11.2026; Befund B-13)
    return basis + (h.children + (h.schwanger || h.baby === 'bald' ? 1 : 0)) * kind;
  }
  function wbs(h) {
    const id = 'wbs';
    // § 27 Abs. 2 WoFG (https://www.gesetze-im-internet.de/wofg/__27.html, Abruf 20.11.2026): nur wer rechtlich in der Lage ist, auf
    // längere Dauer einen Wohnsitz zu begründen; Bayern: Art. 14 Abs. 2 BayWoFG (https://www.gesetze-bayern.de/Content/Document/BayWoFG-14,
    // Abruf 20.11.2026). Mit Duldung oder Gestattung meist nicht. Ausnahme z. B. Ausbildungsduldung: VG Berlin, Urteil vom 25.06.2019,
    // VG 8 K 202.18 (rechtlich verfestigter Aufenthalt, Duldung muss noch mindestens ein Jahr gelten; Volltext asyl.net, rsdb M27364,
    // Abruf 20.11.2026) -> „unwahrscheinlich“ mit Hinweis (Entscheidung David, 20.11.2026)
    // Ausreisepflichtig ohne Duldung: kann rechtlich keinen Wohnsitz auf längere Dauer begründen (§ 27 Abs. 2 WoFG), keine Ausnahme
    if (h.ausreise) return mk(id, 'nein', 'vorausFehlt', [['wbs.ausreise']]);
    if (h.asyl) return mk(id, 'nein', 'vorausFehlt', [['wbs.asyl']]);
    // Andere Länder: eigene Einkommensgrenzen (Landesrecht). Sicher ist nur: Kein Land liegt unter den Bundeswerten (§ 9 Abs. 2 WoFG).
    // Das Brutto ist nie kleiner als das maßgebliche Gesamteinkommen; liegt es unter der Bundesgrenze, ist der WBS wahrscheinlich.
    if (h.land && h.land !== 'BY') {
      const jahr = (h.brutto + (h.kindEink || 0)) * 12;
      // Arbeitnehmer-Pauschbetrag nur für „möglich“ und gegen ein falsches „unwahrscheinlich“: Die Landesgesetze sind nicht alle einzeln
      // geprüft; „wahrscheinlich“ bleibt beim Brutto.
      const wkW = wbsWerbung(h);
      const gr = (w) => {
        let g = (h.persons <= 1 ? w.ein : w.zwei + (h.persons - 2) * w.weitere) + h.children * w.kind;
        if (w.plus1 && h.persons <= 1) g += w.plus1; else if (w.plus2 && h.persons === 2) g += w.plus2;
        g = Math.round(g * 100) / 100;
        return w.rund ? Math.ceil(g / w.rund) * w.rund : g;
      };
      const L = R.wbsLand[h.land];
      if (L) {
        const grenze = gr(L), land = BL_NAME[h.land];
        // Stufen: jede mit ihrer Grenze; welche erfüllt das Brutto (sicher), welche vielleicht nach den Abzügen des Amts
        const ST = R.wbsStufen[h.land] || [];
        // Auf Cent runden: 19.200 × (2,4 / 1,6) ergibt sonst 28.799,999… und genau 28.800 € fiele heraus (Fallbibliothek F706, 12.12.2026)
        const gS = (f) => (typeof f === 'number' ? Math.round(grenze * f * 100) / 100 : gr(Object.assign({}, L, f, { rund: 0, plus1: 0, plus2: 0 })));
        const stufenTx = (sicher) => {
          if (!ST.length) return [];
          // Angezeigte Stufengrenze auf volle Euro abgerundet (nie höher als die amtliche Grenze; bis 12.12.2026 kaufmännisch auf 10 €,
          // z. B. NRW Gruppe B 32.956 € als 32.960 €, Opus-Prüfung PR #340)
          const liste = ST.map((x) => ['wbs.stufe', { name: x[0], grenze: eur(Math.floor(gS(x[1]) + 1e-9)) }]);
          const nachAbzug = (jahr - wkW) * (1 - R.wbs.maxAbzug) - freiS;
          const du = ST.find((x) => jahr <= gS(x[1])), vl = ST.find((x) => nachAbzug <= gS(x[1]));
          return liste.concat(du ? [['wbs.stufeDu', { name: du[0] }]] : vl ? [['wbs.stufeVielleicht', { name: vl[0] }]] : []);
        };
        const gdS = gdbNum(h), pgS = h.pflegegrad > 0;
        const freiS = (gdS === 100 || (gdS >= 80 && pgS) ? R.wbs.schwerbFreiHoch : gdS >= 50 && pgS ? R.wbs.schwerbFreiPflege : 0) + (h.bhWeitere || 0) * R.wbs.schwerbFreiPflege + (h.uzBetrag || 0) * 12;
        if (jahr <= grenze) return mk(id, 'ja', 'ja', [['wbs.landGrenze', { land, grenze: eur(grenze), stand: L.stand }]].concat(stufenTx(), [['wbs.landStelle']]));
        // Höchstens 30 % Abzüge (§ 23 WoFG und Landesrecht), dazu Freibeträge (Schwerbehinderung) und gezahlter Unterhalt (§ 24 WoFG);
        // darüber hinaus auch nicht mit der höchsten Landesstufe. 5 % Reserve, weil die Länder ihre Grenzen fortschreiben.
        const gdL = gdbNum(h), pgL = h.pflegegrad > 0;
        const freiL = (gdL === 100 || (gdL >= 80 && pgL) ? R.wbs.schwerbFreiHoch : gdL >= 50 && pgL ? R.wbs.schwerbFreiPflege : 0) + (h.bhWeitere || 0) * R.wbs.schwerbFreiPflege + (h.uzBetrag || 0) * 12;
        if (L.hoch && (jahr - wkW) * (1 - R.wbs.maxAbzug) - freiL > grenze * L.hoch * 1.05) return mk(id, 'nein', 'einkoHoch', [['wbs.landHoch', { land, grenze: eur(grenze * L.hoch) }]]);
        return mk(id, 'vielleicht', 'vielleicht', [['wbs.landUeber', { land, grenze: eur(grenze), stand: L.stand }]].concat(stufenTx(), [['wbs.landStelle']]));
      }
      const bund = gr(R.wbsBund);
      return jahr <= bund ? mk(id, 'ja', 'ja', [['wbs.landJa', { grenze: eur(bund) }], ['wbs.landStelle']]) : mk(id, 'vielleicht', 'vielleicht', [['wbs.landEigen'], ['wbs.landStelle']]);
    }
    const grenze = wbsGrenze(h, false), max = wbsGrenze(h, true);
    const jahr = (h.brutto + (h.kindEink || 0)) * 12;
    const gd = gdbNum(h);
    // Art. 5 Abs. 2 Nr. 1 und Abs. 3 BayWoFG (Quelle bei R.wbs.byFreiGdb): 4.000 € je Person mit GdB ab 50, dazu gezahlter Unterhalt
    // (mit Titel ganz, sonst bis zu den Höchstbeträgen; an wen unbekannt: ganz, vorsichtige Seite gegen ein falsches „unwahrscheinlich“).
    // Bis 21.11.2026 rechnete die App hier mit den Werten nach § 24 WoFG und ohne Unterhalt (Befunde WBS2, WBS4).
    const uzJahr = (h.uzBetrag || 0) * 12;
    // Prüfung 21.11.2026: „3 oder mehr Kinder“ (k3) und „frühere Partner und Kinder“ (exk) nennen die Zahl der Kinder nicht; der Höchstbetrag
    // gilt je Person (Art. 5 Abs. 3 Satz 2 Nr. 2 und 3 BayWoFG). Dann ohne Deckel (wie „an wen unbekannt“), sonst wäre „unwahrscheinlich“ falsch.
    const uzCapBY = h.uzAn === 'k1' || h.uzAn === 'k2' ? (h.uzAn === 'k1' ? 1 : 2) * R.wbs.byUntPerson : h.uzAn === 'ex' ? R.wbs.byUntEx : Infinity;
    const frei = (gd >= 50 ? R.wbs.byFreiGdb : 0) + (h.bhWeitere || 0) * R.wbs.byFreiGdb + (h.uzTitel ? uzJahr : Math.min(uzJahr, uzCapBY));
    // „wahrscheinlich“ nur mit dem Brutto (Text nennt das Bruttoeinkommen); für „möglich“ und „unwahrscheinlich“ erst den
    // Arbeitnehmer-Pauschbetrag, dann höchstens 30 % (Art. 6 Abs. 1 und 3 BayWoFG, siehe wbsWerbung)
    const netto = (jahr - wbsWerbung(h)) * (1 - R.wbs.maxAbzug) - frei;
    if (jahr <= grenze) return mk(id, 'ja', 'ja', [['wbs.ja', { grenze: eur(grenze) }], ['wbs.abzug']]);
    if (netto <= grenze) return mk(id, 'vielleicht', 'vielleicht', [['wbs.rand', { grenze: eur(grenze) }], ['wbs.abzug']]);
    if (netto <= max) return mk(id, 'vielleicht', 'vielleicht', [['wbs.gebiet', { grenze: eur(grenze), max: eur(max) }], ['wbs.abzug']]);
    return mk(id, 'nein', 'einkoHoch', [['wbs.hoch', { grenze: eur(max) }]]);
  }

  // ---------------------------------------------------------------
  // Zusammenspiel
  // ---------------------------------------------------------------
  function zusammenspiel(h, r) {
    const out = [];
    const ok = (x) => !!x && (x.level === 'ja' || x.level === 'vielleicht');
    const g = (id) => r.find((x) => x.id === id);
    if (h.bezug.grundsicherungsgeld) out.push(['z.ggBezug']);
    if (ok(g('wohngeld')) && ok(g('kiz')) && g('wohngeld').hl !== 'einkoNiedrig' && g('kiz').hl !== 'einkoNiedrig') out.push(['z.wgKiz']);
    if (ok(g('gsa')) && ok(g('wohngeld'))) out.push(['z.gsaWg']);
    // Wohngeld und Hilfe zum Lebensunterhalt gibt es nicht zusammen (§ 7 Abs. 1 Satz 1 Nr. 6 WoGG, https://www.gesetze-im-internet.de/wogg/__7.html)
    else if (ok(g('hlu')) && ok(g('wohngeld'))) out.push(['z.hluWg']);
    if (!h.bezug.grundsicherungsgeld && !h.bezug.sozialamt && ok(g('ggeld')) && (ok(g('wohngeld')) || ok(g('kiz')))) out.push(['z.ggVsWg']);
    if (g('kindergeld').level === 'ja' && ok(g('kiz'))) out.push(['z.kgZuerst']);
    // § 6a Abs. 3 Satz 4 BKGG (https://www.gesetze-im-internet.de/bkgg_1996/__6a.html, Abruf 24.11.2026): kein Kinderzuschlag, wenn zumutbare
    // Anstrengungen unterlassen wurden, Einkommen des Kindes (Unterhalt, Unterhaltsvorschuss) geltend zu machen (Vollprüfung familie B16)
    if (ok(g('uvg')) && g('uvg').hl !== 'angabeFehlt' && ok(g('kiz'))) out.push(['z.uvgZuerst']); // nur mit Antwort zum Unterhalt, sonst wäre der Rat erfunden ([uvg-offen])
    // Was SoLo nicht einrechnet (bei den Leistungen mit Einkommens- und Vermögensprüfung), und wie es nach dem Antrag weitergeht
    if (['ggeld', 'gsa', 'hlu', 'wohngeld', 'kiz'].some((id) => ok(g(id)))) out.push(['z.grenzen']);
    if (r.some(ok)) out.push(['z.verfahren']);
    if (r.some(ok)) out.push(['z.stichtag']);
    if (r.every((x) => x.level === 'nein' || x.level === 'na')) out.push(['z.keine']);
    return out;
  }

  // ---------------------------------------------------------------
  // Namen und Nächste Schritte (Schlüssel, Texte in den Sprachdateien)
  // ---------------------------------------------------------------
  const NAMES = {
    kindergeld: 'Kindergeld', wohngeld: 'Wohngeld', kiz: 'Kinderzuschlag', ggeld: 'Grundsicherungsgeld',
    but: 'Bildung und Teilhabe', uvg: 'Unterhaltsvorschuss', gsa: 'Grundsicherung im Alter und bei voller Erwerbsminderung',
    bafoeg: 'BAföG', pflege: 'Pflegegeld und Entlastungsbetrag',
    kgBeh: 'Kindergeld für erwachsene Kinder mit Behinderung', emrente: 'Erwerbsminderungsrente',
    eingl: 'Eingliederungshilfe', pausch: 'Behinderten-Pauschbetrag', ausweis: 'Schwerbehindertenausweis und Nachteilsausgleiche',
    blindengeld: 'Landesblindengeld', pflegeplus: 'Verhinderungspflege und Pflegehilfsmittel', arbeit: 'Budget für Arbeit',
    rundfunk: 'Befreiung vom Rundfunkbeitrag', zuzahl: 'Befreiung von Zuzahlungen', bab: 'Berufsausbildungsbeihilfe',
    wbs: 'Wohnberechtigungsschein', alg1: 'Arbeitslosengeld I', krankengeld: 'Krankengeld', srente: 'Altersrente für schwerbehinderte Menschen', elterngeld: 'Elterngeld', hzp: 'Hilfe zur Pflege', lpg: 'Landespflegegeld (Bayern)', mutter: 'Mutterschaftsgeld', kkg: 'Kinderkrankengeld', blh: 'Blindenhilfe (Sozialhilfe)', asylblg: 'Asylbewerberleistungen', hlu: 'Hilfe zum Lebensunterhalt'
  };
  // Unterlagen der neuen Karten: gemeinsame Schlüssel (u.*), damit nicht jede Karte eigene Texte braucht
  const NEWSTEPS = {
    kgBeh: ['u.ausweis', 'u.arzt', 'u.steuerid'], emrente: ['u.ausweis', 'u.arzt', 'u.rentenverlauf'],
    eingl: ['u.ausweis', 'u.arzt', 'u.einkommen'], ausweis: ['u.ausweis', 'u.arzt', 'u.foto'],
    blindengeld: ['u.ausweis', 'u.arzt', 'u.bescheide'], pflegeplus: ['u.versichertenkarte', 'u.pflegebescheid', 'u.kosten'],
    arbeit: ['u.ausweis', 'u.arzt', 'u.vertrag'], rundfunk: ['u.beitragsnr', 'u.bescheidBefreiung', 'u.ausweis'], // Nachweis = Bescheid über die befreiende Leistung (§ 4 Abs. 1, 7 RBeitrStV), nicht „andere Leistungen, z. B. Pflegegeld“ (Prüfung Schulden 24.11.2026)
    zuzahl: ['u.versichertenkarte', 'u.quittungen', 'u.einkommen'], bab: ['u.ausbildungsvertrag', 'u.einkommen', 'u.mietvertrag'],
    wbs: ['u.einkommen', 'u.ausweis', 'u.haushalt'],
    srente: ['u.ausweis', 'u.arzt', 'u.rentenverlauf'],
    elterngeld: ['u.geburtsurkunde', 'u.lohnabrechnung', 'u.steuerid'], hzp: ['u.pflegebescheid', 'u.einkommen', 'u.kosten'], lpg: ['u.pflegebescheid', 'u.ausweis', 'u.bescheide'], mutter: ['u.arzt', 'u.versichertenkarte', 'u.lohnabrechnung'], kkg: ['u.arzt', 'u.versichertenkarte', 'u.lohnabrechnung'], blh: ['u.ausweis', 'u.bescheide', 'u.einkommen'], asylblg: ['u.ausweis', 'u.aufenthalt', 'u.einkommen'], hlu: ['s.hlu.u1', 's.gsa.u2', 's.gsa.u3'],
    alg1: ['u.ausweis', 'u.kuendigung', 'u.lohnabrechnung'], krankengeld: ['u.au', 'u.versichertenkarte', 'u.lohnabrechnung']
  };
  const STEPS = {};
  Object.keys(NAMES).forEach((id) => {
    STEPS[id] = { wo: 's.' + id + '.wo', u: NEWSTEPS[id] || ['s.' + id + '.u1', 's.' + id + '.u2', 's.' + id + '.u3'], tip: 's.' + id + '.tip' };
  });
  // Der Pauschbetrag wird in der Steuererklärung geltend gemacht, dazu gibt es keinen Antrag
  STEPS.pausch.u = ['u.steuererklaerung', 'u.ausweis', 'u.steuerid'];
  // Rechtsgrundlagen je Karte (nur im Beratungsmodus sichtbar). Aus den Quellen in diesem Modul und der Regeltabelle der App;
  // nur Gesetz und Paragraf, keine Beträge. Landesleistungen: Landesgesetz bzw. Landesrecht.
  const RECHT = {
    kindergeld: '§§ 62 ff. EStG, Höhe § 66 EStG; Kinder ab 18: § 32 Abs. 4 EStG', wohngeld: 'Wohngeldgesetz, §§ 12–19 WoGG',
    kiz: '§ 6a BKGG', ggeld: 'SGB II, §§ 7, 9, 11–12, 19–22 SGB II', but: '§ 28 SGB II, § 6b BKGG, § 34 SGB XII',
    uvg: 'Unterhaltsvorschussgesetz, §§ 1–4 UVG', gsa: '§§ 41 ff. SGB XII', bafoeg: 'BAföG', pflege: '§§ 36–38, 41, 44, 45b SGB XI',
    kgBeh: '§ 32 Abs. 4 Satz 1 Nr. 3 EStG', emrente: '§ 43 SGB VI', eingl: '§§ 90 ff. SGB IX; Kinder mit seelischer Behinderung: § 35a SGB VIII',
    pausch: '§ 33b EStG', ausweis: '§§ 2, 152 SGB IX', blindengeld: 'Landesblindengeldgesetz (Bayern: BayBlindG)',
    pflegeplus: '§§ 39, 40, 42, 42a SGB XI', arbeit: '§ 61 SGB IX', rundfunk: '§ 4 RBeitrStV', zuzahl: '§ 62 SGB V',
    bab: '§§ 56 ff. SGB III', wbs: '§ 27 WoFG, Einkommensgrenze § 9 Abs. 2 WoFG; in Ländern mit eigenem Gesetz Landesrecht', alg1: '§§ 136 ff. SGB III', krankengeld: '§§ 44 ff. SGB V',
    srente: '§§ 37, 236a SGB VI', elterngeld: 'BEEG, §§ 1–2a, 4, 4a BEEG', hzp: '§§ 61 ff. SGB XII', lpg: 'BayLPflGG',
    mutter: '§ 19 MuSchG, § 24i SGB V', kkg: '§ 45 SGB V', blh: '§ 72 SGB XII', asylblg: 'AsylbLG', hlu: '§§ 19, 27–35, 39, 82, 90, 94 SGB XII; Abgrenzung § 21 SGB XII, § 5 Abs. 2, § 7 Abs. 4 SGB II'
  };

  // Fehlende Angaben: Leistungen, die Einkommen, Vermögen oder Miete vergleichen, dürfen mit leeren Feldern kein „ja“ ergeben.
  // Nur positive Ergebnisse werden ersetzt; „nein“ aus anderen Gründen (z. B. falsche Zuständigkeit) und „na“ bleiben stehen.
  const BRAUCHT = {
    wohngeld: ['einkommen', 'vermoegen', 'miete'], kiz: ['einkommen', 'vermoegen', 'miete'], ggeld: ['einkommen', 'vermoegen', 'miete'],
    gsa: ['einkommen', 'vermoegen', 'miete'], hlu: ['einkommen', 'vermoegen', 'miete'], but: ['einkommen'], bafoeg: ['einkommen'], wbs: ['einkommen'], rundfunk: ['einkommen']
  };
  // BAföG und Grundsicherung im Alter rechnen mit dem Nettoeinkommen: dort genügt eine Angabe zu Brutto ODER Netto
  const NUR_NETTO = { bafoeg: true, gsa: true, hlu: true };
  const angabeFehlt = (h) => (x) => {
    const fehlt = (k) => (k === 'einkommen' && NUR_NETTO[x.id] ? h.fehlt.einkommen && h.fehlt.netto : h.fehlt[k]);
    const need = (BRAUCHT[x.id] || []).filter(fehlt);
    // „nein“ nur wegen leerer Felder (Miete 0, Mindesteinkommen nicht erreicht) ist ebenfalls keine Aussage.
    // Ein eingetragenes Einkommen unter dem Mindesteinkommen ist dagegen ein echtes „nein“, auch wenn z. B. das Vermögen fehlt.
    // Grundsicherungsgeld, Grundsicherung im Alter, Hilfe zum Lebensunterhalt: „Einkommen über dem Bedarf“ ohne Miete ist keine Aussage, die Miete
    // gehört zum Bedarf (§ 22 SGB II, § 42a SGB XII). Leer ist nicht 0 (Verkaufsreife-Prüfung 02.12.2026, Inhalt Grenzfall „Miete leer“).
    const leerNein = x.level === 'nein' && ((x.id === 'wohngeld' && h.fehlt.miete && x.tx[0][0] === 'wohngeld.keineMiete') || (x.hl === 'minEink' && h.fehlt.einkommen) ||
      ((x.id === 'ggeld' || x.id === 'gsa' || x.id === 'hlu') && h.fehlt.miete && x.hl === 'einkoHoch'));
    if (!need.length || (x.level !== 'ja' && x.level !== 'vielleicht' && !leerNein)) return x;
    return mk(x.id, 'vielleicht', 'angabeFehlt', need.map((k) => ['fehlt.' + k]));
  };

  const ORDER = { ja: 0, vielleicht: 1, nein: 2, na: 3 };


  // ---------------------------------------------------------------
  // Zuständige Stellen außerhalb Bayerns (ohne Anschrift). Nur Einträge, die als gesichert gelten; sonst die allgemeine Angabe ('_').
  // In Bayern nennt die App die Stelle mit Anschrift (behoerden.js). Bitte fachlich prüfen (Prüfliste).
  // Sachsen-Anhalt (Prüfung Richtigkeit 21.11.2026, alle Seiten abgerufen 21.11.2026): Seit 1.4.2026 nimmt das Landesamt für Soziales, Jugend und
  // Gesundheit (LAS) die Aufgaben der Sozialagentur und der Abteilung Soziales des Landesverwaltungsamts wahr (https://las.sachsen-anhalt.de/,
  // geändert 27.10.2026). Ausweis: Referat Schwerbehindertenfeststellung des LAS (https://las.sachsen-anhalt.de/schwerbehindertenrecht, geändert
  // 03.11.2026); Blindengeld: Referat Schwerbehindertenrecht, LBliGG des LAS (…/schwerbehindertenrecht/schwerbehindertenrecht-lbligg/blinden-gehoerlosengeld,
  // geändert 10.08.2026); Eingliederungshilfe: Träger ist die frühere Sozialagentur, jetzt im LAS (…/themen/hilfe-fuer-menschen-mit-behinderung/
  // wie-ist-die-eingliederungshilfe-organisiert, geändert 06.08.2026); den Antrag nimmt aber das Sozialamt vor Ort an („Sprechen Sie dazu bitte mit Ihrem
  // Sozialamt vor Ort“, …/themen/hilfe-fuer-menschen-mit-behinderung, abgerufen 21.11.2026), darum nennt die App dort das Sozialamt. Ohne Anschrift (nur Name der Stelle).
  // ---------------------------------------------------------------
  const BL_NAME = { BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern',
    NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen' };
  // Ohne Anrede (Name der Art der Stelle): Die Texte erscheinen auf Deutsch in allen Sprachen und in beiden Fassungen – SoLo duzt, SoLo Pflege
  // & Rente siezt. Bis 12.12.2026 „deines Kreises oder deiner Stadt“ (Du-Form auch in der Pflege-App; gefunden mit test/test-fallbibliothek-oberflaeche.js).
  const ZUST_LAND = {
    ausweis: {
      _: 'Versorgungsamt des Bundeslandes',
      BW: 'Landratsamt bzw. Stadtkreis (Versorgungsamt)', BE: 'Landesamt für Gesundheit und Soziales (LAGeSo)', BB: 'Landesamt für Soziales und Versorgung (LASV)',
      HB: 'Amt für Versorgung und Integration Bremen', HH: 'Versorgungsamt Hamburg', HE: 'Hessisches Amt für Versorgung und Soziales',
      MV: 'Landesamt für Gesundheit und Soziales (LAGuS)', NI: 'Niedersächsisches Landesamt für Soziales, Jugend und Familie', NW: 'Kreis bzw. kreisfreie Stadt (Versorgungsamt)',
      RP: 'Landesamt für Soziales, Jugend und Versorgung', SL: 'Landesamt für Soziales', SN: 'Landratsamt bzw. kreisfreie Stadt (Versorgungsamt)',
      ST: 'Landesamt für Soziales, Jugend und Gesundheit Sachsen-Anhalt (LAS)', SH: 'Landesamt für soziale Dienste'
    },
    blindengeld: {
      _: 'Stelle für das Landesblindengeld (das Sozialamt des Kreises oder der Stadt nennt die zuständige Stelle)',
      BE: 'Landesamt für Gesundheit und Soziales (LAGeSo)', HE: 'Landeswohlfahrtsverband Hessen', NW: 'Landschaftsverband Rheinland bzw. Westfalen-Lippe',
      ST: 'Landesamt für Soziales, Jugend und Gesundheit Sachsen-Anhalt (LAS)', BW: 'Landratsamt bzw. Stadtkreis'
    },
    elterngeld: {
      _: 'Elterngeldstelle des Kreises oder der Stadt',
      BW: 'L-Bank (Elterngeldstelle)', BE: 'Elterngeldstelle des Bezirksamts', HH: 'Elterngeldstelle des Bezirksamts', HE: 'Hessisches Amt für Versorgung und Soziales',
      MV: 'Landesamt für Gesundheit und Soziales (LAGuS)', SL: 'Landesamt für Soziales', SH: 'Landesamt für soziale Dienste'
    },
    eingl: {
      _: 'Träger der Eingliederungshilfe (meist der Landkreis oder die kreisfreie Stadt; bei seelischer Behinderung von Kindern das Jugendamt)',
      HE: 'Landeswohlfahrtsverband Hessen (Erwachsene), Kreis oder Stadt (Kinder)', NW: 'Landschaftsverband Rheinland bzw. Westfalen-Lippe (Erwachsene), Kreis oder Stadt (Kinder)',
      SL: 'Landesamt für Soziales', ST: 'Sozialamt des Landkreises oder der kreisfreien Stadt (Träger: Landesamt für Soziales, Jugend und Gesundheit Sachsen-Anhalt, LAS)', BE: 'Bezirksamt (Teilhabefachdienst)'
    },
    arbeit: { _: 'Träger der Eingliederungshilfe (meist der Landkreis oder die kreisfreie Stadt)', HE: 'Landeswohlfahrtsverband Hessen', NW: 'Landschaftsverband Rheinland bzw. Westfalen-Lippe' },
    hzp: { _: 'Sozialamt des Kreises oder der Stadt' },
    blh: { _: 'Sozialamt des Kreises oder der Stadt' },
    wbs: { _: 'Wohnungsamt der Stadt oder Gemeinde' }
  };
  const zustLand = (id, land) => (land && land !== 'BY' && ZUST_LAND[id] ? (ZUST_LAND[id][land] || ZUST_LAND[id]._) : null);

  // Hinweise zum Unterhalt, den die Person selbst zahlt (nur wo er die Einstufung beeinflussen kann)
  // Einmalige Bedarfe, die extra beantragt werden (nicht im Regelsatz): § 24 Abs. 3 SGB II, § 31 SGB XII; Umzug § 22 Abs. 6 SGB II.
  // Erstausstattung bei Schwangerschaft und Geburt gibt es auch ohne laufende Leistung, wenn das Einkommen dafür nicht reicht (§ 24 Abs. 3 Satz 3).
  function einmalHinweise(h, results) {
    results.forEach(function (r) {
      const offen = r.level === 'ja' || r.level === 'vielleicht';
      if (r.id === 'ggeld' && offen) r.tx = r.tx.concat([['einmal.sgb2'], ['einmal.umzug']]);
      else if (r.id === 'ggeld' && r.level === 'nein' && (r.hl === 'bedarfNein' || r.hl === 'einkoHoch') && (h.schwanger || h.baby === 'bald')) r.tx = r.tx.concat([['einmal.ohneBezug']]);
      if ((r.id === 'gsa' || r.id === 'hlu') && offen) r.tx = r.tx.concat([['einmal.sgb12']]);
    });
  }
  function uzHinweise(h, results) {
    if (!(h.uzBetrag > 0)) return;
    const u = { u: eur(h.uzBetrag) };
    results.forEach(function (r) {
      if (r.level === 'na' || (r.level === 'nein' && r.hl !== 'einkoHoch' && r.hl !== 'einkoNiedrig')) return;
      // § 18 WoGG (abgerufen 21.11.2026): ohne Titel Höchstbeträge 3.000 €/Jahr je Kind bzw. 6.000 €/Jahr für frühere Partner; mit notarieller
      // Vereinbarung, Unterhaltstitel oder Bescheid der dort festgelegte Betrag (Satz 2) – Text t.uz.wg und einfach/b.json gleichlautend.
      if (r.id === 'wohngeld') r.tx = r.tx.concat([['uz.wg', u]]);
      else if (r.id === 'kiz' || r.id === 'ggeld') r.tx = r.tx.concat([[h.uzTitel ? 'uz.sgb2Titel' : 'uz.sgb2Ohne', u]], r.id === 'ggeld' && r.level !== 'nein' ? [['uz.selbstbehalt']] : []);
      else if (r.id === 'gsa' || r.id === 'hlu') r.tx = r.tx.concat([['uz.gsa', u], ['uz.selbstbehalt']]);
    });
  }

  // Geschätzte neue Leistung der ersten Person (Arbeitslosengeld I, Krankengeld, Elterngeld): Sie geht Grundsicherungsgeld,
  // Wohngeld und Kinderzuschlag vor und zählt dort als Einkommen. Zweite Rechnung „sobald gezahlt“: Das Einkommen der ersten
  // Person (Lohn oder keins) wird durch die Leistung ersetzt (Mitte der geschätzten Spanne, ausgezahlter Betrag).
  // Nur die ausführliche Version, nur ohne Asyl; Elterngeld nur bei Alleinstehenden vor der Geburt (bei Paaren ist offen, wer es bekommt).
  // Elterngeld nicht bei Teilzeit (der Lohn danach bliebe neben dem Elterngeld) und nicht bei Mehrlingen (Freibetrag 300 € vervielfacht sich mit der
  // Zahl der Kinder, § 10 Abs. 4 BEEG, gesetze-im-internet.de/beeg/__10.html, abgerufen 21.11.2026): diese Rechnung bildet das nicht ab.
  const spanneMitte = (r) => { const t = r.tx.find((x) => x[0] === 'schaetz.spanne' || x[0] === 'schaetz.eins'); return t ? (t[0] === 'schaetz.eins' ? t[1].a.eur : (t[1].a.eur + t[1].b.eur) / 2) : 0; };
  function zukunft(inp, h, a1, krg, eg) {
    if (h.liste || h.asyl || (h.art1 !== 'lohn' && h.art1 !== 'ohne')) return null;
    let quelle = '', art = '', betrag = 0;
    // Nur eine Leistung mit geschätztem Betrag zählt; ohne Betrag (z. B. Krankengeld bei Selbstständigen ohne Wahltarif) die nächste prüfen.
    // Bis 01.12.2026 brach die Kette dort ab: Ein bald fälliges Elterngeld blieb unberücksichtigt, „wahrscheinlich“ statt „möglich“ (Raster-Test).
    if (a1.level === 'ja' && h.arbeitSit === 'arbeitslos' && h.lohnVorher > 0) { quelle = 'alg'; art = 'alg'; betrag = spanneMitte(a1); }
    if (!(betrag > 0) && (krg.level === 'ja' || krg.level === 'vielleicht') && (h.krankWochen === 'unter6' || h.krankWochen === 'laeuft') && h.lohnVorher > 0) { quelle = 'kg'; art = 'kg'; betrag = spanneMitte(krg); }
    if (!(betrag > 0) && eg.level === 'ja' && h.baby === 'bald' && h.adults === 1 && h.egVor != null && !(h.egNach > 0) && h.egKinder === 1) { quelle = 'eg'; art = 'eg'; betrag = spanneMitte(eg); }
    if (!quelle || !(betrag > 0)) return null;
    const b1 = h.brutto - h.brutto2;
    const netto1 = h.adults === 1 ? h.netto : h.brutto > 0 ? nettosJe(h)[0] : 0;
    const inp2 = Object.assign({}, inp, { art1: art, brutto: betrag + h.brutto2, brutto2: h.brutto2, netto: Math.max(0, h.netto - netto1) + betrag, aus1: true });
    return { h: derive(inp2), quelle, betrag, ohneLohn: h.art1 === 'lohn' && b1 > 0 };
  }
  // Einstufung aus beiden Rechnungen: gleich -> bleibt, sonst „möglich“; dazu ein Hinweis, was sich mit der neuen Leistung ändert
  function mitZukunft(jetzt, dann, zk) {
    if (jetzt.level === 'na' || (jetzt.level === 'nein' && dann.level === 'nein')) return jetzt;
    const level = jetzt.level === dann.level ? jetzt.level : 'vielleicht';
    // Die Texte der jetzigen Lage bleiben (sie beschreiben das heutige Einkommen), der Hinweis danach erklärt die Änderung
    const tx = jetzt.tx.slice();
    tx.push(['zuk.' + zk.quelle, { a: eur(r10(zk.betrag)) }]);
    if (zk.ohneLohn) tx.push(['zuk.ohneLohn']);
    tx.push(['zuk.' + dann.level]);
    if (dann.level !== 'nein') {
      const s = dann.tx.find((t) => t[0] === 'schaetz.eins' || t[0] === 'schaetz.spanne');
      if (s) tx.push(s[0] === 'schaetz.eins' ? ['zuk.betragEins', s[1]] : ['zuk.betragSpanne', s[1]]);
    } else if (jetzt.id === 'ggeld') tx.push(['zuk.ueberbruecken']);
    return { id: jetzt.id, level, hl: level === jetzt.level ? jetzt.hl : level, tx };
  }

  // Zusätzliche Hinweise auf Karten. Nur geltendes Recht: Inhalte aus Gesetzentwürfen werden nicht angezeigt.
  // Merker (Stand 1.12.2026, nicht anzeigen): Entwürfe zu Kindergeld 267 € und Grundfreibetrag 12.564 € (BT-Drs. 21/8235), Pflegegeld
  // (BT-Drs. 21/8869), Wohngeld (BT-Drs. 21/8284). Haushaltsbegleitgesetz 2027 (BT-Drs. 21/7860, Bundestag 27.11.2026 in der Fassung
  // BT-Drs. 21/9408, Bundesrat 18.12.2026, nicht verkündet): Regelbedarfe 2026 gelten bis 30.6.2028 weiter (§ 134 SGB XII n. F.),
  // Sofortzuschlag im Kinderzuschlag bleibt; beides ändert keine Beträge der App. Mindestunterhaltsverordnung 2027: nicht erlassen.
  // Erst nach Verkündung und ab dem Stichtag einrechnen bzw. anzeigen.
  function kartenHinweise(h, results) {
    const offenId = (id) => results.some((x) => x.id === id && (x.level === 'ja' || x.level === 'vielleicht' || x.level === 'na'));
    results.forEach(function (r) {
      // Elterngeld zählt beim Grundsicherungsgeld und Kinderzuschlag als Einkommen, frei nur bis zum Einkommen vor der Geburt, höchstens 300 €
      // (Plus 150 €): § 10 Abs. 5 BEEG (Vollprüfung familie B17)
      if (r.id === 'elterngeld' && (r.level === 'ja' || r.level === 'vielleicht') && (h.bezug.grundsicherungsgeld || h.bezug.sozialamt || h.bezug.kiz || offenId('ggeld') || offenId('kiz'))) r.tx = r.tx.concat([['eg.anrechnung']]);
      // Wohngeld gibt es erst ab dem Antragsmonat (§ 25 Abs. 2 WoGG): früh beantragen
      if (r.id === 'wohngeld' && (r.level === 'ja' || r.level === 'vielleicht')) r.tx = r.tx.concat([['wg.frueh']]);
      // Antragsloses Kindergeld bei Geburt (§ 67 Abs. 2 i. V. m. § 69 Satz 3 EStG n. F.): Gesetz zur Einführung eines antragslosen
      // Kindergeldes vom 15.10.2026, BGBl. 2026 I Nr. 307 (ausgegeben 20.10.2026), in Kraft 1.1.2027 (Art. 4). Erst ab 2027 anzeigen.
      else if (r.id === 'kindergeld' && h.heute >= 2027 && (r.level === 'ja' || r.level === 'vielleicht' || r.level === 'na')) r.tx = r.tx.concat([['kg.antraglos']]);
    });
  }

  // Angemessene Unterkunftskosten (§ 22 SGB II, § 35 SGB XII): Die Grenze legt jede Stadt oder jeder Kreis selbst fest. Ohne
  // schlüssiges Konzept setzt die Rechtsprechung die Höchstbeträge nach § 12 WoGG plus 10 % an (BSG); die App nimmt das als
  // Orientierung, dazu die Heizkostenkomponente als grobe Heizkosten. Ohne bekannte Mietenstufe, bei Eigentum, bei den Eltern
  // oder im Wohnheim keine Prüfung.
  const kduGrenze = (h) => (h.stufe && !h.eigentum && !h.wohnform ? wgCap(h.stufe, h.persons) * 1.1 + wgHeiz(h.persons) : null);
  function mitKdu(jetzt, dann, grenze) {
    if (jetzt.level === 'na' || (jetzt.level === 'nein' && dann.level === 'nein')) return jetzt;
    const level = jetzt.level === dann.level ? jetzt.level : 'vielleicht';
    return { id: jetzt.id, level, hl: level === jetzt.level ? jetzt.hl : level, tx: jetzt.tx.concat([['kdu.hoch', { grenze: eur(r10(grenze)) }]]) };
  }
  // Besondere Lagen, die die App nicht genau rechnen kann: „wahrscheinlich“ wird zu „möglich“, dazu ein Hinweis
  function besondere(h, results) {
    const zu = (r, key, p) => { r.tx = r.tx.concat([p ? [key, p] : [key]]); };
    const kappe = (r) => { if (r.level === 'ja') { r.level = 'vielleicht'; if (r.hl === 'ja') r.hl = 'vielleicht'; } };
    const offen = (r) => r.level === 'ja' || r.level === 'vielleicht';
    results.forEach(function (r) {
      if (!offen(r)) return;
      const id = r.id;
      if (h.eigentum && (id === 'ggeld' || id === 'gsa' || id === 'hlu')) { kappe(r); zu(r, 'kdu.eigentum'); }
      // Wohnfläche des geschützten Eigentums und Karenzzeit (§ 12 Abs. 1 Satz 2 Nr. 5 und Satz 3 SGB II); nur Grundsicherungsgeld, Hinweis ohne Rechnung
      if (h.eigentum && id === 'ggeld') zu(r, 'kdu.eigentumGross', { ...R.sgb2Eigentum });
      if (h.eigentum && id === 'wohngeld') { kappe(r); zu(r, 'wohngeld.lasten'); }
      if (h.hhAndere === 'verwandte' && id === 'ggeld') { kappe(r); zu(r, 'ggeld.verwandte'); }
      if (h.hhAndere === 'verwandte' && id === 'wohngeld') { kappe(r); zu(r, 'wohngeld.verwandte'); }
      if (h.hhAndere === 'wg' && (id === 'ggeld' || id === 'gsa' || id === 'hlu' || id === 'wohngeld')) zu(r, 'wg.anteil');
      // Ein angemessenes Auto ist im SGB II geschützt; bei hohem Wert prüft das Jobcenter, ob es noch angemessen ist
      if (h.autoWert > R.autoPruefen && !h.autoBraucht && (id === 'ggeld' || id === 'kiz')) { kappe(r); zu(r, 'auto.hoch', { wert: eur(R.autoPruefen) }); }
      // SGB XII: angemessenes Auto geschützt (§ 90 Abs. 2 Nr. 10); bei hohem Wert prüft das Sozialamt die Angemessenheit
      if (h.autoWert > R.autoPruefen && !h.autoBraucht && !h.mzG && !h.mzAG && (id === 'gsa' || id === 'hlu' || id === 'hzp' || id === 'blh')) { kappe(r); zu(r, 'auto.hochSgb12', { wert: eur(R.autoPruefen) }); }
      if (h.selbst && (id === 'ggeld' || id === 'kiz' || id === 'wohngeld' || id === 'gsa' || id === 'hlu')) zu(r, 'selbst.hinweis');
      if (h.eu && id === 'kindergeld' && !euAusschluss(h)) zu(r, 'kg.eu');
      // WBS: nur bei Wohnsitz auf längere Dauer (§ 27 Abs. 2 WoFG, Art. 14 Abs. 2 BayWoFG; Quellen bei wbs()), hängt von Art und Dauer der
      // humanitären Erlaubnis ab → höchstens „möglich“ mit Hinweis (gelber Fund Opus-Verkaufsreife 07.12.2026)
      // Humanitäre Aufenthaltserlaubnis (derive, h.human): höchstens „möglich“, Hinweis vorn. Mit Asylbewerberleistungen (h.asylBezug) kein
      // Grundsicherungsgeld und keine Sozialhilfe (§ 7 Abs. 1 Satz 2 Nr. 3 SGB II, § 23 Abs. 2 SGB XII).
      const human = { ggeld: 'human.sozial', gsa: 'human.sozial', hlu: 'human.sozial', kindergeld: 'human.familie', kgBeh: 'human.familie', elterngeld: 'human.familie', uvg: 'human.familie', kiz: 'human.familie', bafoeg: 'human.bafoeg', wbs: 'wbs.human' }[id];
      if (h.human && human && h.asylBezug && human === 'human.sozial') { r.level = 'nein'; r.hl = 'ausschluss'; r.tx = [[human]]; return; }
      if (h.human && human) { kappe(r); r.tx = [[human]].concat(r.tx); }
      // Hilfe zur Pflege und Blindenhilfe sind Sozialhilfe: mit AsylbLG-Titel ausgeschlossen (§ 23 Abs. 2 SGB XII), aber nach 36 Monaten oder im
      // Einzelfall möglich (§ 2 Abs. 1, § 6 Abs. 1 AsylbLG): nie „nein“ allein deswegen, höchstens „möglich“ mit Hinweis vorn (Prüfung 03.12.2026)
      if (h.human && (id === 'hzp' || id === 'blh')) { kappe(r); r.tx = [['human.sozial']].concat(r.tx); }
      // Mehrbedarf für Umgangskosten (§ 21 Abs. 6 SGB II; BA, Fachliche Weisungen § 21 SGB II, Stand 25.11.2024, „Kosten zur Wahrnehmung des
      // Umgangsrechts“, https://www.arbeitsagentur.de/datei/dok_ba034415.pdf, Abruf 03.12.2026): alleinerziehend oder Unterhalt an ein Kind
      if (id === 'ggeld' && ((h.adults === 1 && h.children > 0) || h.uzBetrag > 0)) zu(r, 'ggeld.umgang');
    });
  }

  // Ersparnisse mit unsicherem Schutz: Lebens-/Rentenversicherung (alle Karten) und geförderte Altersvorsorge (nur BAföG, dort nicht
  // ausdrücklich geschützt). Bringt der unsichere Teil eine Karte über die Vermögensgrenze, wird „wahrscheinlich“ zu „möglich“ mit Hinweis.
  // BAföG-Spanne, wenn unsicher geschützte Ersparnisse mitzählen könnten: untere Grenze aus der Rechnung mit diesen Ersparnissen
  // (dort „eher nicht“ -> untere Grenze 0, also „bis etwa“)
  function bafUnsicher(tx, pess) {
    const i = tx.findIndex((t) => t[0] === 'schaetz.spanne' || t[0] === 'schaetz.eins');
    if (i < 0) return tx;
    const b = tx[i][0] === 'schaetz.eins' ? tx[i][1].a : tx[i][1].b;
    const pr = pess && pess.results.find((x) => x.id === 'bafoeg');
    const ps = pr && pr.level !== 'nein' ? pr.tx.find((t) => t[0] === 'schaetz.spanne' || t[0] === 'schaetz.eins') : null;
    const neu = ps && ps[1].a.eur < b.eur ? ['schaetz.spanne', { a: ps[1].a, b }] : ps ? tx[i] : ['schaetz.bis', { b }];
    // Die Aufteilung nach Wohnsituation entfällt hier (ihre unteren Werte gelten ohne diese Ersparnisse)
    return tx.slice(0, i).concat([neu], tx.slice(i + 1)).filter((t) => t[0] !== 'bafoeg.betragWohnen');
  }
  // Folgekarte „Bildung und Teilhabe“ nach jeder Herabstufung (fehlende Angabe, Haushalt mit Verwandten, Lebensversicherung, hoher Autowert,
  // Eigentum, humanitärer Titel; Prüfer-Fund #387): „bekommst du“ nur, wenn am Ende eine Grundlage „ja“ ist oder allein der Weg offen ist
  // (Wohngeld oder Grundsicherung – Bildung und Teilhabe gibt es auf beiden Wegen, § 6b BKGG, § 28 SGB II). Test [folgekarte].
  const WEG_OFFEN = /^(weg\.unklar|wohngeld\.verzicht\w*)$/;
  const UNSICHER = /^(fehlt\.\w+|verm\.lvUnsicher|kdu\.eigentum|wohngeld\.lasten|(ggeld|wohngeld)\.verwandte|auto\.hoch(Sgb12)?|human\.\w+)$/;
  function folgekarteBut(results) {
    const but = results.find((r) => r.id === 'but');
    if (!but || but.level !== 'ja' || but.hl !== 'butFolgt') return;
    const traegt = (r) => r.level === 'ja' || (r.level === 'vielleicht' && r.tx.some((x) => WEG_OFFEN.test(x[0])) && !r.tx.some((x) => UNSICHER.test(x[0])));
    if (results.some((r) => ['wohngeld', 'kiz', 'ggeld', 'hlu'].indexOf(r.id) >= 0 && traegt(r))) return;
    but.level = 'vielleicht'; but.hl = 'butMoeglich'; but.tx = but.tx.map((x) => (x[0] === 'but.folgt' ? ['but.moeglich'] : x));
  }
  function evaluate(inp) {
    const out = evaluateKern(inp);
    const lv = num(inp.vermLV), av = num(inp.vermAV);
    if (!(lv > 0 || av > 0)) return out;
    const vm = num(inp.vermoegen), ohne = { vermLV: '', vermAV: '' };
    const p2 = lv > 0 ? evaluateKern(Object.assign({}, inp, ohne, { vermoegen: vm + lv })) : null;
    const p3 = av > 0 ? evaluateKern(Object.assign({}, inp, ohne, { vermoegen: vm + lv + av })) : null;
    const zuHoch = (o, id) => !!o && (o.results.find((x) => x.id === id) || {}).hl === 'vermHoch';
    out.results = out.results.map((r) => {
      if (r.level === 'nein' || r.level === 'na') return r;
      const key = zuHoch(p2, r.id) ? 'verm.lvUnsicher' : r.id === 'bafoeg' && zuHoch(p3, r.id) ? 'verm.avUnsicher' : '';
      if (!key) return r;
      const level = 'vielleicht';
      return Object.assign({}, r, { level, hl: r.level === level ? r.hl : level, tx: (r.id === 'bafoeg' ? bafUnsicher(r.tx, p3 || p2) : r.tx).concat([[key]]) });
    });
    folgekarteBut(out.results);
    out.results.sort((a, b) => ORDER[a.level] - ORDER[b.level] || a.order - b.order);
    return out;
  }
  // Vermögensgrenzen je Leistung für den Hinweis im Haushaltsbuch (dieselben Formeln wie in den Karten)
  function vermGrenzen(h) {
    // ggeldMin: Das Alter steht nur für die älteste erwachsene Person fest (oder gar nicht). Weitere Erwachsene können jünger sein:
    // kleinste mögliche Grenze mit dem kleinsten Freibetrag (§ 12 Abs. 2 SGB II). Der Hinweis nennt dann keine feste Zahl.
    // Grenzjahr (gruppeAlt, § 12 Abs. 2 Satz 2 SGB II): je nach Geburtsmonat der kleinere oder größere Freibetrag; ggeld ist der größere
    const unsicher = h.gruppe === '' || h.adults > 1 || !!h.gruppeAlt;
    const erste = h.gruppe ? Math.min(R.sgb2.schon[h.gruppe], h.gruppeAlt ? R.sgb2.schon[h.gruppeAlt] : Infinity) : R.sgb2.schon['<30'];
    const min = unsicher ? erste + R.sgb2.schon['<30'] * (h.adults - 1 + h.children) : 0;
    const sv = (g) => R.sgb2.schon[g] * h.adults + R.sgb2.schon['<30'] * h.children;
    return { ggeld: Math.max(sv(h.gruppe === '' ? '50+' : h.gruppe), h.gruppeAlt ? sv(h.gruppeAlt) : 0), ggeldMin: min,
      gsa: h.wohnform !== '' ? R.grundsicherung.schonAllein : R.grundsicherung.schonAllein * h.adults + R.schonUnterhalten * h.children,
      wohngeld: wgVermGrenze(h.persons, h.heute),
      kiz: h.persons <= 2 ? R.kiz.vermZwei : R.kiz.vermDrei + R.kiz.vermJeWeiteres * (h.persons - 3) };
  }
  // Zwei Wege für die Anzeige (Ergebnisliste und Antragsmappe): Lage aus ggeldRechnung0 / grundsicherungAlter (wegeLage). Weichen die
  // Rechnungen mit neuer Leistung (zukunft) oder angemessener Miete (kduGrenze) voneinander ab, ist die Lage „unklar“.
  // Passt Wohngeld nach § 8 Abs. 2 WoGG nur durch Verzicht (bUeblich), zeigt die Wohngeld-Karte höchstens „möglich“ mit Hinweis.
  // Ergebnis: null oder { lage, rente, a: [ids Weg Wohngeld (und Kinderzuschlag)], b: [Grundsicherungsgeld bzw. Grundsicherung im Alter],
  //   aBetrag, bBetrag: { lo, hi, mind } (Summe der Schätzungen, mind: nicht für jede Leistung ein Betrag) oder null }
  function wegeAnwenden(h, wg, kz, gg, gsa, lagen, lagenR) {
    const offen = (x) => !!x && (x.level === 'ja' || x.level === 'vielleicht');
    const kappe = (r) => { if (r.level === 'ja') { r.level = 'vielleicht'; if (r.hl === 'ja') r.hl = 'vielleicht'; } };
    const zu = (r, key) => { if (!r.tx.some((t) => t[0] === key)) r.tx = r.tx.concat([[key]]); };
    const lageAus = (l) => (l.every((x) => x === l[0]) ? l[0] || 'unklar' : 'unklar');
    let rente = false, b, a, lage;
    if (offen(gg) && !h.bezug.grundsicherungsgeld && !h.bezug.sozialamt && (offen(wg) || offen(kz))) { b = gg; a = [wg, kz].filter(offen); lage = lageAus(lagen); }
    else if (offen(gsa) && offen(wg)) { rente = true; b = gsa; a = [wg]; lage = lageAus(lagenR); if (lage !== 'bUeblich') lage = 'wahl'; } // Rente: nie „unklar“/„aVor“ (wegeLage)
    else return null;
    if (lage === 'unklar') a.concat([b]).forEach((r) => { kappe(r); if (r.hl !== 'vorrang') zu(r, 'weg.unklar'); });
    // em: Grundsicherung wegen Erwerbsminderung (Regelaltersgrenze nicht erreicht, auch nicht je nach Geburtsmonat): Bezeichnung
    // „Grundsicherung bei Erwerbsminderung“ statt „im Alter“ (4. Kapitel SGB XII, § 41 Abs. 2 und 3; Vertriebsreife-Prüfung 13.12.2026)
    const em = rente && !h.alter && !h.alterGrenz;
    if (lage === 'bUeblich') { kappe(wg); zu(wg, rente ? (em ? 'wohngeld.verzichtGsaEm' : 'wohngeld.verzichtGsa') : offen(kz) ? 'wohngeld.verzichtKiz' : 'wohngeld.verzicht'); }
    const w = { lage, rente, a: a.map((r) => r.id), b: [b.id], aBetrag: wegSpanne(a), bBetrag: b.hl === 'vorrang' ? null : wegSpanne([b]) };
    return em ? Object.defineProperty(w, 'em', { value: true }) : w; // nicht aufzählbar: Fallbibliothek und Schnappschüsse bleiben gleich
  }
  // Wohngeld läuft schon (Karte Wohngeld „schon vorhanden“, wegeAnwenden greift dann nicht): Grundsicherungsgeld, Grundsicherung im Alter
  // und Hilfe zum Lebensunterhalt gibt es nur statt Wohngeld, nie dazu (§ 7 Abs. 1 Satz 1 Nr. 1, 5, 6 WoGG; Ausschluss ab dem Antragsmonat,
  // § 8 Abs. 1 WoGG; beim Wohngeld bleiben ist erlaubt, § 8 Abs. 2 WoGG; https://www.gesetze-im-internet.de/wogg/__7.html, .../__8.html,
  // Abruf 05.12.2026). Der Nachrang (§ 2 Abs. 1 SGB XII, https://www.gesetze-im-internet.de/sgb_12/__2.html) schließt den Antrag nicht aus
  // (BSG 23.03.2021, B 8 SO 2/20 R, https://www.bsg.bund.de/SharedDocs/Entscheidungen/DE/2021/2021_03_23_B_08_SO_02_20_R.html, Abruf
  // 05.12.2026), deshalb nicht „nein“. Der Betrag der Karte ist ohne das Wohngeld gerechnet und kann kleiner sein als das Wohngeld:
  // höchstens „möglich“, Hinweis vorn (Verkaufsreife-Prüfung Pflege 05.12.2026, Rechnen Fund 1: Rente 1.100 €, Miete 480 €, Wohngeld läuft
  // -> bisher „wahrscheinlich ca. 80 €“ ohne Hinweis). Nicht bei „vorrang“ (dort steht schon, dass Wohngeld vorgeht, und kein Betrag).
  function wgBezugAnwenden(h, karten) {
    if (!h.bezug.wohngeld) return;
    karten.forEach((r) => {
      if (!r || (r.level !== 'ja' && r.level !== 'vielleicht') || r.hl === 'vorrang' || r.tx.some((t) => t[0] === 'weg.wgBezug')) return;
      if (r.level === 'ja') { r.level = 'vielleicht'; if (r.hl === 'ja') r.hl = 'vielleicht'; }
      r.tx = [['weg.wgBezug']].concat(r.tx);
    });
  }
  // Kinderzuschlag läuft schon (Karte Kinderzuschlag „schon vorhanden“, wegeAnwenden greift dann nicht; offener Einzelpunkt der
  // Verkaufsreife-Prüfung Pflege 05.12.2026): Kinderzuschlag gibt es nur, wenn er mit Wohngeld die Hilfebedürftigkeit vermeidet (§ 6a Abs. 1
  // Nr. 3 BKGG; Ausnahme bis 100 € nur ohne Antrag auf Grundsicherungsgeld, Abs. 1a Nr. 3). Er ist für sechs Monate fest bewilligt (Abs. 7).
  // Reicht das Geld trotzdem nicht, kann Grundsicherungsgeld in Frage kommen; der Kinderzuschlag zählt dann als Einkommen des Kindes
  // (§ 11 Abs. 1 Satz 4 SGB II). Die Karte rechnet ohne ihn (wegA nimmt nur Leistungen, die noch nicht laufen): höchstens „möglich“,
  // Hinweis vorn, Betrag bleibt als obere Grenze stehen (Muster wie wgBezugAnwenden). Quellen: https://www.gesetze-im-internet.de/bkgg_1996/__6a.html,
  // https://www.gesetze-im-internet.de/sgb_2/__11.html, https://www.gesetze-im-internet.de/sgb_2/__12a.html (Abruf 05.12.2026)
  function kizBezugAnwenden(h, gg, basis, wgKarte, hK) {
    if (!h.bezug.kiz || !gg || (gg.level !== 'ja' && gg.level !== 'vielleicht') || gg.hl === 'vorrang' || gg.tx.some((t) => t[0] === 'weg.kizBezug')) return;
    // Unabhängige Prüfung PR #300, Punkt 3 und Nachprüfung: Kinderzuschlag gibt es nur, wenn er ZUSAMMEN mit Wohngeld die Hilfebedürftigkeit
    // vermeidet (§ 6a Abs. 1 Nr. 3 BKGG). Vom geschätzten Betrag der Grundrechnung werden deshalb abgezogen: höchstmöglicher Kinderzuschlag
    // (Höchstbetrag × Kinder, § 6a Abs. 2 BKGG) und, wenn Wohngeld nicht schon läuft, die untere Wohngeld-Schätzung der Karte. Bleibt mehr als
    // 100 €, reicht das Geld auch mit beidem nicht: „wahrscheinlich“ bleibt. Sonst höchstens „möglich“, ebenso wenn die Rechnung ohne den
    // laufenden Kinderzuschlag „Wohngeld und Kinderzuschlag gehen vor“ ergäbe. Der Hinweis rät, den Antrag bald zu stellen: Grundsicherungsgeld
    // gibt es erst ab dem Antragsmonat (§ 37 Abs. 2 SGB II). Quellen: gesetze-im-internet.de/bkgg_1996/__6a.html, sgb_2/__37.html, Abruf 05.12.2026.
    const betragVon = (r, re) => { const x = r && (r.level === 'ja' || r.level === 'vielleicht') && r.tx.find((t) => re.test(t[0])); return x ? x[1].a.eur : 0; };
    const betrag = betragVon(basis || gg, /^schaetz\.(eins|spanne|mind)$/);
    const wgLo = h.bezug.wohngeld ? 0 : betragVon(wgKarte, /^schaetz\.(eins|spanne|mind)$/);
    const rest = betrag - kizMax(h.heute) * Math.max(1, h.children || 0) - wgLo;
    const vorrang = !!hK && grundsicherungsgeld(Object.assign({}, hK, { bezug: Object.assign({}, hK.bezug, { kiz: false }) })).hl === 'vorrang';
    if (gg.level === 'ja' && (!(rest > R.kiz.restSicher) || vorrang)) { gg.level = 'vielleicht'; if (gg.hl === 'ja') gg.hl = 'vielleicht'; }
    gg.tx = [['weg.kizBezug']].concat(gg.tx);
  }


  // Dauerhaft im Pflegeheim (pflegeHeim, Frage zurzeit nur in SoLo Pflege & Rente; Rechnen Fund 7): Grundsicherung, Hilfe zum Lebensunterhalt
  // und Wohngeld sind mit der Miete einer Wohnung gerechnet. Im Heim gilt anderes: notwendiger Lebensunterhalt in Einrichtungen (§ 27b Abs. 1
  // SGB XII: Regelbedarfsstufe 3, Unterkunft nach § 42 Nr. 4 Buchst. b), Wohngeld mit dem Höchstbetrag statt der Miete (§ 3 Abs. 1 Satz 2
  // Nr. 3, § 9 Abs. 3 Nr. 3 WoGG). Ob die Person allein lebt oder eine Person eines Paars im Heim ist, weiß die App nicht: höchstens
  // „möglich“, ohne Betrag, Hinweis vorn. https://www.gesetze-im-internet.de/sgb_12/__27b.html, https://www.gesetze-im-internet.de/wogg/__3.html,
  // __9.html, Abruf 05.12.2026
  function heimAnwenden(h, results) {
    if (!h.pflegeHeim) return;
    results.forEach((r) => {
      const key = { gsa: 'gsa.pflegeheim', hlu: 'gsa.pflegeheim', wohngeld: 'wohngeld.pflegeheim' }[r.id];
      if (!key || (r.level !== 'ja' && r.level !== 'vielleicht')) return;
      if (r.level === 'ja') { r.level = 'vielleicht'; if (r.hl === 'ja') r.hl = 'vielleicht'; }
      r.tx = [[key]].concat(r.tx.filter((t) => !/^(schaetz\.|bedarf|zuk\.betrag|kdu\.angemessen|wohngeld\.verzicht)/.test(t[0])));
    });
  }
  // Summe der Schätzungen eines Wegs (nur Karten mit Betrag; fehlt einer, gilt „mindestens“)
  function wegSpanne(rs) {
    let lo = 0, hi = 0, mind = false, irgend = false;
    rs.forEach((r) => {
      const s = r && r.tx.find((t) => /^schaetz\.(eins|spanne|bis|mind)$/.test(t[0]));
      if (!s) { mind = true; return; }
      irgend = true;
      if (s[0] === 'schaetz.eins') { lo += s[1].a.eur; hi += s[1].a.eur; } else if (s[0] === 'schaetz.spanne') { lo += s[1].a.eur; hi += s[1].b.eur; } else if (s[0] === 'schaetz.bis') { hi += s[1].b.eur; mind = true; } else { lo += s[1].a.eur; hi += s[1].a.eur; mind = true; }
    });
    return irgend ? { lo: eur(lo), hi: eur(hi), mind } : null;
  }
  // Nur für die ANZEIGE des Checks (varFilter in scripts/build.js), nie für Rechenweg-Vergleiche, Mehrarbeit oder Tests der Regeln: Alleinerziehend und Unterhalt nicht
  // beantwortet. Unterhalt und Unterhaltsvorschuss sind Einkommen (§ 11 Abs. 1 Satz 1 SGB II, § 6a Abs. 3 BKGG, § 14 Abs. 2 Nr. 19 und 21 WoGG) und senken den Betrag;
  // gerechnet ist ohne. Also höchstens: „bis etwa“ statt eines festen Betrags (die offene Frage steht auf der Karte Unterhaltsvorschuss). Test [unterhalt-bis]
  function hoechstens(out) {
    if (!out || !out.h || !out.h.unterhaltOffen) return out;
    const results = out.results.map((r) => {
      if (['ggeld', 'kiz', 'wohngeld'].indexOf(r.id) < 0 || !r.tx.some((t) => /^schaetz\.(eins|spanne)$/.test(t[0]))) return r;
      return Object.assign({}, r, { tx: r.tx.map((t) => (t[0] === 'schaetz.eins' ? ['schaetz.bis', { b: t[1].a }] : t[0] === 'schaetz.spanne' ? ['schaetz.bis', { b: t[1].b }] : t)) });
    });
    const karte = (id) => results.find((r) => r.id === id), w = out.wege, b = w && karte(w.b[0]);
    // Summe eines Wegs nur, wenn jede Karte einen Betrag hat: sonst ist sie keine Obergrenze (Prüfer #470: „mindestens 550 €“ wurde „bis 550 €“, mit Antwort 790 €).
    // ohneSumme: Kopfsatz „Am meisten bringt dir …“ dann weglassen, sonst stünde dort eine kleinere Leistung
    const summe = (alt, rs) => (alt && rs.every((r) => r && r.tx.some((t) => /^schaetz\.(eins|spanne|bis)$/.test(t[0]))) ? wegSpanne(rs) : null);
    const wege = w && Object.assign({}, w, { aBetrag: summe(w.aBetrag, w.a.map(karte)), bBetrag: summe(w.bBetrag, [b]) });
    if (wege) wege.ohneSumme = (w.lage !== 'bUeblich' && !!w.aBetrag && !wege.aBetrag) || (w.lage !== 'aVor' && !!w.bBetrag && !wege.bBetrag);
    return Object.assign({}, out, { results, wege });
  }
  function evaluateKern(inp) {
    const h = derive(inp);
    const kg = kindergeld(h);
    const a1 = alg1(h), krg = krankengeld(h), eg = elterngeld(h);
    const zk = zukunft(inp, h, a1, krg, eg);
    let wg = wohngeld(h);
    const wgBasis = wg;
    let kz = kinderzuschlag(h);
    // Seit 1.7.2026: Unterkunftskosten über dem Eineinhalbfachen der angemessenen Grenze werden auch im ersten Jahr nicht anerkannt
    // (§ 22 Abs. 1 Satz 6 SGB II, https://www.gesetze-im-internet.de/sgb_2/__22.html; § 35 Abs. 1 Satz 7 SGB XII, https://www.buzer.de/35_SGB_XII.htm;
    // Abruf 24.11.2026; Befund Fable 16). Orientierung: 1,5 × (Wohngeld-Höchstbetrag + 10 %) plus Heizkostenkomponente (Heizung nicht gedeckelt).
    // Mit Kindern kann das Amt im ersten Jahr im Einzelfall mehr anerkennen (Satz 7): Betrag dann eher zu niedrig, nie zu hoch.
    const kdu15 = h.stufe && !h.eigentum && !h.wohnform ? wgCap(h.stufe, h.persons) * 1.1 * 1.5 + wgHeiz(h.persons) : null;
    const hK = kdu15 && h.miete > kdu15 ? Object.assign({}, h, { miete: kdu15 }) : h;
    let gg = grundsicherungsgeld(hK);
    const ggBasis = gg;
    const lagen = [gg.lage];
    if (zk) { wg = mitZukunft(wg, wohngeld(zk.h), zk); kz = mitZukunft(kz, kinderzuschlag(zk.h), zk); const ggZ = grundsicherungsgeld(zk.h); lagen.push(ggZ.lage); gg = mitZukunft(gg, ggZ, zk); }
    const kdu = kduGrenze(h);
    if (kdu && h.miete > kdu) { const ggK = grundsicherungsgeld(Object.assign({}, h, { miete: kdu })); lagen.push(ggK.lage); gg = mitKdu(gg, ggK, kdu); }
    let gsa = grundsicherungAlter(hK);
    let hlu = hilfeLebensunterhalt(hK, gsa);
    const lagenR = [gsa.lage];
    if (kdu && h.miete > kdu) {
      const hKdu = Object.assign({}, h, { miete: kdu }), gsaK = grundsicherungAlter(hKdu);
      lagenR.push(gsaK.lage); hlu = mitKdu(hlu, hilfeLebensunterhalt(hKdu, gsaK), kdu); gsa = mitKdu(gsa, gsaK, kdu);
    }
    // Bildung und Teilhabe gibt es auf beiden Wegen (§ 6b BKGG, § 28 SGB II): Einstufung vor dem Kappen bei unklarem Weg
    // Fehlt eine Angabe (z. B. Vermögen), steht die auslösende Karte am Ende nur auf „möglich“ (angabeFehlt). Dann darf die Folgekarte nicht
    // „bekommst du“ zusagen (Fund 18.12.2026, Fehlerart „Folgekarte sagt mehr zu als ihre Grundlage“, Test [folgekarte]).
    const offen = (r) => (r && angabeFehlt(h)(r) !== r ? Object.assign({}, r, { level: 'vielleicht' }) : r);
    const but = bildungTeilhabe(h, offen(wg), offen(kz), offen(gg), offen(hlu));
    const wege = h.ohneWege ? null : wegeAnwenden(h, wg, kz, gg, gsa, lagen, lagenR);
    wgBezugAnwenden(h, [gg, gsa, hlu]);
    kizBezugAnwenden(h, gg, ggBasis, wgBasis, hK);
    const uvg = unterhaltsvorschuss(h, gg);
    const baf = bafoeg(h);
    const pf = pflege(h);
    const hzp = hilfeZurPflege(h), blh = blindenhilfe(h);
    const babK = bab(h);
    const results = [kg, wg, kz, gg, but, uvg, gsa, hlu, baf, pf,
      a1, krg, eg, mutterschaftsgeld(h), kinderkrankengeld(h), hzp, landespflegegeld(h), asylbewerber(h), kindergeldBeh(h), erwerbsminderungsrente(h), schwerbRente(h), eingliederungshilfe(h), pauschbetrag(h), ausweis(h), blindengeld(h), blh,
      pflegeplus(h), budgetArbeit(h), rundfunk(h, offen(gg), offen(gsa), { hzp, blh, baf, bab: babK, hlu: offen(hlu) }), zuzahlung(h), babK, wbs(h)].map(angabeFehlt(h)).map((x, i) => ({ ...x, name: NAMES[x.id], order: i, steps: x.id === 'krankengeld' && h.heute >= 2027 ? { ...STEPS.krankengeld, tip: 's.krankengeld.tip27' } : STEPS[x.id], recht: RECHT[x.id] }));
    heimAnwenden(h, results);
    // Beträge der Wege aus den Karten, wie sie angezeigt werden: Ersetzt „Angaben fehlen noch“ eine Karte (angabeFehlt), zählt ihr
    // früherer Betrag nicht mehr (Kopfsatz und Karten dürfen sich nicht widersprechen; UX-Benchmark 1.12.2026, Nr. 2)
    if (wege) {
      const karte = (id) => results.find((r) => r.id === id);
      const bK = karte(wege.b[0]);
      wege.aBetrag = wegSpanne(wege.a.map(karte));
      wege.bBetrag = !bK || bK.hl === 'vorrang' ? null : wegSpanne([bK]);
    }
    uzHinweise(h, results);
    einmalHinweise(h, results);
    kartenHinweise(h, results);
    besondere(h, results);
    folgekarteBut(results);
    // Nebensätze, die „Hilfe zum Lebensunterhalt“ nennen, verweisen auf die eigene Karte, wenn diese „möglich“ oder besser ist
    if (hlu.level === 'ja' || hlu.level === 'vielleicht' || hlu.level === 'na') {
      results.forEach((r) => {
        if (r.id === 'hlu') return;
        const i = r.tx.findIndex((t) => HLU_VERWEIS.indexOf(t[0]) >= 0);
        if (i >= 0) r.tx = r.tx.slice(0, i + 1).concat([['hlu.siehe']], r.tx.slice(i + 1));
      });
    }
    // „Darin sind … Sofortzuschlag“ nur zusammen mit einem Betrag (Vorrang, Wechselmodell u. a. entfernen ihn; Gegenprüfung 25.11.2026, Nr. 5)
    results.forEach((r) => { if (r.id === 'ggeld' && !r.tx.some((t) => /^(schaetz|zuk\.betrag)/.test(t[0]))) r.tx = r.tx.filter((t) => t[0] !== 'ggeld.sofort'); });
    rundfunkKoppeln(h, results);
    const sorted = results.slice().sort((a, b) => ORDER[a.level] - ORDER[b.level] || a.order - b.order);
    const zus = zusammenspiel(h, results);
    // Hinweis zur vorrangigen Leistung vor den allgemeinen Hinweisen (nicht eingerechnet, Verfahren, Stichtag)
    if (zk) { const i = zus.findIndex((z) => ['z.grenzen', 'z.verfahren', 'z.stichtag'].indexOf(z[0]) >= 0); zus.splice(i < 0 ? zus.length : i, 0, ['z.zuk.' + zk.quelle]); }
    return { h, results: sorted, zusammen: zus, grenzen: vermGrenzen(h), wege };
  }

  // Haushaltsgröße für alle Verbraucher außerhalb der Regeln (Ausfüllhilfe, Antragsmappe, Bescheid-Prüfungen, Kontoauszug): genau wie derive
  // („Baby ist da“ zählt als Kind unter 6). Prüfrunde 5 F3, Fehlerart „Haushaltsgröße aus Eingabe statt aus derive“, Test [haushalt-derive].
  function haushaltZahlen(inp) {
    const h = derive(inp || {});
    return { erw: h.adults, kids: h.kids, kidsU6: h.kidsU6, kids14: h.kids14, young: h.young, personen: h.persons, babyDa: h.babyDa || 0 };
  }
  return { haushaltZahlen, rechenwerte, wgFormel, evaluate, hoechstens, egNettoAmtlich, famversGrenze, gilt, pf27, pflegeWerte, kindergeldFuer, kizMax, uvgSatz, gfbFuer, pflegeLeistungen, pflegeFuer, pflegeKombi, nettoLohn, lohnsteuerMonat, bruttoAusNetto, nettoRente, bruttoAusNettoRente, lohnAnnahmen, pfaendung, pfaendFreibetrag, pkonto, RULES: R, WG, limits, wgYmax, wgUeber12, wgEnde, wg27, wgMin, wgVermGrenze, wgMiete, wgCap, wgHeiz, wgHoechst, wgBetrag, roman, sgb2Freibetrag, sgb2Freibetrag2b, kizWohnanteil, haushaltsFreibetrag, derive, NAMES, STEPS, RECHT, ZUST_LAND, zustLand };
})();

if (typeof module !== 'undefined') module.exports = Rules;
