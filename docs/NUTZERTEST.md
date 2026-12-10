# Nutzertest mit 3–5 Personen: Leitfaden und Feedbackbogen

Stand 10.12.2026 (Fahrplan Stufe 1d). Für David: so läuft ein Test mit echten Ratsuchenden und Fachkräften, z. B. in einer Beratungsstelle
(Lebenshilfe, Caritas, Diakonie, AWO). Ziel: Stellen finden, an denen Menschen hängen bleiben. Kein Test der Person, sondern der App.

## Vorbereitung

| Was | Wie |
|---|---|
| Personen | 3–5 Ratsuchende (gemischt: älter, wenig Deutsch, wenig Handy-Erfahrung) und 1–2 Fachkräfte |
| Gerät | eigenes Handy der Person (App aus dem Store oder Test-App), sonst ein Testhandy |
| Einverständnis | mündlich: „Wir testen die App, nicht Sie. Sie können jederzeit aufhören. Wir schreiben keine Namen auf.“ |
| Echte Daten | nicht nötig. Für Briefe: Musterbrief mitbringen (keine echten Bescheide fotografieren lassen) |
| Dauer | 30–40 Minuten je Person |
| Notizen | dieser Bogen, ein Exemplar je Person; nur Kürzel (P1, P2 …) |

## Regeln für die Testleitung

- Aufgabe vorlesen, dann **schweigen**. Nicht helfen, nicht zeigen. Erst nach 2 Minuten ohne Fortschritt einen kleinen Tipp geben und notieren.
- Bitten: „Sagen Sie laut, was Sie denken.“
- Notieren, **wo** jemand zögert, falsch tippt oder ein Wort nicht versteht (wörtlich aufschreiben).

## Aufgaben für Ratsuchende (Start-Version)

| Nr. | Aufgabe (so vorlesen) | Geschafft? | Zeit | Hilfe nötig? | Was war schwer? (wörtlich) |
|---|---|---|---|---|---|
| R1 | „Finden Sie heraus, welche Hilfen Ihnen zustehen könnten.“ (eigene oder ausgedachte Angaben) | ja / teilweise / nein | | ja / nein | |
| R2 | „Wo müssten Sie das Wohngeld beantragen? Welche Unterlagen brauchen Sie?“ | | | | |
| R3 | „Sie haben diesen Brief bekommen (Musterbrief). Bis wann müssen Sie reagieren?“ | | | | |
| R4 | „Merken Sie sich diese Frist in der App.“ | | | | |
| R5 | „Stellen Sie die App auf Ihre Sprache um.“ (nur bei anderer Muttersprache) | | | | |
| R6 | „Schätzen Sie ein, welchen Pflegegrad Ihre Mutter bekommen könnte.“ (nur wenn passend) | | | | |
| R7 | „Bereiten Sie einen Antrag vor und schicken Sie ihn sich selbst.“ | | | | |
| R8 | „Gehen Sie zurück zur Startseite.“ | | | | |

## Aufgaben für Fachkräfte

| Nr. | Aufgabe | Geschafft? | Zeit | Hilfe nötig? | Was war schwer? |
|---|---|---|---|---|---|
| F1 | „Schalten Sie den Beratungsmodus ein.“ | | | | |
| F2 | „Prüfen Sie diesen Jobcenter-Bescheid (Muster) mit der Klientin.“ | | | | |
| F3 | „Zeigen Sie der Klientin das Ergebnis zweisprachig.“ (Gesprächsansicht, nur mit Lizenz) | | | | |
| F4 | „Geben Sie der Klientin die Ergebnisse auf ihr Handy weiter.“ (QR-Code) | | | | |
| F5 | „Löschen Sie alle Daten dieses Falls.“ | | | | |

## Feedbackbogen (nach dem Test, von der Person selbst oder vorgelesen)

Bitte ankreuzen: 1 = stimmt gar nicht … 5 = stimmt genau

| Aussage | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Ich habe verstanden, was die App mir sagen will. | ☐ | ☐ | ☐ | ☐ | ☐ |
| Die Wörter waren einfach. | ☐ | ☐ | ☐ | ☐ | ☐ |
| Ich wusste immer, wo ich bin und wie ich zurückkomme. | ☐ | ☐ | ☐ | ☐ | ☐ |
| Ich vertraue den Angaben der App. | ☐ | ☐ | ☐ | ☐ | ☐ |
| Ich würde die App wieder benutzen. | ☐ | ☐ | ☐ | ☐ | ☐ |
| Ich würde die App Freunden oder Familie empfehlen. | ☐ | ☐ | ☐ | ☐ | ☐ |
| (Fachkräfte) Die App spart mir in der Beratung Zeit. | ☐ | ☐ | ☐ | ☐ | ☐ |
| (Fachkräfte) Unsere Einrichtung würde dafür bezahlen. | ☐ | ☐ | ☐ | ☐ | ☐ |

Offene Fragen:

1. Was hat Ihnen am besten gefallen?
2. Was hat Sie geärgert oder verwirrt?
3. Welches Wort oder welcher Satz war unklar?
4. Was fehlt Ihnen?
5. (Fachkräfte) Was müsste die App können, damit Ihr Träger sie kauft? Was wäre ein fairer Preis pro Beraterin/Berater und Jahr?

Angaben zur Person (freiwillig, ohne Namen): Alter etwa ___ · Muttersprache ___ · Handy: wenig / mittel / viel genutzt · Ratsuchende / Fachkraft

## Auswertung

- Je Aufgabe zählen: geschafft ohne Hilfe / mit Hilfe / nicht geschafft.
- Alles, woran **2 oder mehr Personen** hängen geblieben sind, kommt in die nächste Sitzung als Auftrag („Nutzertest: …“).
- Unklare Wörter wörtlich an Claude geben: Sie kommen in die Einfache Sprache bzw. in die Übersetzungen.
- Ausgefüllte Bögen nicht ins Repo und nicht in den Chat mit Namen; nur die zusammengefasste Auswertung.

## Muttersprachliche Prüfung (dazu)

`node tools/sprachpruefung-export.js <Ordner> [ar tr uk ru fa-AF]` schreibt je Sprache eine Tabelle (Excel/LibreOffice): Deutsch und
Übersetzung nebeneinander, Spalten für „Fehler?“, „Bessere Fassung“, „Anmerkung“. Spalte „Vorrang“: 1 = in der Start-Version sichtbar
(zuerst prüfen), 2 = Bereiche, die noch ausgeblendet sind. `uebersicht.csv` nennt die Wörter je Sprache (für Angebote).
Die ausgefüllten Tabellen an Claude geben: Korrekturen werden eingearbeitet und als Test verankert.
