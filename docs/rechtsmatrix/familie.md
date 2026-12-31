# Rechtsmatrix Familienleistungen (Stand 24.11.2026)

Grundlage für künftige Aktualitätsprüfungen. Dauerhafter Regeltest: `test/test-rechtsmatrix-familie.js` mit den Fällen in
`test/rechtsmatrix/familie.json` (130 Fälle: Vollprüfung Claude, Vollprüfung Fable blind, Korrekturfälle). Abrufdatum aller Quellen: 24.11.2026,
wenn nicht anders genannt.

## 1. Rechtsgrundlagen und Beträge

| Leistung | Wert in der App (`src/rules.js`) | Rechtsgrundlage | Quelle |
|---|---|---|---|
| Kindergeld | 259 € je Kind (`R.kindergeld`) | § 66 EStG | gesetze-im-internet.de/estg/__66.html |
| Kindergeld EU-Bürger | erste 3 Monate nur mit inländischen Einkünften; danach nur mit Recht nach § 2 Abs. 2 oder 3 FreizügG/EU, nicht allein zur Arbeitsuche | § 62 Abs. 1a EStG | gesetze-im-internet.de/estg/__62.html |
| Kindergeld Drittstaaten | nur mit bestimmten Titeln (Niederlassungserlaubnis, Erwerbstitel; Ausschlüsse §§ 16b, 16e, 23 Abs. 1, 23a, 25 Abs. 3–5 AufenthG) | § 62 Abs. 2 EStG | wie oben |
| Kinderzuschlag | höchstens 297 € je Kind, ab 1.1.2027 304 € (BT-Drs. 21/9545, abgerufen 28.12.2026); Mindesteinkommen 900 € (Paar) / 600 € (allein); Vermögen 40.000 € + 15.000 € je weitere Person; Einkommen des Kindes mindert zu 45 % | § 6a BKGG | gesetze-im-internet.de/bkgg_1996/__6a.html |
| Kinderzuschlag Mindesteinkommen | Unterhalt für Elternteil und Kind zählt zusammen; reiner Kindesunterhalt nicht; Selbstständige: Betriebseinnahmen vor Ausgaben | DA-KiZ Stand 20.02.2026, C.1 Abs. 2 | arbeitsagentur.de/datei/fw-bkgg_ba023130.pdf |
| Kinderzuschlag Lohn des Kindes | 603 € frei (2027: 633 €) und Freibetrag § 11b Abs. 3 SGB II ohne erste Stufe (30 % 520–1.000 €, 10 % bis 1.200 €) | DA-KiZ C.2.2.1 Abs. 3 Satz 9–11 | wie oben |
| Kinderzuschlag Wechselmodell | nur der Elternteil mit Kindergeld; Kind ggf. anteilig (Tage) | DA-KiZ C.3.1.1 Abs. 2, S. 50 (temporäre BG) | wie oben |
| Kinderzuschlag und UVG | kein Anspruch, wenn zumutbare Anstrengungen unterlassen werden, Einkommen des Kindes geltend zu machen | § 6a Abs. 3 Satz 4 BKGG | wie oben |
| Unterhaltsvorschuss | 227 € / 299 € / 394 € | § 2 UVG i. V. m. Mindestunterhalt | gesetze-im-internet.de/uhvorschg/__2.html |
| UVG ab 12 Jahren | nur ohne SGB-II-Bezug des Kindes oder mit eigenem Einkommen des Elternteils ab 600 €; Kind von 14 bis 17 ist immer 12 oder älter | § 1 Abs. 1a UVG | gesetze-im-internet.de/uhvorschg/__1.html |
| Elterngeld | 65–100 %, 300–1.800 €; ElterngeldPlus halb; Geschwisterbonus 10 %, mind. 75 €; Mehrlingszuschlag 300 € | §§ 2, 2a, 4a BEEG | gesetze-im-internet.de/beeg/ |
| Elterngeld Einkommensgrenze | zu versteuerndes Einkommen über 175.000 € (Paar zusammen) im letzten Jahr vor der Geburt: kein Anspruch. App: Brutto aus Arbeit × 12 > 175.000 € höchstens „möglich“, kein „eher nicht“ (zvE nach § 2 Abs. 5 EStG mit Kinderfreibeträgen u. a. und Vorjahr unbekannt; Gegenprüfung 25.11.2026) | § 1 Abs. 8 BEEG | gesetze-im-internet.de/beeg/__1.html |
| Elterngeld Paare | gleichzeitiges Basiselterngeld nur in 1 der ersten 12 Lebensmonate (Ausnahmen Mehrlinge, Frühgeburt, Behinderung, Geschwisterbonus); Partnerschaftsbonus 2–4 Monate ElterngeldPlus bei 24–32 Wochenstunden | § 4 Abs. 6, § 4b BEEG | gesetze-im-internet.de/beeg/__4.html, __4b.html |
| Elterngeld als Einkommen | Wohngeld u. a.: 300 € frei, ElterngeldPlus 150 €, je Kind der Geburt; Grundsicherungsgeld, Sozialhilfe, Kinderzuschlag, AsylbLG: frei höchstens 300 € und nur bis zum Einkommen vor der Geburt (Elterngeld-Netto), ElterngeldPlus die Hälfte, nicht vervielfacht | § 10 Abs. 1, 3, 4, 5 BEEG | buzer.de/10_BEEG.htm (gesetze-im-internet.de nicht erreichbar) |
| Elterngeld: ElterngeldPlus und Einkommen vor der Geburt unter 300 € (Fable-Nachprüfung Nr. 4) | SGB II/XII, KiZ, AsylbLG: halbiert wird der ganze Betrag nach Satz 2, also min(Elterngeld-Netto vor der Geburt, 300 €) / 2 (z. B. 250 € netto → 147,50 € → 73,75 €). Wortlaut „verringern sich die Beträge nach Satz 2 um die Hälfte“; vorsichtige Lesart. Richtlinien BEEG Nr. 10.5 nicht im Wortlaut abrufbar | § 10 Abs. 5 Satz 2, 3 BEEG | buzer.de/10_BEEG.htm, Abruf 26.11.2026 |
| Elterngeld beim AsylbLG (Fable-Nachprüfung Nr. 5) | Freibetrag nach § 10 Abs. 5 BEEG wie bei SGB II/XII (bis 300 €, Plus die Hälfte, bis Einkommen vor der Geburt); „eher nicht“ erst mit dem höheren möglichen Freibetrag | § 10 Abs. 5 Satz 1 BEEG | buzer.de/10_BEEG.htm, Abruf 26.11.2026 |
| Elterngeld beim BAföG und im Bescheid-Check Wohngeld (Teil `rest`, 24.11.2026) | wie Wohngeld (§ 10 Abs. 1, 3, 4 BEEG); BAföG: § 1 Nr. 2 Buchst. f BAföG-EinkommensV, untere Schätzung mit `egFreiJe.wgHi`; Bescheid-Check Wohngeld: `egFrei` in `erweiterungen/bescheid-wg.js` | https://www.buzer.de/10_BEEG.htm, https://www.buzer.de/14_WoGG.htm, https://www.buzer.de/s1.htm?a=1&g=BAf%C3%B6G-EinkommensV |
| Mutterschaftsgeld | Krankenkasse höchstens 13 €/Tag + Arbeitgeberzuschuss; nicht gesetzlich versichert: BAS einmalig 210 €; mit Arbeitslosengeld oder Krankengeld bzw. als „anderes Mitglied“ (Selbstständige mit Krankengeld-Wahl) in Höhe des Krankengeldes | § 24i SGB V, §§ 19, 20 MuSchG | gesetze-im-internet.de/sgb_5/__24i.html |
| Schutzfristen | 6 Wochen vor, 8 (12) nach der Geburt; nach Fehlgeburt ab 13. Woche 2, ab 17. Woche 6, ab 20. Woche 8 Wochen (verzichtbar) | § 3 MuSchG | gesetze-im-internet.de/muschg_2018/__3.html |
| Bildung und Teilhabe | Schulbedarf 195 € im Jahr, Teilhabe 15 € im Monat (nur unter 18); junge Erwachsene bis 25 nur als Schülerinnen und Schüler ohne Ausbildungsvergütung | § 28 Abs. 1 Satz 2, Abs. 3, Abs. 7 SGB II | gesetze-im-internet.de/sgb_2/__28.html |
| Sofortzuschlag | 25 € im Monat je Kind / jungem Erwachsenen mit Regelbedarfsstufe 3–6, auch wenn der Anspruch nur am Kindergeld scheitert; nicht für Kinder, die ihren Bedarf selbst decken; zusätzlich, kein Bedarf | § 72 SGB II (Fassung ab 1.7.2026) | gesetze-im-internet.de/sgb_2/__72.html |
| Mehrbedarf Alleinerziehende im Wechselmodell | bei etwa hälftiger Betreuung halber Mehrbedarf | § 21 Abs. 3 SGB II; BSG 3.3.2009, B 4 AS 50/07 R | – |
| Familiengeld/Krippengeld Bayern | 250 € / 300 €, Krippengeld bis 100 €, nur für bis 31.12.2024 Geborene bis zum 3. Geburtstag (Hinweis in der App nur mit Kind unter 6 und bis Ende 2027) | Art. 9a BayFamGG (GVBl. 2025 S. 570); Art. 29 Abs. 2 BayKiBiG n. F. (GVBl. 2026 S. 401) | verkuendung-bayern.de |
| Landeserziehungsgeld Sachsen | 150 / 200 / 300 € im Monat (1. / 2. / ab 3. Kind), zwischen 1. und 3. Geburtstag, 5 bis 12 Monate; nur ohne geförderten Kita-/Tagespflegeplatz, höchstens 30 Std./Woche; Einkommensgrenze 24.600 € (Paar) bzw. 21.600 € + 3.140 € je weiteres Kind, nicht ab dem 3. Kind; rückwirkend 1 Monat | §§ 1–4 SächsLErzGG (`R.lerzg`); Informationsblatt Dresden 01/23 | revosax.sachsen.de, Abruf 25.11.2026 |
| Entlastungsbetrag | Steuerklasse II nur ohne weitere volljährige Person im Haushalt (App: bei Verwandten/WG Steuerklasse I) | § 24b Abs. 3 EStG | gesetze-im-internet.de/estg/__24b.html |

## 2. Konstellationen mit Soll-Ergebnis (Auswahl; vollständig in `test/rechtsmatrix/familie.json`)

| Konstellation | Soll | Rechtsgrundlage |
|---|---|---|
| Alleinerziehend, Kind 14–17, Haken „12 oder älter“ nicht gesetzt, Elternteil unter 600 € | UVG „möglich“ (Hinweis 600 €), Grundsicherungsgeld ohne UVG gerechnet | § 1 Abs. 1a UVG |
| Paar, 2 Kinder (0–5, 6–13), kein Einkommen, Miete 900 | Grundsicherungsgeld etwa 2.190 € (2.141 + 2 × 25 €) | §§ 20–22, 72 SGB II |
| AE, Baby da + Geschwister, Elterngeld 375 € ohne Einkommen vor der Geburt | kein Elterngeld-Freibetrag beim Grundsicherungsgeld; etwa 1.370 € | § 10 Abs. 5 BEEG |
| Elterngeld 200 € (sicher ElterngeldPlus) | Wohngeld: 150 € frei; Grundsicherungsgeld: 150 € frei (Einkommen vor der Geburt ergibt sich aus dem Betrag über 150 €) | § 10 Abs. 3, 5 BEEG |
| Elterngeld 600 €, Basis oder Plus unbekannt | Grundsicherungsgeld/KiZ vorsichtig 150 € frei, für „eher nicht“ und KiZ-Obergrenze 300 € | § 10 Abs. 5 BEEG |
| Frage „Bekommst du Basiselterngeld oder ElterngeldPlus?“ (je Person, nur mit Elterngeld als Einkommen; seit 25.11.2026) | Basiselterngeld: genau 300 € frei, ElterngeldPlus: genau 150 € (Wohngeld/BAföG je Kind der Geburt vervielfacht; Grundsicherungsgeld, Sozialhilfe, KiZ höchstens bis zum Einkommen vor der Geburt, nicht vervielfacht); „Weiß ich nicht“: Spanne wie oben. Die Angabe geht vor, auch bei ungewöhnlichem Betrag | § 10 Abs. 1, 3, 4, 5 BEEG (gesetze-im-internet.de/beeg/__10.html, Abruf 25.11.2026) |
| egz-03: AE, Baby da, Elterngeld 936 € Basis, Netto vor der Geburt 1.500 € | Grundsicherungsgeld 982,68 € (1.822,68 − (936 − 300 − 30 + 259) + 25) | § 10 Abs. 5 BEEG, § 11b SGB II |
| egz-04/05: wie egz-03, 468 € ElterngeldPlus bzw. „weiß nicht“ | 1.300,68 € (150 € frei) | § 10 Abs. 3, 5 BEEG |
| egz-06: 468 € mit Angabe Basiselterngeld | 1.450,68 € (300 € frei) | § 10 Abs. 5 BEEG |
| Paar 25.000 € brutto im Monat, Baby kommt | Elterngeld höchstens „möglich“, Grenze vorn | § 1 Abs. 8 BEEG |
| Paar 16.000 € brutto im Monat | Elterngeld höchstens „möglich“, Grenze vorn | § 1 Abs. 8 BEEG |
| Selbstständige Schwangere | Mutterschaftsgeld „möglich“, Text ohne Arbeitgeber | § 24i Abs. 1, 2 SGB V |
| Krankengeld, Baby bald | Mutterschaftsgeld „wahrscheinlich“ | § 24i Abs. 1, 2 SGB V |
| EU-Bürgerin ohne Arbeit, unter 5 Jahren, Kind | Kindergeld „möglich“, Hinweis Freizügigkeit | § 62 Abs. 1a EStG |
| Bayern, nur Kinder ab 6 | kein Familiengeld-Hinweis | BayFamGG |
| Nur junge Erwachsene, Schülerjob, Haushalt mit Grundsicherungsgeld | Bildung und Teilhabe „möglich“ (nur Schule, kein Studium) | § 28 Abs. 1 Satz 2 SGB II |
| Nur junge Erwachsene in betrieblicher Ausbildung | Bildung und Teilhabe „eher nicht“ | § 28 Abs. 1 Satz 2 SGB II |
| Wechselmodell | Grundsicherungsgeld und KiZ höchstens „möglich“, Betrag „bis“ | BSG B 4 AS 50/07 R; DA-KiZ C.3.1.1 |
| Selbstständige AE, Gewinn 400 € | KiZ „möglich“ (Einnahmen vor Ausgaben) | DA-KiZ C.1 Abs. 2 |
| AE, Kind 19 in Ausbildung, 900 € Vergütung | KiZ etwa 215 € (603 € + 114 € frei) | DA-KiZ C.2.2.1 |
| Baby ist da, kein Kind gezählt | Kindergeld „wahrscheinlich“, Baby zählt als Kind unter 6 | §§ 62, 63 EStG |
| Volljähriges Kind mit Behinderung (vor 25), sonst keine Kinder | Kindergeld-Karte verweist auf Karte „erwachsene Kinder mit Behinderung“ | § 32 Abs. 4 Satz 1 Nr. 3 EStG |
| AE 63 Jahre, Lohn und Rente (auch Minijob neben Rente), Kind 8 (vr-01, vr-02) | KiZ „möglich“ mit Hinweis vorgezogene Altersrente (wie Hilfe zum Lebensunterhalt) | § 7 Abs. 4 Satz 1 SGB II; DA-KiZ D.2 Abs. 1 Satz 5 |
| AE 45 Jahre, Lohn und Rente (vr-03) / 63 Jahre nur Lohn (vr-04) | kein Hinweis auf Altersrente | §§ 36 ff. SGB VI (Altersrente frühestens ab 60/63) |
| Azubi unter 25, Lohn 437 € brutto / 328 € netto, daneben Rente (test-paar-einkommen.js) | Freibetrag für Arbeit höchstens 328 € (Netto aus Arbeit), kein Übertrag auf Rente | FW BA §§ 11-11b Rz. 11.153, 11.155 (Stand 24.10.2024) |
| Zwillinge, Elterngeld 500 €, Art unbekannt | sicher ElterngeldPlus (Basis mindestens 600 €): SGB-Freibetrag 150 €, Wohngeld 300 € | §§ 2 Abs. 4, 2a Abs. 4, 4a Abs. 2, 10 BEEG |
| Paar, 2 Kinder, Arbeitslosengeld 1.270 € + Werkstattlohn 150 € (vp-01) | Kinderzuschlag etwa 310 €: die Versicherungspauschale (30 €) der Person mit Werkstattlohn mindert deren Werkstattlohn (zählt wie Arbeit zu 45 %), nicht das Arbeitslosengeld (zählt voll); bis 01.12.2026 rund 15 € zu hoch | § 6a Abs. 6 BKGG; § 11b Abs. 1 Satz 1 Nr. 3 SGB II, § 6 Abs. 1 Nr. 1 GrusiGV |

## 3. Zu beobachten (noch nicht geltend, nicht eingebaut)

| Punkt | Stand 24.11.2026 | Folge |
|---|---|---|
| Kindergeld 267 € ab 2027 (BT-Drs. 21/8235) | nicht verkündet | mit UVG (Mindestunterhalt − Kindergeld) und KiZ-Höchstbetrag zusammen umstellen |
| Sofortzuschlag 2027 (§ 72 SGB II, § 6a BKGG) | Streichung aus dem Haushaltsbegleitgesetz 2027 herausgenommen, Gesetz nicht verkündet | nach Verkündung bestätigen |
| Sächsisches Landeserziehungsgeld | geltendes Landesrecht (SächsLErzGG, Fassung ab 1.1.2019; keine Aufhebung gefunden, auch nicht im Haushaltsbegleitgesetz 2025/2026; Abruf revosax.sachsen.de 25.11.2026) | seit 25.11.2026 Hinweis auf der Kindergeld-Karte (Sachsen; ohne Bundesland „falls du in Sachsen wohnst“), Tests LERZG-01 bis -05 in test/rechtsmatrix/pflege.json |
| Bayern: 100-€-Kita-Zuschuss | geht ab 1.1.2027 im Qualitätsbonus auf | nicht als Elternleistung nennen |
