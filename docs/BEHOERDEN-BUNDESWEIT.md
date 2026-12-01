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
- Bayern: die geprüften Landesdaten (BayernPortal, Impressum) haben Vorrang; PVOG füllt nur Lücken (z. B. WBS in Landkreisen mit Großen Kreisstädten).
- Andere Länder: PVOG vor den bisherigen Kreisangaben; fehlt eine sichere PVOG-Angabe, gilt die bisherige Kreisangabe (z. B. Wohngeld beim Landkreis mit Weiterleitung nach § 16 SGB I).
- Nur der Kreis bekannt (PLZ mit mehreren Gemeinden, Ortsteil nicht zuzuordnen): PVOG-Angabe nur, wenn alle Gemeinden des Kreises dieselbe Stelle haben.

## Datenformat (`content/behoerden-pvog.json`)

`o`: Stellen-Tabelle `[Name, [Briefanschrift], [Hausanschrift] | 0, Website]`; `k`: je Kreis `d` (häufigste Stelle je Leistung) und `g` (Abweichungen je Gemeinde, Schlüssel = letzte 7 Stellen des ARS, Wert −1 = unsicher); `p`: PLZ → Ort → Gemeinde, nur in Kreisen mit Abweichungen. Abrufdatum in `stand.abgerufen`.

## Ergebnis des Abrufs

Siehe `content/quellen/pvog/bericht.md` (wird bei jedem Abruf neu geschrieben) und den Abschnitt unten.
