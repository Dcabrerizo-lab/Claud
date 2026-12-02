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
