# Arbeitsplan Prüfpaket (Erweiterungen, getrennt von der App)

Nach einer Unterbrechung hier weitermachen: erster offener Punkt. Nach jedem Punkt testen (`npm run test:erweiterungen`, `npm test`), committen, pushen.

| # | Baustein | Stand |
|---|---|---|
| 1 | Pflegegutachten-Check mit Alter und Alltagssprache | fertig |
| 2 | Bescheid-Check Grundsicherungsgeld, Fristen, Widerspruch, Lizenz, Vorschau | fertig |
| 3 | Höherstufungsantrag Pflege (Verschlechterung) | fertig |
| 4 | Bescheid-Check Wohngeld (Formel § 19 WoGG aus der App, `wgBetrag` nur exportiert; 7.060 amtliche Fälle ±1 €) | fertig |
| 5 | Bescheid-Check Kinderzuschlag (gleicher Betrag wie die App in 1.054 Zufallsfamilien) | fertig |
| 5b | Bescheid-Check Grundsicherung im Alter (SGB XII, mit Freibetrag § 82 Abs. 4) | fertig |
| 5c | Nebenkosten-Check mit Einwänden an den Vermieter und Antrag auf Übernahme der Nachzahlung | fertig |
| 6 | PDF öffnen in der Vorschau (Text aus Gutachten/Bescheid, offline) | wartet auf Freigabe: Installation von pdfjs-dist wurde abgelehnt |
| 7 | Übersetzungen der Erweiterungen | später |
| 8 | Dokumentscanner, Mitteilungen, Kauf in der App (braucht App-Einbau, erst nach Freigabe) | später |
| 9 | **Übernächstes Update** (Entscheidung David 02.12.2026): feste Ausfüllhilfen für die 5 häufigsten Anträge (Grundsicherungsgeld-Hauptantrag + Anlagen, Wohngeld, Kinderzuschlag, Pflegegrad-Antrag, Grundsicherung im Alter) – Frage für Frage erklärt, Werte aus dem Check zum Abschreiben, keine mitgelieferten Vordrucke, jede Erklärung mit amtlicher Quelle, Fable-Prüfung. Ersetzt in der Start-Version die ausgeblendete Formular-Hilfe (docs/UMFANG-START.md) | geplant |
| 10 | **Danach** (Entscheidung David 02.12.2026): Angaben direkt in ausfüllbare amtliche PDF übernehmen – Nutzer lädt das PDF selbst von der Amtsseite (keine mitgelieferten Vordrucke), SoLo füllt bekannte Felder aus dem Check; zuerst bundesweit einheitliche Formulare (Grundsicherungsgeld-Hauptantrag + Anlagen, Kinderzuschlag); Fassungserkennung je Formular (unbekannte Fassung → nichts eintragen), Kontrollansicht aller Felder vor dem Speichern, Tests je Fassung; Haftungsfrage vorausgefüllter Felder zum Anwalt (docs/PRUEFUNG-ANWALT.md). Online-Anträge: nur Kopier-Knöpfe je Frage | geplant |

## Gesprächsansicht (zweisprachig) für Beratungsstellen (gebaut 03.12.2026, in der Start-Version seit 07.12.2026, Entscheidung David)

Wunsch David 03.12.2026, gehört zur Profi-Lizenz. Berater und Ratsuchende sehen dasselbe nebeneinander: links in der Sprache der Ratsuchenden, rechts Deutsch.

| Punkt | Stand |
|---|---|
| Schalter Einstellungen > Für Fachkräfte, nur mit gültiger Profi-Lizenz im Beratungsmodus, nur bei App-Sprache ≠ Deutsch; ohne Lizenz ausgegraut mit Hinweis und Kontakt | fertig |
| Breit (ab 1000 px, auch PWA): Ergebnis des Leistungs-Checks, Brief-Erklärung (Anhörung, Mitwirkung, Termin, Kindergeld), Fristen-Übersicht, Pflege-Leistungen je Pflegegrad (nur wo die Pflege-Übersicht übersetzt ist) | fertig |
| Schmal (Handy): je Karte „Auf Deutsch zeigen“ / zurück | fertig |
| Barrierefreiheit: lang/dir je Spalte, Spaltenköpfe, 44-px-Knöpfe, Vorlesen bleibt auf der linken Spalte (Karten), Druck zweispaltig | fertig |
| Nicht zweispaltig (bleiben einspaltig): „Gut zu wissen“-Tipps unter den Karten, Kasten „Beachten“ über den Karten, Nachrechnen von Bescheiden (Prüfpaket) | bewusst offen |

Technik und Tests: siehe `docs/ERWEITERUNGEN.md`, Abschnitt „Privat und Profi“; `test/test-gespraech-dom.js`.

## Übernächstes Update

- **Installierbare Web-App (PWA) für Windows, Linux, Mac und Tablets** (vorgemerkt, Entscheidung David 02.12.2026; nichts gebaut): Manifest + Service Worker für die Browser-Fassung auf GitHub Pages, offline, automatische Updates. Zielgruppe vor allem Beratungsstellen am PC (zusammen mit der Profi-Lizenz). Optional danach Eintrag im Microsoft Store (PWA). Keine eigene Desktop-App.

## Prüfvermerk (02.12.2026): Brief-Rechtstexte aus PR #226

Unabhängige Prüfung. Alle Quellen abgerufen am 02.12.2026.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Einladung des Jobcenters mit Rechtsbehelfsbelehrung wurde als „Bescheid“ mit Widerspruchsfrist und Hinweis „Minderung“ behandelt. Die Einladung ist ein Verwaltungsakt und trägt in der Regel eine Rechtsbehelfsbelehrung. | hoch | `erkenne`: Überschrift „Einladung“ + § 59 SGB II/§ 309 SGB III oder Meldetermin → Einladung (Termin). Regressionstest ergänzt. | BA, Fachliche Weisungen § 59 SGB II Rz. 59.1 (Stand 01.07.2023), arbeitsagentur.de/datei/dok_ba015893.pdf; § 39 Nr. 3 SGB II, gesetze-im-internet.de/sgb_2/__39.html |
| Widerspruchsbescheid zeigte „Widerspruch bis …“. Richtig ist die Klage. | hoch | `unterart` liefert `wsb`; Anzeige „Klage bis …“ mit Erklärung (`bp.wsb.t`, 13 Sprachen + Einfach). | § 87 SGG, § 74 VwGO, gesetze-im-internet.de |
| Wohngeld, Aufhebung/Rückforderung: „hängt vom Einzelfall ab“ war zu unbestimmt. Regel ist die aufschiebende Wirkung; das WoGG enthält keine Ausnahme. | mittel | `bp.ua.wg.aufhebung` neu („in der Regel aufschiebende Wirkung“, außer sofortige Vollziehung), 13 Sprachen + Einfach + Sie. | § 80 Abs. 1, Abs. 2 Nr. 4 VwGO, gesetze-im-internet.de/vwgo/__80.html; WoGG-Volltext (kein Treffer „aufschiebende“) |
| Erklärung zur Einladung nannte nur die Minderung. Es fehlte: drei versäumte Termine in Folge → Anspruch entfällt; Widerspruch ändert nichts am Termin. | mittel | `ERKLAERUNG.termin` ergänzt (auch Einfache Sprache). | § 32, § 7b Abs. 4, § 39 Nr. 3 SGB II (Fassung Grundsicherungsgeld), gesetze-im-internet.de |
| Monatsfrist (4 Tage + 1 Monat) ohne Hinweis, dass bei förmlicher Zustellung der Zustelltag zählt (Frist endet früher). | mittel | Neuer Hinweis `bp.mf.frueher` unter der Monatsfrist (13 Sprachen + Einfach). | § 37 Abs. 2, Abs. 5 SGB X; § 85 Abs. 3 SGG; § 64 SGG, gesetze-im-internet.de |
| `vorschau.js`: Durch eine eingeschobene Zeile hing das `else` am falschen `if`; der Hinweis „Datum des Bescheids nicht erkannt“ erschien nie. | mittel | Reihenfolge korrigiert. | Code |
| „Minderung des Einkommens“ in einem Bewilligungsbescheid löste den Hinweis „Leistungsminderung“ aus. | niedrig | `unterart`: Muster enger gefasst, Test ergänzt. | § 39 Nr. 1 SGB II |
| Einladung ohne erkannten Termin: eine andere Frist aus dem Brief wurde als „Termin am …“ angezeigt und gespeichert. | niedrig | `app.js`, `fristen.js`: „Termin“ nur bei echtem Termin, sonst „Frist im Brief“. | § 26 Abs. 5 SGB X |
| Geprüft und richtig: § 39 Nr. 1 SGB II (Aufhebung, Minderung ohne aufschiebende Wirkung), § 86a Abs. 1 SGG (Rückforderung, SGB XII), § 37 Abs. 2 SGB X (4. Tag), § 26 SGB X, § 64 SGG, § 66 SGB I, § 24 SGB X, § 32 SGB II (30 %, ein Monat, erst bei wiederholtem Versäumnis). Wohngeld in Bayern: Widerspruch oder gleich Klage. | – | keine | gesetze-im-internet.de; Art. 12 Abs. 1 Nr. 4 AGVwGO, gesetze-bayern.de/Content/Document/BayAGVwGO-12 |

Offen: (1) Somali, Paschtu, Dari, Persisch der neuen Sätze nicht muttersprachlich geprüft. (2) Erklärtexte aus `brief-lesen.js` (Anhörung, Mitwirkung, Einladung) gibt es nur auf Deutsch und in Einfacher Sprache, nicht in der Sie-Form und nicht in den anderen Sprachen. (3) `fri.wid.wg` sagt „In manchen Bundesländern gibt es keinen Widerspruch“; in Bayern besteht die Wahl. Der Satz verweist richtig auf die Rechtsbehelfsbelehrung, ist aber nicht vollständig. (4) Bei einem Widerspruchsbescheid speichert „Frist merken“ die Frist weiter unter der Art „Widerspruch“ und der Knopf „Widerspruch schreiben“ bleibt sichtbar. (5) Eine Aufforderung zur Mitwirkung, die den Satz „Widerspruch einlegen“ enthält, gilt weiter als Bescheid; der Bestätigungsschritt fängt das ab.

Nachtrag 02.12.2026 (zweiter PR): Die offenen Punkte (3), (4) und (5) sind erledigt. (3) `fri.wid.wg` nennt die Wahl „Widerspruch oder gleich Klage“ (z. B. Bayern, Art. 12 Abs. 1 Nr. 4 AGVwGO). (4) Widerspruchsbescheid: „Frist merken“ speichert die Art `klage`, der Knopf „Widerspruch schreiben“ ist ausgeblendet, Hinweis `bp.wsb.hilfe` (§ 90 SGG, § 81 Abs. 1 VwGO). (5) Mitwirkung mit erwähntem „Widerspruch einlegen“ bleibt Mitwirkung (`mitwirkungKlar`). Offen bleiben (1) und (2).

Nachtrag 03.12.2026 (Verkaufsprüfung, Branch `claude/sg-brief`): Offener Punkt (2) erledigt. Die Erklärtexte stehen als `bp.erkl.anh`, `bp.erkl.mit`, `bp.erkl.termin`, `bp.erkl.kg` in `src/lang/zusatz/*.json` (13 Sprachen), Einfache Sprache (`src/lang/einfach/zusatz.json`) und Sie-Ebene (`src/lang/sie/de, einfach, tr, ru, uk, pl, ro, fr`); `src/app.js` zeigt sie über den Schlüssel. Deutscher Text unverändert gleich `BriefLesen.ERKLAERUNG` (Test `test/test-brief-sg.js`). Inhalt rechtlich unverändert; Übersetzungen nicht muttersprachlich geprüft (wie (1)). Dazu: SoLo Pflege & Rente siezt in „Brief prüfen“ (Wörterbuch `src/lang/sie/brief/brief.json`), „Frist merken“ bei Dauer-Fristen rechnet nur mit dem geprüften Briefdatum im Feld.

### Prüfvermerk (03.12.2026): Brief – Übersetzungen und Fassungen (`bp.erkl.*`, `bp.abgeben.*`, Einfach „Nicht geprüft“)

Unabhängige Prüfung auf Branch `claude/sg-brief`. Amtliche Quellen abgerufen am 03.12.2026 (gesetze-im-internet.de). Übersetzungen per Rückübersetzung geprüft, nicht muttersprachlich.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Paschtu `bp.erkl.anh`: „bevor“ fehlte. Der Satz sagte: Die Anhörung findet statt, wenn das Amt zu deinen Ungunsten entscheidet (Sinn verkehrt, Anhörung wirkt nutzlos). | hoch | `src/lang/zusatz/ps.json`: „مخکې له دې کېږي چې …“ (bevor). | § 24 Abs. 1 SGB X |
| Türkisch `bp.erkl.anh` (Du und Sie): „ödemeyi kesmeden“ heißt eher „Zahlung einstellen“ als „kürzen“ (verschärft). | mittel | „ödemeyi azaltmadan“ (kürzen) in `zusatz/tr.json`, `sie/tr.json`. | deutscher Text |
| Französisch `bp.abgeben.amt` (Du und Sie): „preuve de dépôt“ ist der Beleg der Aufgabe bei der Post, nicht des Einwurfs beim Empfänger. | niedrig | „preuve de remise dans la boîte aux lettres“ in `zusatz/fr.json`, `sie/fr.json`. | deutscher Text |
| Arabisch `bp.abgeben.amt/.vermieter`: „إثبات الإيداع“ gleiches Missverständnis (Aufgabe statt Einwurf). | niedrig | Amt: „… في صندوق بريد المستلم“ ergänzt; Vermieter: deutscher Begriff Einwurf-Einschreiben genannt (wie in den anderen Sprachen). | deutscher Text |
| Dari `bp.erkl.termin`: „تذکره“ meint den afghanischen Ausweis; gemeint ist jeder Ausweis. | niedrig | „سند هویت (Ausweis)“. | deutscher Text |
| Geprüft und richtig: Paragrafen und Fristen in allen 13 Sprachen, Einfach und Sie identisch (§ 66 SGB I; § 32, § 7b Abs. 4, § 39 SGB II; §§ 122, 347, 355 AO; „ein Monat“, „vierter Tag“, „drei Termine“). „kann“ bleibt überall „kann“ (keine Zusage, keine Verschärfung). fa, fa-AF, ps in Höflichkeitsform. Sie-Fassungen (de, einfach, tr, ru, uk, pl, ro, fr) sinngleich. | – | keine | § 32 SGB II (wiederholt, 30 %, ein Monat), § 7b Abs. 4 SGB II (drei aufeinanderfolgende Meldeaufforderungen), gesetze-im-internet.de |
| `bp.abgeben.amt` fachlich richtig: Widerspruch schriftlich, in elektronischer Form (qualifizierte Signatur) bzw. schriftformersetzend oder zur Niederschrift; eine einfache E-Mail genügt nicht. „in der Regel“ ist richtig, weil das Schreiben an die Pflegekasse nicht immer ein Widerspruch ist. | – | keine | § 84 Abs. 1 SGG; § 70 Abs. 1 VwGO; § 36a Abs. 2, 2a SGB I, gesetze-im-internet.de |
| Einfache Sprache, 6 Hinweise „Nicht geprüft“ (`src/lang/einfach/brief/brief.json`): inhaltlich gleich dem Standardtext; § 6a Abs. 8 BKGG (6 Monate), § 82a SGB XII, § 259 BGB, 150/300 € unverändert. | – | keine | Abgleich mit `erweiterungen/bescheid-*.js`, `nebenkosten.js` |

Offen: (1) Somali, Paschtu, Dari, Persisch, Arabisch weiter nicht muttersprachlich geprüft. (2) Knöpfe am Schreiben („Als PDF teilen“, „Drucken“, „PDF speichern“, `src/app.js` `schreibenKnopf`) sind fest deutsch im Code; nicht Teil dieser Prüfung.

## Prüfvermerk (02.12.2026): Bescheid-Prüfung Privat / Profi aus PR #230

Unabhängige Prüfung. Gesetzestexte abgerufen am 02.12.2026 auf gesetze-im-internet.de. BGH I ZR 113/20 wurde nicht erneut abgerufen (Stand: Projektunterlage `docs/PRUEFUNG-ANWALT.md`).

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Nebenkosten, Privatansicht: Die Befunde enthielten weiter die rechtliche Einordnung des Einzelfalls („ist nicht umlagefähig“, „trägt der Vermieter“, „darf um 15 % gekürzt werden, hier … €“, „müssen neu berechnet werden“), dazu der Hinweis „entfällt die Nachzahlung voraussichtlich ganz“, die Tabelle „Alle Posten mit Bewertung“ und „Strittige Posten erst mit dem Vermieter klären“. | hoch | Jeder Befund hat eine neutrale Fassung (`neutral` in `erweiterungen/nebenkosten.js`): nur Eingabe und allgemeine Regel. Privat: keine Hinweise zum Ausgang, Tabelle „Alle Posten“ nur mit „prüfen lassen“, neuer Text `pb.nk.abr` (13 Sprachen, Einfache Sprache). Profi unverändert. | § 2 Abs. 1 RDG; § 556 Abs. 3 BGB; § 1 Abs. 2, § 2 BetrKV; § 7 Abs. 1 HeizkostenV |
| Einwendungsfrist des Mieters wurde bis zum Monatsende gerechnet (Zugang 10.06.2026 → 30.06.2027). Das Gesetz sagt „bis zum Ablauf des zwölften Monats nach Zugang“. Die taggenaue Lesart (10.06.2027) ist die frühere; ein zu spätes Datum kostet den Mieter alle Einwände. Welche Lesart die Gerichte anwenden, habe ich amtlich nicht belegen können: taggenau ist die sichere Seite. | hoch | `einJahrNach` (taggenau, 29.02. → 28.02.) für `fristen.einwendungBis`; überall „in der Regel nur bis …“. Die Abrechnungsfrist des Vermieters bleibt beim Monatsende (für den Mieter die vorsichtige Seite). | § 556 Abs. 3 Satz 5 und 6 BGB; § 188 Abs. 2 BGB |
| Kinderzuschlag, Frist vorbei: Der Kasten sagte „Ist der Bescheid falsch, muss die Stelle ihn auch jetzt noch ändern“ und „höchstens für 4 Jahre“. Beim Kinderzuschlag muss die Familienkasse nur für die Zukunft zurücknehmen; für die Vergangenheit entscheidet sie nach Ermessen. | hoch | Neuer Text `bp.vb.kiz` (13 Sprachen, Einfache Sprache) ersetzt beim Kinderzuschlag `bp.vb.sonst.t`; der Absatz „Wie weit zurück gibt es Geld?“ entfällt dort. Quellenzeile um § 11 Abs. 5 BKGG ergänzt. Der Antrag selbst bleibt „nach § 44 SGB X“ (gilt mit dieser Abweichung). | § 11 Abs. 5 BKGG; § 44 Abs. 1 und 4 SGB X |
| Fristwahrender Widerspruch und Überprüfungsantrag (Privat) enthielten „… mir die zustehenden Leistungen in richtiger Höhe nachzuzahlen“ bzw. „zurückzunehmen, soweit er rechtswidrig ist“. Das unterstellt eine Bewertung und passt nicht zu jedem Bescheid (z. B. Rückforderung). | mittel | Im fristwahrenden Schreiben entfällt der Satz: Widerspruch bzw. Überprüfungsantrag, „Die Begründung reiche ich nach.“, Bitte um Eingangsbestätigung. Profi unverändert. | § 2 Abs. 1 RDG; § 84 SGG; § 44 SGB X |
| Rechtsgrundlage der Überprüfung je Leistung: § 44 SGB X gilt auch für Wohngeld und Kinderzuschlag, weil Wohngeldgesetz und Bundeskindergeldgesetz besondere Teile des Sozialgesetzbuchs sind. §§ 48, 51 VwVfG sind nicht einschlägig. Beim Wohngeld bleiben nur Widerspruch und Klage nach der VwGO (Hinweis `fri.wid.wg` vorhanden). | kein Fehler | keine | § 68 Nr. 9 und 10 SGB I; § 44 SGB X |
| Kinderzuschlag-Hinweise in der Privatansicht: „Dann ist ein … höherer Kinderzuschlag richtig.“ | niedrig | „Dann kann ein … höherer Kinderzuschlag herauskommen.“ | § 2 Abs. 1 RDG |
| Pflege: Überschrift „Wo das Gutachten zu niedrig ist“ und „Mit diesen Änderungen ergäbe sich Pflegegrad X“ lasen sich als Bewertung durch SoLo. | mittel | „Wo du es anders einschätzt als das Gutachten“; „Nach deinen Angaben ergäbe die Punkte-Rechnung Pflegegrad X. Ob das so ist, entscheidet die Pflegekasse nach einer neuen Begutachtung.“ | § 2 Abs. 1 RDG; § 15 SGB XI |
| Pflege-Widerspruch und Antrag auf Höherstufung bleiben in der Privatansicht mit Begründung. Einschätzung: vertretbar. Die Begründung besteht nur aus eigenen Angaben (eigene Stufe je Kriterium, eigener Alltagstext); SoLo zählt die Punkte nach der gesetzlichen Tabelle zusammen und prüft weder das Gutachten noch die Angaben rechtlich. Der Antrag auf Höherstufung ist ein gewöhnlicher Leistungsantrag. Restrisiko: Die Liste wird aus dem Vergleich mit dem Gutachten vorbelegt, und das Schreiben nennt einen Ziel-Pflegegrad. Das gehört in die Anwaltsfrage A1. | offen (Anwalt) | keine Umstellung auf fristwahrend; Wortlaut entschärft (Zeile darüber) | § 2 Abs. 1 RDG; § 33 Abs. 1 SGB XI; § 15 SGB XI |
| Test `test/test-profi-dom.js`: Sie-Ebene nicht geprüft; Nebenkosten nur auf „Fehler|strittig“; deutsche Liste ohne „rechtswidrig“, „zu viel“, „zu hoch“, „nicht umlagefähig“, „entfällt“. | mittel | Sie-Ebene aufgenommen, deutsche Liste erweitert, ganze Nebenkosten-Ansicht (auch verspätete Abrechnung), Hinweistext je Schreiben, Kinderzuschlag-Kasten. Die Wortlisten der anderen Sprachen bleiben Stichproben; sie ersetzen keine muttersprachliche Prüfung. | – |
| `docs/STORE-START.md`, `docs/STORE-START-SPRACHEN.md`: keine Formulierung „hilft beim Widerspruch“ oder „zu deinen Lasten“ gefunden. Privat-Texte `pb.*`, `bp.jc.was`, `home.brief.t`, `pl.*` (Deutsch, Einfache Sprache, Sie-Ebene, Stichprobe en/tr/ar/uk/fr): neutral. | kein Fehler | keine | – |

Offen: (1) Ein Überprüfungsantrag ganz ohne Begründung kann von der Stelle ohne Sachprüfung abgelehnt werden; `pb.ue.t` sagt nur „reiche sie nach“. Rechtsprechung dazu nicht amtlich abgerufen, daher nicht in den Text aufgenommen. (2) `pb.wid.t` „Er wahrt die Frist“ gilt nur, wenn das Schreiben unterschrieben und rechtzeitig bei der Stelle ankommt; steht in der Frist-Zeile daneben nur als Datum. (3) Neue Übersetzungen (`bp.vb.kiz`, `pb.nk.abr`) sind nicht muttersprachlich geprüft.

Nachtrag 02.12.2026 (zweiter PR zu #230): Die offenen Punkte (1) und (2) sind erledigt. (1) `pb.ue.t` endet mit „Ohne Begründung weiß die Stelle nicht, was sie prüfen soll.“ – bewusst ohne Aussage zu Erfolgsaussichten und ohne Rechtsprechungszitat. (2) `pb.wid.t`: „Er wahrt die Frist, wenn er unterschrieben ist und vor Fristende bei der Stelle ankommt.“ (§ 84 Abs. 1 SGG, § 70 Abs. 1 VwGO: schriftlich, Eingang bei der Stelle). Je 13 Sprachen, Einfache Sprache, Sie-Ebene; nicht muttersprachlich geprüft.
