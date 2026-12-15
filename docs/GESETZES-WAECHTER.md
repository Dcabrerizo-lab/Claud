# Gesetzes-Wächter – angekündigte Änderungen, noch NICHT umgesetzt

Regel: Eine Änderung wird erst eingebaut, wenn sie im Bundesgesetzblatt verkündet ist, und dann mit Fable-Rechtsprüfung
(Stufe 3 der Prüfpyramide). Bis dahin steht sie nur hier. Werte, die nach Verkündung noch offen sind, in der App nur als „möglich“.
Allgemeine Werte 2027: `docs/WERTE-2027.md`.

## Pflegereform 2027 (Stand 13.12.2026)

Quelle: BR-Drs. 727/26; Bundestag beschlossen am 11.12.2026; Bundesrat voraussichtlich 18.12.2026.
Noch nicht verkündet. **Umstellung erst nach Verkündung im BGBl, mit Fable-Prüfung.** Betroffen vor allem
`erweiterungen/pflege.js`, `erweiterungen/pflege-assistent.js`, `src/rules.js` (Pflegewerte), Texte und Tests.

| Thema | Geplante Änderung |
|---|---|
| Punktgrenzen Pflegegrad (§ 15 Abs. 3 SGB XI) | Pflegegrad 1–5 ab 15 / 30 / 50 / 70 / 90 Punkten |
| Kinder bis 18 Monate (§ 15 Abs. 7 SGB XI) | Grenzen 15 / 30 / 50 / 70 |
| Bestandsschutz | § 142b SGB XI (neu) |
| Entlastungsbetrag | 393 € je Vierteljahr für Pflegegrad 2–5; für Pflegegrad 1 entfällt er (Bestand: 131 € bis 30.06.2028) |
| Pflegegrad 1 im Heim | Zuschuss gestrichen |
| Überbrückungsbetrag | 3.539 € |
| Verhinderungs- und Kurzzeitpflege | bis 8 Wochen |
| Pflegehilfsmittel | Anspruch bis zum 25. Geburtstag (Regelung für junge Menschen) |
| Begutachtung | Begutachtungsfrist vom 01.01. bis 30.04.2027 ausgesetzt |
| Rentenbeiträge für Pflegepersonen | nur bis zur Regelaltersgrenze |
| Beitragszuschlag für Kinderlose | 0,9 Prozentpunkte |
| Pflegegeld 2028 | 356 / 608 / 809 / 999 € (Pflegegrad 2–5) – **nur „möglich“**, bis amtlich bestätigt |

Beim Umstellen: Stichtag-Schalter wie bei den Werten 2027 (`heute >= …`), alte Werte bis zum Stichtag, jeder Wert mit
BGBl-Fundstelle und Abrufdatum im Code-Kommentar, Test + Katalogeintrag je geänderter Regel.

## Wohngeldreform 2027 (Stand 15.12.2026)

Quellen: Regierungsentwurf BT-Drs. 21/8284 (https://dserver.bundestag.de/btd/21/082/2108284.pdf); Ausschuss für Wohnen am 09.12.2026
(hib 1018/2026, https://www.bundestag.de/1244236); Bundestag beschlossen am 11.12.2026; Bundesrat voraussichtlich 18.12.2026;
Inkrafttreten geplant 01.01.2027 (Art. 3). Abgerufen 15.12.2026. Noch nicht verkündet. **Werte erst nach Verkündung im BGBl
einpflegen, mit Fable-Prüfung.** Betroffen: `src/rules.js` (Wohngeld-Abschnitt, Kommentar „Stand 15.12.2026“), `erweiterungen/bescheid-wg.js`,
Mietenstufen-Zuordnung (WoGV-Anlage), Texte und Tests, Abgleich mit dem amtlichen Rechner (`gross-abgleich.yml`).

| Thema | Geplante Änderung (laut Entwurf und Beschluss, vor Verkündung zu bestätigen) |
|---|---|
| Fortschreibung zum 01.01.2027 | ausgesetzt (neuer § 43 Abs. 11 WoGG, Art. 1 Nr. 26 g) – Höchstbeträge und Formelwerte bleiben voraussichtlich |
| Mietenstufen | neue Zuordnung der Gemeinden (WoGV-Anlage, Art. 2) |
| Werbungskosten | nur noch pauschal (§ 14 WoGG) |
| Einkommenskatalog | geänderter Katalog der Einnahmen (§ 14 WoGG) |
| Heizkostenkomponente | Kürzung soll laut Koalitionseinigung entfallen (nur Fachmedien, amtlich prüfen) |

**Übergang in der App (seit 15.12.2026):** Die Wohngeld-Bescheid-Prüfung bewertet Bescheide mit Datum ab 01/2027 nie als sicher
(`reform27` in `erweiterungen/bescheid-wg.js`: „bitte prüfen“ mit Hinweis „Für 2027 ist eine Wohngeldreform beschlossen; SoLo kennt die
neuen Werte noch nicht.“, alle Sprachen, Test [wg-reform27]). Die Prüfung kennt nur das Datum des Bescheids, nicht den Bewilligungszeitraum.
Den Vorbehalt entfernen, wenn die neuen Werte eingepflegt und durch Fable geprüft sind.
