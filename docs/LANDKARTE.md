# Landkarte aller Funktionen und Abläufe

Automatisch erzeugt von `node tools/landkarte.js --schreiben` (Stand 2026-12-28). Nicht von Hand ändern. Abläufe von Hand in `docs/ABLAEUFE.md`.

Ziel (Qualitätstor Punkt 1, Vorgabe David 13.12.2026): **jede Funktion und jeder Ablauf mit Test, 100 %**. Eine Funktion gilt als getestet, wenn ihre id bzw. ihr Schlüssel in einer Testdatei steht, die wirklich läuft (489 Dateien: Testlisten, npm-Skripte, Workflows, Prüfbibliothek und ihre Hilfsdateien). Das heißt: Ein Test spricht die Funktion gezielt an. Ob er sie richtig prüft, misst die Mutationsquote (`fallbibliothek-mutation.yml`).

## Kurz

Pflicht (Qualitätstor, Schwelle 100 %) nur für die ausgelieferte Fassung: **Start-Version** (Entscheidung David 13.12.2026). Die anderen Fassungen werden nicht mehr ausgeliefert; ihre Werte stehen nur zur Information da (gemeinsamer Code).

| Fassung | ausgeliefert | Funktionen | davon mit Test | Abdeckung Funktionen | Abläufe | davon mit Test am Stück | Abdeckung Abläufe |
|---|---|---|---|---|---|---|---|
| Start-Version | ja (Pflicht) | 545 | 543 | **99.6 %** | 31 | 31 | **100 %** |

Ausgeblendete Teile einer Fassung (Start: Geld und Schulden, Ich ziehe aus; Pflege & Rente: dieselben und die ausgeblendeten Startkacheln) zählen dort nicht.

## Nach Art

| Art | Anzahl (alle Fassungen) | mit Test | Abdeckung |
|---|---|---|---|
| Ansicht | 13 | 13 | 100 % |
| Unterseite | 8 | 8 | 100 % |
| Startkachel | 7 | 7 | 100 % |
| Bedienelement | 381 | 377 | 99 % |
| Bedienelement (dynamisch) | 97 | 91 | 93.8 % |
| Briefart | 9 | 9 | 100 % |
| Leistung (Karte) | 32 | 32 | 100 % |
| Brief-Erweiterung | 13 | 13 | 100 % |

## Je Bereich und Fassung

| Bereich | Start-Version |
|---|---|
| Allgemein (src/aenderung-app.js) | 100 % (2/2) |
| Allgemein (src/app.js) | 97.2 % (35/36) |
| Allgemein (src/arbeitsplatz.js) | 100 % (4/4) |
| Allgemein (src/pc-ansicht.js) | 50 % (1/2) |
| Allgemein (src/stat-beratung.js) | 100 % (6/6) |
| Beratung und Weitergabe | 100 % (28/28) |
| Brief prüfen | 100 % (224/224) |
| Einstellungen | 100 % (41/41) |
| Leistungs-Check | 100 % (120/120) |
| Mein Ordner | 100 % (18/18) |
| Pflege | 100 % (4/4) |
| Rahmen (Kopf, Leiste, Blätter) | 100 % (51/51) |
| Start | 100 % (8/8) |
| Suche | 100 % (1/1) |

## Die größten Lücken

| Bereich | ungetestet | Beispiele |
|---|---|---|
| Allgemein (src/app.js) | 1 | `pi-tages` |
| Allgemein (src/pc-ansicht.js) | 1 | `pcG-*` |

## Ausnahmen

Funktionen ohne eigenen Nutzerablauf, begründet in `tools/landkarte.js` (AUSNAHMEN, höchstens 3 %). Sie zählen nicht mit.

| Funktion | Grund |
|---|---|
| `id:sc-pasteBtn` | Gehört zu „Formular erklären lassen“, in der Auslieferfassung seit 02.12.2026 ausgeblendet; e2e-briefe prüft, dass der Bereich nie sichtbar wird |

## Abläufe

| Nr | Ablauf | Rollen | Start-Version | Test |
|---|---|---|---|---|
| A01 | Leistungs-Check bis zur Antragsmappe | privat | ✅ | `test/e2e-rundgang.js`; `test/test-kette-check.js` (start) |
| A02 | Antrag, Bescheid, Widerspruch (privat) | privat | ✅ | `[kette-bescheid]` |
| A03 | Antrag, Bescheid, Widerspruch (Beratung) | berater | ✅ | `[kette-bescheid]` |
| A04 | Brief, Frist, Erinnerung | privat | ✅ | `test/test-kette-brief.js`; `[ks-frist]` (start) |
| A05 | Brief einlesen (Foto/PDF) | privat | ✅ | `test/e2e-pdf.js`; `[ks-foto]` (start); `test/app-test.js` (start) |
| A06 | Beratung gibt an Ratsuchende weiter | berater, weitergabe | ✅ | `test/test-weitergabe-dom.js` |
| A07 | Ratsuchende geben an die Beratung zurück | weitergabe, berater | ✅ | `[wg-rueckweg]` |
| A08 | Widerspruch über die Weitergabe | weitergabe, berater | ✅ | `[wg-widerspruch]` |
| A09 | Pflegegrad bis Widerspruch | privat | ✅ | `[kette-pflege]` |
| A10 | Pflege-Einschätzung und Höherstufung | privat | ✅ | `test/e2e-pflege.js`; `[kette-pflege]` |
| A11 | Pflege-Startkachel | privat | ✅ | `[pflege-ergebnis]`; `test/test-pflege-start.js` (start) |
| A13 | Vorgänge verwalten | privat, berater | ✅ | `[vorgaenge]`; `[vorgang-pin-dom]`; `[kette-ordner-start]` (start) |
| A14 | Profi-Lizenz und Gesprächsansicht | berater | ✅ | `test/test-gespraech-dom.js`; `[kette-profi]` |
| A15 | Für Klient zusammenstellen | berater | ✅ | `test/test-klient-dom.js` |
| A20 | Suche | privat | ✅ | `test/test-suche.js` |
| A21 | Sprache wechseln | privat | ✅ | `test/test-anzeige.js`; `test/test-kette-check.js` (start); `[kette-ordner]` (start) |
| A22 | Einfache Sprache | privat | ✅ | `test/e2e-einfach.js`; `[ks-einfach]` (start) |
| A23 | Große Schrift und kleine Handys | privat | ✅ | `test/e2e-klein.js` |
| A24 | Daten sichern und löschen | privat | ✅ | `test/test-sicherheit-dom.js`; `[ks-daten]` (start); `[kette-ordner-start]` (start) |
| A25 | Meine Anträge und Untätigkeit | privat | ✅ | `[ks-antraege]` (start) |
| A26 | Start-Version: nur vier Bereiche | privat | ✅ | `test/test-umfang-start-dom.js` (start) |
| A27 | Store-App ohne Netz | privat | ✅ | `test/app-test.js` |
| A28 | Statistik ohne Namen (Monatssummen) der Beratungsstelle | berater, weitergabe | ✅ | `[statistik-dom]` (start) |
| A29 | Werte vom Kontoauszug übernehmen | privat | ✅ | `[kette-kontoauszug]` (start) |
| A30 | Ausfüllhilfe zum Antrag | privat | ✅ | `[kette-ausfuellhilfe]` (start) |
| A31 | Web-App am PC oder Tablet ohne Netz | privat | ✅ | `test/e2e-pwa.js` (start) |
| A32 | Berater-Startseite „Fälle“ (Arbeitsplatz) | berater, weitergabe | ✅ | `[bw-faelle]` |
| A33 | Antrag ausfüllen lassen bis zum Widerspruch | privat, berater | ✅ | `[kette-antraege]` (start); `[kette-absender]` (start) |
| A34 | Ein Haushalt, mehrere Anträge | privat, berater | ✅ | `[kette-antraege-haushalt]` (start) |
| A35 | Antrag unterbrechen und Haushalt ändern | privat | ✅ | `[kette-antraege-stoerung]` (start) |
| A36 | Heute schon Bescheid geben | privat | ✅ | `[antrag-vorab]` (start) |

## Funktionen ohne Test

Je Bereich; dahinter die Fassungen, in denen die Funktion vorkommt (Pflicht nur, wenn „start“ dabei ist). Abarbeiten: Test schreiben, der die Funktion gezielt bedient und das Ergebnis prüft (nicht nur die id nennen), dann `node tools/landkarte.js --schreiben`.

### Allgemein (src/app.js) (1)

- Bedienelement (dynamisch) `pi-tages` (details) – start – src/app.js

### Allgemein (src/pc-ansicht.js) (1)

- Bedienelement (dynamisch) `pcG-*` (details) – start – src/pc-ansicht.js

