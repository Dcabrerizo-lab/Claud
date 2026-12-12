# Wohnberechtigungsschein: Einkommensgrenzen der Länder

Geprüft am 14.11.2026 an amtlichen Quellen (Gesetz, Verordnung, Erlass, Ministerium, Amtsblatt, zuständige Stadt).
Werte in `src/rules.js` (`wbsBund`, `wbs` für Bayern, `wbsLand`), Tests `test/test-faelle.js` (Marken `wbs-land`, `wbs-land-grenze`).

Die Grenzen gelten für das **Gesamteinkommen** im Jahr (§§ 20–24 WoFG bzw. Landesrecht): Bruttoeinnahmen minus Werbungskosten,
minus je 10 % für Steuern, Kranken-/Pflege- und Rentenversicherung (wenn gezahlt), minus Freibeträge (z. B. 4.500 € bei GdB 100,
2.100 € bei GdB unter 80 mit Pflegegrad, 4.000 € junge Ehepaare) und gezahlter Unterhalt.

**So rechnet SoLo:** Das Brutto ist nie kleiner als das Gesamteinkommen. Liegt das Brutto unter der Landesgrenze, ist der WBS
„wahrscheinlich“. Darüber „möglich“ (das Amt zieht die Pauschalen und Freibeträge ab). „Eher nicht“ nur, wenn das Einkommen auch nach
30 % Abzug, Freibeträgen und gezahltem Unterhalt über der höchsten Stufe des Landes liegt, mit 5 % Reserve. Länder ohne belegte
höchste Stufe bekommen nie „eher nicht“.

| Land | allein | 2 Personen | je weitere Person | je Kind | höhere Stufe | Stand | Quelle |
|---|---|---|---|---|---|---|---|
| Bund (§ 9 Abs. 2 WoFG) | 12.000 | 18.000 | 4.100 | 500 | – | – | [gesetze-im-internet.de](https://www.gesetze-im-internet.de/wofg/__9.html) |
| Baden-Württemberg | 60.350 | 60.350 | 9.000 (ab 3. Person) | – | – | 1.12.2025 | [Erlass MLW, Anlage Einkommensgrenzen](https://mlw.baden-wuerttemberg.de/fileadmin/redaktion/m-mlw/intern/Dateien/03_Bauen-Wohnen/Wohnungsbau/Wohnraumfoerderung/2025_12_VwV-Wohnungsbau_BW_2022_Anlage_zum_Erlass_vom_01.12.2025_ge.pdf) (Bezugsgröße 71.000 € − 15 %) |
| Bayern | 17.500 | 27.500 | 5.000 | 1.300 | bis 28.300 / 43.200 / 10.700 / 3.200 (Art. 11 BayWoFG, Gemeindeverordnung) | 1.8.2024 | [Art. 4 BayWoBindG](https://www.gesetze-bayern.de/Content/Document/BayWoBindG-4) |
| Berlin | 16.800 | 25.200 | 5.740 | 700 | WBS 160 (Bund +60 %, neue Sozialwohnungen ab Programmjahr 2015; seit 12.12.2026 in der Liste), WBS 180, WBS 220 (Bund +120 %) | 2026 | [berlin.de Mietratgeber](https://www.berlin.de/sen/wohnen/wissen-fuer-mieter/berliner-mietratgeber/wohnberechtigungsschein/) (WBS 140 = Bund +40 %) |
| Brandenburg | 18.500 | 26.000 | 5.800 | 2.000 | – | 1.1.2024 | [§ 22 BbgWoFG](https://bravors.brandenburg.de/gesetze/bbgwofg), [Amtsblatt 28/2023](https://bravors.brandenburg.de/fm/76/Amtsblatt%2028_23.pdf) |
| Bremen | 13.200 | 19.800 | 4.510 | 550 | eingeschränkt bis Bund +60 % | 2026 | [Senatorin für Bau, Erläuterungen zum Antrag](https://bau.bremen.de/sixcms/media.php/13/05.%20Erl%C3%A4uterungen%20zum%20Antrag_Stand%20Juli%202023.pdf) (Bund +10 %) |
| Hamburg | 19.200 | 28.800 | 6.560 | 1.600 | 2. Förderweg +100 %, 3. Förderweg +140 % | 2026 | [hamburg.de Sozialwohnungen](https://www.hamburg.de/politik-und-verwaltung/behoerden/behoerde-fuer-stadtentwicklung-und-wohnen/themen/wohnen/wohnfoerderung/sozialwohnungen-377576) („je weitere Person rund 8.100 €“ = 6.560 + 1.600), [IFB Hamburg, Einkommensvoraussetzungen](https://ifbhh.de/api/services/document/754) (§ 8 Abs. 2 HmbWoFG: 12.000 / 18.000 / 4.100 €, **1.000 € je Kind**; 2 Erw. + 1 Ki. 23.100 €), 1. Förderweg +60 %. Abruf 12.12.2026; bis dahin rechnete SoLo je Kind 800 € (Bundeswert 500 × 1,6). |
| Hessen | 20.146 | 30.565 | 6.948 | 924 | – | 1.1.2026 | [Hessisches Wirtschaftsministerium](https://wirtschaft.hessen.de/wohnen-und-bauen/sozialer-wohnungsbau/fehlbelegungsabgabe) |
| Mecklenburg-Vorpommern | 25.800 | 38.700 | 8.800 | 1.500 | 2. Förderweg 27.000 / 40.500 / 9.200 | 7/2026 | [Hansestadt Rostock, Infoblatt](https://rathaus.rostock.de/media/rostock_01.a.4984.de/datei/Informationsblatt%20zum%20Wohnberechtigungsschein.pdf) (Einkommensgrenzenverordnung MV) |
| Niedersachsen | 21.250 | 28.750 | 3.750 | 3.750 | – | 1.3.2025 | [§ 3 NWoFG](https://voris.wolterskluwer-online.de/browse/document/2bfb74ce-61e3-362f-a037-844e39a67302) |
| Nordrhein-Westfalen | 23.540 | 28.350 | 6.530 | 860 | Gruppe B +40 % | 1.1.2025 | [Einkommenserlass Wohnen](https://recht.nrw.de/system/files/pdf/state-law-ministerial-gazette/2025/10/17/943c91/2025-10-01-eewo-nrw-einkommenserlass-wohnen-nordrh.pdf), [MB.NRW 2026 Nr. 82](https://recht.nrw.de/system/files/pdf/announcement/2026/03/31/2865ea/mb-nrw-2026-nr-82.pdf) |
| Rheinland-Pfalz | 19.998,91 | 28.665,10 | 6.666,31 | 1.333,25 | „speziell“ +60 % | 1.1.2026 | [Bekanntmachung FM 12.12.2025](https://mkbwk.rlp.de/fileadmin/07/Bilder/Themen/Bauen_und_Wohnen/Wohnraumfoerderung/Landeswohnraumfoerderungsgesetz/Einkommensgrenze_ab_2026.pdf), Summe auf volle 100 € aufgerundet |
| Saarland | 19.600 | 30.000 | 7.900 | 1.400 | – | 06/2026 | § 9 Abs. 2 Nr. 1 WoFG SL, Werte **laut Förderbank SIKB 06/2026** (nicht aus dem Gesetzestext): [SIKB, Merkblatt Mietwohnungsbau – Kredit (06/2026)](https://www.sikb.de/sites/default/files/SIKB/Merkbl%C3%A4tter/Mietwohnungsbau_Kredit_2026_06.pdf) und [SIKB, Merkblatt Besondere Wohnformen – Zuschuss (06/2026)](https://www.sikb.de/sites/default/files/SIKB/Merkbl%C3%A4tter/Besondere_Wohnformen_Zuschuss_2026_06.pdf), Abruf 12.12.2026 (ältere Merkblätter 04/2025, 08/2024: 19.500 / 29.900 / 7.800 / 1.300). **Nur mittelbar belegt:** Gesetzeswortlaut bzw. Bekanntmachung der Fortschreibung nicht abrufbar; die Werte gibt die Förderbank des Landes wieder. Bis 12.12.2026 nutzte SoLo die Bundeswerte. Keine belegte höhere Stufe: nie „eher nicht“. |
| Sachsen | 20.520 | 30.780 | 7.011 | 855 | zweite Einkommensgrenze (§ 2): 23.640 / 35.460 / 8.077 / 985 (seit 12.12.2026 in der App, Schwelle für „eher nicht“) | 1.1.2026 | [SächsEinkGrenzVO vom 2.12.2025, revosax](https://revosax.sachsen.de/vorschrift_gesamt/21430/49103.html) (Abruf 12.12.2026), [Landeshauptstadt Dresden](https://www.dresden.de/de/rathaus/aktuelles/pressemitteilungen/12/pm_055.php) |
| Sachsen-Anhalt | 12.000 | 18.000 | 4.100 | 500 | Landesprogramme +20 % | 2026 | [Bürgerservice Sachsen-Anhalt](https://buerger.sachsen-anhalt.de/detail?areaId=9712977&infotype=0&pstId=183733), [Merkblatt Halle](https://konservatorium.halle.de/Publications/777/merkblatt_-_einkommensgrenzen_f_r_wohnberechtigung.pdf) |
| Schleswig-Holstein | 23.000 | 32.000 | 6.925,68 | 831,08 | 2. Förderweg +20 %, 3. +40 % | 6.1.2026 | [Anlage 1 Einkommensgrenzen 2026](https://transparenz.schleswig-holstein.de/dataset/cc6f7aed-dd80-444d-94b4-468fe9d64ece/resource/8e11315d-a9a5-4e59-9ffb-fb55ed29d57b/download/anl.-1_einkommensgrenzen_2026.pdf) (Werte wie [Anlage Dynamisierungserlass 2025](https://transparenz.schleswig-holstein.de/dataset/f5e2b805-a3e7-4fe5-8b2e-5280bd1fbd18/resource/ba4468c3-3264-494b-ac86-e4860294c759/download/anlage-zum-dynamisierungserlass-2025.pdf) (19.945,94 + 3.000 bzw. 29.918,91 + 2.000, aufgerundet; SoLo rechnet die Tabelle exakt nach)) |
| Thüringen | 14.400 | 21.600 | 5.000 | 1.000 | Richtlinie bis +40 % (laut Stadt Jena) | 2026 | [Thüringer Formularservice, Erläuterungen Einkommenserklärung](https://thformular.thueringen.de/thueform/cfs/eject/pdf/101.pdf?MANDANTID=18&FORMUID=THUERBAU-008-TH-FL) (§ 10 ThürWoFG); Prüfung 12.12.2026: Formular nennt +20 % nur für ThürModR/ISSP 2018–2020, [Stadt Jena, Merkblatt WBS 06/2025](https://service.jena.de/system/files/2025-06/Merkblatt.pdf) wendet +40 % an (20.160 / 30.240 / 7.000 / 1.400). SoLo bleibt bei +40 % als höchster Stufe: vorsichtige Seite, weil sie nur die Schwelle für „eher nicht“ setzt. |

Alle Beträge in Euro im Jahr. Stufengrenzen (Faktor × Landesgrenze) rundet SoLo vor dem Vergleich auf Cent (sonst 19.200 × 2,4 / 1,6 = 28.799,999… €; Fallbibliothek F706, 12.12.2026). Angezeigt wird die Stufengrenze auf volle Euro abgerundet, nie höher als amtlich (bis 12.12.2026 auf 10 € gerundet, z. B. 32.960 statt 32.956 €). Fortschreibung: BB 1.1.2028, HE 1.1.2029, SH alle 2 Jahre (nächste 1.1.2027), NW, RP und SN durch
Bekanntmachung. Bei der Jahresprüfung zum 1.12. diese Tabelle neu prüfen.

## Stufen (seit Version 1.2.0 in der App)

Die App nennt in diesen Ländern alle Stufen mit Grenze und sagt, welche das Bruttoeinkommen voraussichtlich erreicht
(sonst: welche nach den Abzügen des Amts reichen kann). Werte in `src/rules.js` (`wbsStufen`), Test `wbs-stufen`.

| Land | Stufen (Faktor auf die Landesgrenze) |
|---|---|
| Berlin | WBS 140 (1), WBS 160 (160/140), WBS 180 (180/140), WBS 220 (220/140) |
| Bremen | uneingeschränkt (1), eingeschränkt (160/110) |
| Hamburg | 1. Förderweg (1), 2. Förderweg (200/160), 3. Förderweg (240/160) |
| Mecklenburg-Vorpommern | 1. Förderweg, 2. Förderweg (27.000 / 40.500 / 9.200 €) |
| Nordrhein-Westfalen | Einkommensgruppe A (1), B (1,4) |
| Rheinland-Pfalz | allgemein (1), „speziell“ (1,6) |
| Schleswig-Holstein | 1. Förderweg (1), 2. (1,2), 3. (1,4) |
| Sachsen | erste Einkommensgrenze (§ 1), zweite Einkommensgrenze (§ 2: 23.640 / 35.460 / 8.077 / 985 €) |
| Sachsen-Anhalt | allgemein (1), Landesprogramme (1,2) |
| Thüringen | allgemein (1), Förderrichtlinie (1,4) |

Wer eine niedrigere Stufe erfüllt, kommt auch an Wohnungen der höheren Stufen. Bayern: allgemeine Grenze und höhere Grenzen in
Gebieten mit erhöhtem Wohnungsbedarf (Art. 11 BayWoFG), schon bisher in der App.
