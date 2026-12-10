# Zuständige Stellen bundesweit (Portalverbund)

Stand: 1.12.2026. Ziel: Für jede Gemeinde die zuständige Stelle mit Anschrift offline – nicht nur in Bayern.

## Quellen und Nutzungsrechte

| Quelle | Inhalt | Nutzung offline erlaubt? | Beleg |
|---|---|---|---|
| **Portalverbund Online-Gateway (PVOG)**, FITKO / Dataport, Suchdienst-API `https://pvog.fitko.net/suchdienst/api` | Leistungen je Gemeinde (LeiKa-Schlüssel) mit zuständigen Organisationseinheiten, deren Haus- und Postanschrift und Website. Gefüllt von den Redaktionssystemen von Bund und Ländern (in Bayern: BayernPortal) | **Ja.** Die Suchdienst-Schnittstellen sind „ohne Zugangsbeschränkung für alle“ (PVOG-FAQ) und „ohne Authentifizierung öffentlich“ (Doku Suchdienst). Es gibt keine eigenen Nutzungsbedingungen. Damit gilt § 4 Abs. 1 Datennutzungsgesetz: öffentlich bereitgestellte Daten öffentlicher Stellen dürfen „für jeden kommerziellen oder nichtkommerziellen Zweck“ genutzt werden (§ 2 Abs. 1 Nr. 3 DNG). Die Lizenz der API-Beschreibung (CC BY-SA 4.0) betrifft nur die Beschreibung, nicht die Daten. Personenbezogene Angaben (Ansprechpersonen) werden nicht übernommen (§ 2 Abs. 3 Nr. 1 a aa DNG). | produktportal.pvog.fitko.de/docs/faq, …/docs/suchdienst/doku, gesetze-im-internet.de/dng |
| PVOG-Bereitstelldienst (Gesamtabzug) | Alle Daten als Download | Nein: nur für Portale der öffentlichen Hand mit berechtigtem Interesse (Blog „Bereitstelldienst Zugang bekommen“, 18.6.2026). Deshalb Abruf je Gemeinde über den Suchdienst. | |
| **Gemeindeverzeichnis GV100AD**, Statistisches Bundesamt | alle 10.943 Gemeinden mit 12-stelligem Regionalschlüssel (ARS), Stand 30.9.2026 | Ja: „Vervielfältigung und Verbreitung, auch auszugsweise, mit Quellenangabe gestattet“ (Hinweise.txt in der ZIP-Datei) | destatis.de, GV100AD3QAktuell.zip |
| **GeoNames** Postleitzahlen (`export/zip/DE.zip`, schon genutzt) und Orte (`export/dump/DE.zip`) | PLZ → Ort → Kreis; Ortsteil → Gemeindeschlüssel | Ja, CC BY 4.0 (Lizenzhinweis in der App) | geonames.org |
| BA-Dienststellenfinder (Jobcenter, Familienkassen) | | nicht nötig: Jobcenter kommen, wo die Länder sie pflegen, aus dem PVOG; Familienkassen wie bisher (arbeitsagentur.de) | |
| Elterngeldstellen (Familienportal), Versorgungsämter | | nicht nötig: im PVOG je Land enthalten (LeiKa 99041006017000, 99015004037000) | |
| PLZ-Gebiete des BKG / der Post | | **nein** (Rechte der Deutschen Post, § 2 Abs. 3 Nr. 1 b DNG) – nicht verwendet; die PLZ-Ortssuche des PVOG nutzt diese Daten, wir übernehmen sie nicht | |

Lizenzhinweis steht in der App unter „Impressum, Datenschutz, Lizenzen“.

## Leistungen und LeiKa-Schlüssel

| App | LeiKa | Leistung |
|---|---|---|
| wohngeld | 99107023037000 | Wohngeld erstmalig beantragen |
| gsa | 99107009017000 | Grundsicherung im Alter und bei Erwerbsminderung |
| hlu | 99107012017000 | Hilfe zum Lebensunterhalt |
| uvg | 99107021017000 | Unterhaltsvorschuss |
| but | 99107032… (017000, 000000, 017002–017006) | Bildung und Teilhabe |
| wbs | 99107022012000 | Wohnberechtigungsschein |
| ggeld | 99107108017000 | Grundsicherungsgeld (Jobcenter) |
| elterngeld | 99041006017000 | Elterngeld |
| ausweis | 99015004037000, 99015007012000 | Feststellung der Behinderung / Schwerbehindertenausweis |
| blindengeld | 99107030080000 | Blindengeld (Land) |
| blh | 99107047080000 | Blindenhilfe (SGB XII) |
| hzp | 99107014017000 | Hilfe zur Pflege |
| eingl (auch Budget für Arbeit) | 99107005080000 | Eingliederungshilfe |
| asylblg | 99107029017000 | Leistungen nach dem AsylbLG |

Kindergeld, Kinderzuschlag: weiter die Familienkassen-Logik (PVOG nennt dort nur Sammelstellen der BA).

## Ablauf

1. `python3 tools/pvog-abruf.py` (stdlib, ohne Abhängigkeiten): GV100AD laden, je Gemeinde
   `GET /v3/servicedescriptions/leikaid?leikaIds=…&ars=<ARS>&useArsHierarchy=true&withOrgIds=true`,
   bei mehreren Stellen `GET /v6/servicedescriptions/{lbId}/detail?ars=<ARS>` (Rollen, Kriterien),
   je Stelle `GET /v5/organisationunits/detail?q=<OE-ID>`. Rund 11.000 + 15.000 Anfragen, höchstens 6 gleichzeitig, etwa 1 Stunde.
   Ergebnis in `content/quellen/pvog/` (Rohauszug mit Abrufdatum), Zwischenspeicher `.pvog-cache/` (nicht im Repo).
2. `node tools/build-behoerden-pvog.js`: Regeln anwenden, `content/behoerden-pvog.json` schreiben, Bericht `content/quellen/pvog/bericht.md`.
3. `node test/test-behoerden-pvog.js` (Plausibilität, Beispiele, PLZ-Zuordnung).
4. GitHub Action `.github/workflows/behoerden-pvog.yml`: monatlich und von Hand; reicht neue Daten als PR ein (kein automatischer Merge).

## Regeln (nie unsicherer Empfänger)

- Eine Stelle für die Leistung in der Gemeinde → übernehmen. Mehrere → nur, wenn genau eine die Rolle „zuständige Stelle“ (01/02) ohne Kriterien hat. Sonst keine Angabe (die App nennt die Art der Stelle und den Suchlink).
- Anschrift vollständig (Straße mit Hausnummer oder Postfach, „PLZ Ort“), Stelle im selben Land; keine Sammelstellen (Hotline, Dienststellenfinder).
- Seit 2.12.2026 (Verkaufsreife-Prüfung): Hinweissätze und Platzhalter sind keine Adresszeile („Landratsamt Görlitz - Bei Schriftverkehr bitte betreffendes Amt mit angeben!“, „Postfach“ ohne Nummer, „Postanschrift: … 29261 Celle“, reine Abteilungsnamen). Dann gilt die Hausanschrift oder eine amtlich belegte Korrektur (`POST_KORREKTUR`; Görlitz: Postfach 30 01 52, 02806 Görlitz, kreis-goerlitz.de, Abruf 2.12.2026), sonst keine Angabe. Zusätze wie „(für Navigationsgeräte: …)“ werden entfernt. Prüfung über alle Anschriften: `test/test-anschrift-hinweise.js`.
- Bayern: die geprüften Landesdaten (BayernPortal, Impressum) haben Vorrang; PVOG füllt nur Lücken (z. B. WBS in Landkreisen mit Großen Kreisstädten).
- Andere Länder: PVOG vor den bisherigen Kreisangaben; fehlt eine sichere PVOG-Angabe, gilt die bisherige Kreisangabe (z. B. Wohngeld beim Landkreis mit Weiterleitung nach § 16 SGB I).
- Nur der Kreis bekannt (PLZ mit mehreren Gemeinden, Ortsteil nicht zuzuordnen): PVOG-Angabe nur, wenn alle Gemeinden des Kreises dieselbe Stelle haben.

## Datenformat (`content/behoerden-pvog.json`)

`o`: Stellen-Tabelle `[Name, [Briefanschrift], [Hausanschrift] | 0, Website]`; `k`: je Kreis `d` (häufigste Stelle je Leistung) und `g` (Abweichungen je Gemeinde, Schlüssel = letzte 7 Stellen des ARS, Wert −1 = unsicher); `p`: PLZ → Ort → Gemeinde, nur in Kreisen mit Abweichungen. Abrufdatum in `stand.abgerufen`.

## Ergebnis des Abrufs

Siehe `content/quellen/pvog/bericht.md` (wird bei jedem Abruf neu geschrieben). Stand Abruf 1.12.2026 (21.137 Anfragen, 0 Fehler):

Abdeckung (Anteil der Gemeinden mit eindeutiger Stelle und vollständiger Anschrift), Abruf 1.12.2026:

| Land | Gemeinden | wohngeld | gsa | hlu | uvg | but | wbs | ggeld | elterngeld | ausweis | blindengeld | blh | hzp | eingl | asylblg |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| SH | 1104 | 88 % | 21 % | 23 % | 89 % | 40 % | 89 % | 12 % | 100 % | 100 % | 89 % | 66 % | 45 % | 24 % | 33 % |
| HH | 1 | 0 % | 0 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | 100 % | 0 % | 0 % | 0 % | 100 % | 100 % |
| NI | 964 | 68 % | 63 % | 55 % | 76 % | 0 % | 71 % | 30 % | 94 % | 99 % | 75 % | 82 % | 79 % | 50 % | 47 % |
| HB | 2 | 100 % | 50 % | 50 % | 100 % | 50 % | 100 % | 0 % | 100 % | 100 % | 50 % | 50 % | 50 % | 50 % | 50 % |
| NW | 396 | 81 % | 30 % | 26 % | 41 % | 36 % | 31 % | 10 % | 51 % | 38 % | 94 % | 2 % | 24 % | 64 % | 17 % |
| HE | 425 | 48 % | 70 % | 73 % | 85 % | 80 % | 71 % | 23 % | 6 % | 99 % | 99 % | 0 % | 10 % | 15 % | 0 % |
| RP | 2301 | 73 % | 43 % | 41 % | 80 % | 52 % | 59 % | 2 % | 83 % | 62 % | 73 % | 71 % | 51 % | 44 % | 54 % |
| BW | 1103 | 75 % | 83 % | 79 % | 92 % | 89 % | 95 % | 88 % | 100 % | 100 % | 0 % | 88 % | 89 % | 92 % | 94 % |
| BY | 2217 | 99 % | 95 % | 95 % | 97 % | 3 % | 93 % | 97 % | 77 % | 100 % | 100 % | 100 % | 77 % | 89 % | 0 % |
| SL | 53 | 87 % | 0 % | 0 % | 100 % | 25 % | 100 % | 40 % | 100 % | 100 % | 0 % | 100 % | 0 % | 100 % | 0 % |
| BE | 1 | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % | 0 % |
| BB | 413 | 90 % | 82 % | 84 % | 76 % | 47 % | 55 % | 49 % | 69 % | 100 % | 59 % | 66 % | 84 % | 68 % | 68 % |
| MV | 726 | 90 % | 100 % | 84 % | 100 % | 75 % | 77 % | 14 % | 100 % | 100 % | 72 % | 54 % | 100 % | 84 % | 84 % |
| SN | 418 | 86 % | 100 % | 100 % | 93 % | 73 % | 69 % | 93 % | 93 % | 86 % | 87 % | 20 % | 20 % | 1 % | 14 % |
| ST | 218 | 97 % | 90 % | 56 % | 90 % | 47 % | 71 % | 29 % | 99 % | 100 % | 84 % | 10 % | 0 % | 61 % | 52 % |
| TH | 601 | 92 % | 75 % | 93 % | 85 % | 57 % | 96 % | 25 % | 100 % | 100 % | 0 % | 63 % | 85 % | 95 % | 90 % |
| **DE** | 10943 | 83 % | 67 % | 65 % | 86 % | 43 % | 77 % | 43 % | 84 % | 89 % | 70 % | 69 % | 63 % | 61 % | 44 % |

Stellen: 4741, Kreise: 403, Kreise mit Abweichungen je Gemeinde: 244
PLZ-Orte mit Gemeinde: 14528 von 17442 (83 %), PLZ-Einträge im Datensatz: 8178
Gründe ohne Angabe (Gemeinde × Leistung): mehrere zuständige Stellen 31714, keine Stelle im PVOG 14274, Anschrift unvollständig 2215, Stelle in anderem Land 1605, Sammelstelle ohne Ortsbezug 14
Größe: 1141 KB roh, 257 KB gzip

Lesart: Anteil der Gemeinden, für die die App die Stelle mit Anschrift nennt. Fehlt sie, nennt die App wie bisher die Art der Stelle
(und außerhalb Bayerns ggf. die bisherige Kreisangabe). Hauptgrund für Lücken: Die Länder nennen mehrere gleichrangige Stellen
(z. B. Sozialzentren je Stadtteil in Berlin, Hamburg, Bremen, Köln; Ämter und Kreis nebeneinander in Schleswig-Holstein) – dort
wäre jede Auswahl geraten. Berlin: 0 % (alle Leistungen über 12 Bezirksämter ohne Ortsangabe je PLZ).

## Qualitätsprüfungen (1.12.2026)

| Prüfung | Ergebnis |
|---|---|
| Automatische Plausibilität (`test/test-behoerden-pvog.js`) | jede Gemeinde mit Kreis-Eintrag, jede Stelle mit vollständiger Anschrift, keine Dubletten, alle Verweise gültig |
| Bayern: PVOG gegen die geprüften BayernPortal-/Impressum-Daten (Wohngeld, Grundsicherung, Unterhaltsvorschuss je Kreis) | 264 von 280 gleicher Ort; 16 abweichend = Außenstellen/Fachabteilungen (z. B. LRA Erlangen-Höchstadt Sachgebiet Soziales in Höchstadt) oder Schreibweise; 8 ohne PVOG-Angabe |
| PLZ-Ort → Gemeinde gegen die amtliche Ortssuche des PVOG (BKG-Daten, nur zur Prüfung genutzt) | 400 Stichproben: 387 richtig, 0 falsch, 13 nicht prüfbar |
| Stichprobe gegen die Website der Behörde (`tools/pvog-stichprobe.py 3 2612`, 41 Gemeinden aus allen 16 Ländern) | 30 bestätigt (26 automatisch, 4 von Hand: HAVS Kassel ×2, HAVS Darmstadt, Kreisverwaltung Märkisch-Oderland), 0 widerlegt, 11 nicht prüfbar (Website gesperrt/nicht abrufbar oder Außenstelle nicht auf der Startseite) |

### Stichprobe im Einzelnen

| Land | Gemeinde | Leistung | Stelle | Anschrift | Ergebnis |
|---|---|---|---|---|---|
| SH | Oeversee | asylblg | Sachgebiet Soziale Sicherung Migrationsmanagement (Schleswig | Flensburger Straße 7, 24837 Schleswig | Website nicht abrufbar ([Seite](https://www.schleswig-flensburg.de/Navigation-/Migration/)) |
| SH | Stipsdorf | wbs | Amt Trave-Land - Amt Trave-Land - Ordnung und Soziales | Waldemar-von-Mohl-Straße 10, 23795 Bad Segeberg | bestätigt ([Seite](https://www.amt-trave-land.de)) |
| SH | Albsfelde | wohngeld | Amtsverwaltung Amt Lauenburgische Seen - Sozialamt Lauenburg | Fünfhausen 1, 23909 Ratzeburg | Website nicht abrufbar (alte Adresse www.amt-lauenburgische-seen.de seit 12/2026 ohne Inhalt; Nachtrag 10.12.2026: Impressum von [amt-lauenburgische-seen.de](https://amt-lauenburgische-seen.de/) nennt Fünfhausen 1, 23909 Ratzeburg) |
| NI | Landolfshausen | blindengeld | Landkreis Göttingen - Fachbereich Soziales | Reinhäuser Landstraße 4, 37083 Göttingen | bestätigt ([Seite](https://www.landkreisgoettingen.de)) |
| NI | Westerstede, Stadt | ausweis | Niedersächsisches Landesamt für Soziales, Jugend und Familie | Moslestraße 3, 26122 Oldenburg (Oldenburg) | bestätigt (Impressum/Kontakt) ([Seite](https://soziales.niedersachsen.de/startseite/das_landesamt/standorte/unsere-standorte-in-niedersachsen-182560.html)) |
| NI | Winnigstedt | ausweis | Niedersächsisches Landesamt für Soziales, Jugend und Familie | Schillstraße 1, 38102 Braunschweig | bestätigt (Impressum/Kontakt) ([Seite](https://soziales.niedersachsen.de/startseite/das_landesamt/standorte/unsere-standorte-in-niedersachsen-182560.html)) |
| HB | Bremen, Stadt | ausweis | Amt für Versorgung und Inklusion Bremen | Doventorscontrescarpe 172 D, 28195 Bremen | Website nicht abrufbar ([Seite](http://www.avib.bremen.de/sixcms/detail.php?gsid=bremen02.c.730.de)) |
| HB | Bremerhaven, Stadt | ausweis | Amt für Versorgung und Inklusion Bremen | Doventorscontrescarpe 172 D, 28195 Bremen | Website nicht abrufbar ([Seite](http://www.avib.bremen.de/sixcms/detail.php?gsid=bremen02.c.730.de)) |
| NW | Schöppingen | hzp | Pflege und WTG-Behörde | Burloer Straße 93, 46325 Kreis Borken | bestätigt ([Seite](https://www.kreis-borken.de/de/kreisregion/gesundheit-soziales/pflege.php)) |
| NW | Gronau (Westf.), Stadt | gsa | Fachbereich Soziales (Kreis Borken) | Burloer Straße 93, 46325 Kreis Borken | bestätigt ([Seite](https://formular-server.de:443/KAAW_FS/findform?shortname=kbor_Online_Einr&formtecid=8&areashortname=Kreis_Borken)) |
| NW | Lage, Stadt | but | Servicebüro Detmold (Kreis Lippe) | Wittekindstr. 2, 32758 Kreis Lippe | bestätigt ([Seite](https://www.jobcenter-lippe.de/standort-detmold)) |
| HE | Allendorf (Eder) | ausweis | Hessisches Amt für Versorgung und Soziales Kassel | Mündener Straße 4, 34123 Kassel | nicht gefunden ([Seite](https://rp-giessen.hessen.de/versorgung-und-familie)) |
| HE | Frankenberg (Eder), Philipp-Soldan-Stadt | ausweis | Hessisches Amt für Versorgung und Soziales Kassel | Mündener Straße 4, 34123 Kassel | nicht gefunden ([Seite](https://rp-giessen.hessen.de/versorgung-und-familie)) |
| HE | Bickenbach | ausweis | Hessisches Amt für Versorgung und Soziales Darmstadt | Schottener Weg 3, 64289 Darmstadt | nicht gefunden ([Seite](https://rp-giessen.hessen.de/versorgung-und-familie)) |
| RP | Ehlenz | elterngeld | Kindschaftsrecht und Elterngeld (Fachbereich 12-02) (Bitburg | Trierer Straße 1, 54634 Bitburg | bestätigt ([Seite](https://www.bitburg-pruem.de)) |
| RP | Orlenbach | wohngeld | Kreisverwaltung Eifelkreis Bitburg-Prüm - Soziale Hilfen (Fa | Maria-Kundenreich-Straße 7, 54634 Bitburg | nicht gefunden ([Seite](https://www.bitburg-pruem.de)) |
| RP | Wahlenau | wbs | Fachbereich 3 - Bauen und Umwelt (Kirchberg (Hunsrück)) | Marktplatz 5, 55481 Kirchberg (Hunsrück) | bestätigt ([Seite](https://www.kirchberg-hunsrueck.de/de/)) |
| BW | Dauchingen | but | Amt für Soziale Sicherung, Pflege und Teilhabe | Am Hoptbühl 2, 78048 Villingen-Schwenningen | Website nicht abrufbar (alte Unterseite des Landratsamts entfernt; Link in den Daten seit 10.12.2026: [lrasbk.de](https://www.lrasbk.de/)) |
| BW | Unterkirnach | elterngeld | L-Bank - Familienförderung | Schlossplatz 12, 76131 Karlsruhe | bestätigt (Impressum/Kontakt) ([Seite](https://www.l-bank.de/impressum)) |
| BW | Heddesheim | uvg | Jugendamt, Unterhaltsvorschusskasse / Beistandschaften | Kurfürsten-Anlage 38-40, 69115 Heidelberg | bestätigt ([Seite](https://www.rhein-neckar-kreis.de/jugendamt)) |
| BY | Kühbach, M | elterngeld | Zentrum Bayern Familie und Soziales Region Schwaben | Morellstr. 30, 86159 Augsburg | bestätigt ([Seite](https://www.zbfs.bayern.de/behoerde/landesbehoerde/schwaben/)) |
| BY | Ellingen, St | hlu | Landratsamt Weißenburg-Gunzenhausen - SG 60 - Gesundheitsför | Schwärzgasse 1, 91781 Weißenburg i.Bay. | bestätigt ([Seite](https://www.landkreis-wug.de/gesundheit/)) |
| BY | Röthenbach a.d.Pegnitz, St | uvg | Landratsamt Nürnberger Land | Waldluststr. 1, 91207 Lauf a.d.Pegnitz | bestätigt ([Seite](https://www.nuernberger-land.de/)) |
| SL | Nalbach | blh | Landesamt für Soziales - Referat A 3 - Träger der Sozialen E | Hochstraße 67, 66115 Saarbrücken | Website nicht abrufbar ([Seite](https://www.saarland.de/las/DE/home/home_node.html)) |
| SL | Ensdorf | blh | Landesamt für Soziales - Referat A 3 - Träger der Sozialen E | Hochstraße 67, 66115 Saarbrücken | Website nicht abrufbar ([Seite](https://www.saarland.de/las/DE/home/home_node.html)) |
| SL | St. Ingbert, Stadt | ausweis | Landesamt für Soziales - Abteilung B - Schwerbehindertenange | Hochstraße 67, 66115 Saarbrücken | Website nicht abrufbar ([Seite](https://www.saarland.de/las/DE/home/home_node.html)) |
| BB | Randowtal | gsa | Sozialamt | Stettiner Str. 21, 17291 Prenzlau | bestätigt ([Seite](https://www.uckermark.de/)) |
| BB | Rehfelde | elterngeld | Landkreis Märkisch-Oderland - Elterngeldstelle | Puschkinplatz 12, 15306 Seelow | nicht gefunden ([Seite](https://www.mein-elterngeldantrag.de)) |
| BB | Friedrichswalde | hzp | Pflegestützpunkt Barnim (Eberswalde) | Am Markt 1, 16225 Eberswalde | bestätigt ([Seite](https://pflegestuetzpunkte-brandenburg.de/pflegestuetzpunkt-barnim-bernau/)) |
| MV | Kummerow, Seegemeinde | uvg | Landkreis Mecklenburgische Seenplatte - Jugendamt / Unterhal | Postfach 110264, 17042 Neubrandenburg | bestätigt ([Seite](https://www.lk-mecklenburgische-seenplatte.de/Schnellnavigation/Suche/Jugendamt.php?object=tx,2761.80.1&kuo=2&sub=0)) |
| MV | Breesen | blh | Landkreis Mecklenburgische Seenplatte - Sozialamt / Grundsic | Postfach 110264, 17042 Neubrandenburg | bestätigt (Impressum/Kontakt) ([Seite](https://www.lk-mecklenburgische-seenplatte.de/Aktuelles/Ukraine-Kontakte-Infos/Leistungen-/)) |
| MV | Peenehagen | eingl | Landkreis Mecklenburgische Seenplatte - Sozialamt / Einglied | Friedrich-Engels-Ring 53, 17033 Neubrandenburg | bestätigt (Impressum/Kontakt) ([Seite](https://www.lk-mecklenburgische-seenplatte.de/B%C3%BCrgerinfo/B%C3%BCrgerservicezentren/Neubrandenburg/Kontakt-Mitarbeiter-/)) |
| SN | Reichenbach/O.L., Stadt | uvg | Sachgebiet Unterhaltsvorschuss (Görlitz) | Bahnhofstraße 24, 02826 Görlitz | bestätigt ([Seite](https://www.kreis-goerlitz.de/Landratsamt/Aemteruebersicht.htm/03-Landratsamt/Aemter/SG-Unterhaltsvorschuss.html?eps=50)) |
| SN | Seiffen/Erzgeb., Kurort | hlu | 31100 Sachgebiet Sozialhilfe (Aue-Bad Schlema) | Wettinerstraße 61, 08280 Aue-Bad Schlema | nicht gefunden ([Seite](https://www.erzgebirgskreis.de/)) |
| SN | Bernsdorf | gsa | Sozialamt | Werdauer Straße 62, 08056 Zwickau | bestätigt ([Seite](https://www.landkreis-zwickau.de/detail?type=BHW&id=106&type=BHW&id=106)) |
| ST | Barnstädt | asylblg | SG Asylbewerberleistungen (Merseburg) | Fritz-Haber-Straße 7 a, 06217 Merseburg | Website nicht abrufbar ([Seite](https://www.saalekreis.de/de/behoerdenausgabe/organisationseinheit/141/sg_asylbewerberleistungen.html)) |
| ST | Wallstawe | ggeld | Jobcenter Altmarkkreis Salzwedel - Geschäftsstelle Salzwedel | Karl-Marx-Straße 32, 29410 Salzwedel | bestätigt ([Seite](https://jobcenter-altmarkkreis.de/)) |
| ST | Loitsche-Heinrichsberg | gsa | Landkreis Börde - Amt für Soziales und Integration - Sachgeb | Bornsche Straße 2, 39340 Haldensleben | bestätigt ([Seite](https://www.landkreis-boerde.de/landkreis/kreisverwaltung/struktur/dezernat-2/amt-fuer-soziales-und-integration/sachgebiet-leistungen-nach-dem-sgb-xii)) |
| TH | Sprötau | ausweis | Landratsamt Sömmerda - Grundsicherung, Hilfe zum Lebensunter | Postfach 1215, 99601 Sömmerda | bestätigt (Impressum/Kontakt) ([Seite](https://www.lra-soemmerda.de/?page_id=81)) |
| TH | Schwallungen | blh | Landratsamt Schmalkalden-Meiningen - Fachdienst Soziales und | Obertshäuser Platz 1, 98617 Meiningen | bestätigt ([Seite](https://www.lra-sm.de)) |
| TH | Steinbach-Hallenberg, Stadt | hlu | Landratsamt Schmalkalden-Meiningen - Fachdienst Soziales und | Obertshäuser Platz 1, 98617 Meiningen | bestätigt ([Seite](https://www.lra-sm.de)) |

Ergebnis: bestätigt 20, Website nicht abrufbar 9, bestätigt (Impressum/Kontakt) 6, nicht gefunden 6
