# Landkarte aller Funktionen und Abläufe

Automatisch erzeugt von `node tools/landkarte.js --schreiben` (Stand 2026-12-26). Nicht von Hand ändern. Abläufe von Hand in `docs/ABLAEUFE.md`.

Ziel (Qualitätstor Punkt 1, Vorgabe David 13.12.2026): **jede Funktion und jeder Ablauf mit Test, 100 %**. Eine Funktion gilt als getestet, wenn ihre id bzw. ihr Schlüssel in einer Testdatei steht, die wirklich läuft (456 Dateien: Testlisten, npm-Skripte, Workflows, Prüfbibliothek und ihre Hilfsdateien). Das heißt: Ein Test spricht die Funktion gezielt an. Ob er sie richtig prüft, misst die Mutationsquote (`fallbibliothek-mutation.yml`).

## Kurz

Pflicht (Qualitätstor, Schwelle 100 %) nur für die ausgelieferte Fassung: **Start-Version** (Entscheidung David 13.12.2026). Die anderen Fassungen werden nicht mehr ausgeliefert; ihre Werte stehen nur zur Information da (gemeinsamer Code).

| Fassung | ausgeliefert | Funktionen | davon mit Test | Abdeckung Funktionen | Abläufe | davon mit Test am Stück | Abdeckung Abläufe |
|---|---|---|---|---|---|---|---|
| Start-Version | ja (Pflicht) | 535 | 535 | **100 %** | 31 | 31 | **100 %** |
| Vollversion | nicht ausgeliefert | 568 | 559 | 98.4 % | 28 | 22 | 78.6 % |
| SoLo Pflege & Rente | nicht ausgeliefert | 497 | 496 | 99.8 % | 17 | 11 | 64.7 % |

Ausgeblendete Teile einer Fassung (Start: Geld und Schulden, Ich ziehe aus; Pflege & Rente: dieselben und die ausgeblendeten Startkacheln) zählen dort nicht.

## Nach Art

| Art | Anzahl (alle Fassungen) | mit Test | Abdeckung |
|---|---|---|---|
| Ansicht | 14 | 14 | 100 % |
| Unterseite | 8 | 8 | 100 % |
| Startkachel | 9 | 9 | 100 % |
| Bedienelement | 377 | 375 | 99.5 % |
| Bedienelement (dynamisch) | 120 | 110 | 91.7 % |
| Briefart | 12 | 12 | 100 % |
| Leistung (Karte) | 32 | 32 | 100 % |
| Brief-Erweiterung | 13 | 13 | 100 % |

## Je Bereich und Fassung

| Bereich | Start-Version | Vollversion | SoLo Pflege & Rente |
|---|---|---|---|
| Allgemein (src/aenderung-app.js) | 100 % (2/2) | – | – |
| Allgemein (src/app.js) | 100 % (34/34) | 100 % (34/34) | 97.3 % (36/37) |
| Allgemein (src/arbeitsplatz.js) | 100 % (3/3) | – | – |
| Allgemein (src/stat-beratung.js) | 100 % (6/6) | 100 % (6/6) | – |
| Beratung und Weitergabe | 100 % (28/28) | 100 % (28/28) | 100 % (17/17) |
| Brief prüfen | 100 % (222/222) | 100 % (222/222) | 100 % (225/225) |
| Einstellungen | 100 % (41/41) | 100 % (41/41) | 100 % (41/41) |
| Geld und Schulden | – | 73.5 % (25/34) | – |
| Ich ziehe aus | – | 100 % (3/3) | – |
| Leistungs-Check | 100 % (120/120) | 100 % (119/119) | 100 % (103/103) |
| Mein Ordner | 100 % (18/18) | 100 % (18/18) | 100 % (15/15) |
| Pflege | 100 % (4/4) | 100 % (4/4) | 100 % (4/4) |
| Pflege & Rente (Einstieg) | – | – | 100 % (1/1) |
| Rahmen (Kopf, Leiste, Blätter) | 100 % (47/47) | 100 % (47/47) | 100 % (46/46) |
| Start | 100 % (9/9) | 100 % (11/11) | 100 % (7/7) |
| Suche | 100 % (1/1) | 100 % (1/1) | 100 % (1/1) |

## Die größten Lücken

| Bereich | ungetestet | Beispiele |
|---|---|---|

## Ausnahmen

Funktionen ohne eigenen Nutzerablauf, begründet in `tools/landkarte.js` (AUSNAHMEN, höchstens 3 %). Sie zählen nicht mit.

| Funktion | Grund |
|---|---|
| `id:an-text` | Nur auf der eigenständigen Vorschau-Seite (erweiterungen/vorschau.html) bedienbar: In der App blendet src/app.js den Kasten #an-eingabe beim Start immer aus, das Einlesen oben in „Brief prüfen“ liest den Brief (getestet: [ks-foto], [kette-brief]). |
| `id:an-lesen` | Gehört zu #an-eingabe (siehe an-text): in der App immer ausgeblendet, kein Nutzerablauf; die Fristsuche im Brief läuft über das Einlesen oben (getestet: [kette-brief], [ks-frist]). |

## Abläufe

| Nr | Ablauf | Rollen | Start-Version | Vollversion | SoLo Pflege & Rente | Test |
|---|---|---|---|---|---|---|
| A01 | Leistungs-Check bis zur Antragsmappe | privat | ✅ | ✅ | ✅ | `test/e2e-rundgang.js` (voll); `test/e2e-variante-kinder.js` (pflege); `test/test-kette-check.js` (start) |
| A02 | Antrag, Bescheid, Widerspruch (privat) | privat | ✅ | ✅ | ✅ | `[kette-bescheid]` |
| A03 | Antrag, Bescheid, Widerspruch (Beratung) | berater | ✅ | ✅ | – | `[kette-bescheid]` |
| A04 | Brief, Frist, Erinnerung | privat | ✅ | ✅ | ✅ | `test/test-kette-brief.js`; `[ks-frist]` (start) |
| A05 | Brief einlesen (Foto/PDF) | privat | ✅ | ✅ | ❌ | `test/e2e-pdf.js` (voll); `[ks-foto]` (start); `test/app-test.js` (start) |
| A06 | Beratung gibt an Ratsuchende weiter | berater, weitergabe | ✅ | ✅ | – | `test/test-weitergabe-dom.js` |
| A07 | Ratsuchende geben an die Beratung zurück | weitergabe, berater | ✅ | ✅ | ✅ | `[wg-rueckweg]` |
| A08 | Widerspruch über die Weitergabe | weitergabe, berater | ✅ | ✅ | ✅ | `[wg-widerspruch]` |
| A09 | Pflegegrad bis Widerspruch | privat | ✅ | ✅ | ✅ | `[kette-pflege]` |
| A10 | Pflege-Einschätzung und Höherstufung | privat | ✅ | ✅ | ✅ | `test/e2e-pflege.js` (voll); `[kette-pflege]` (start, pflege) |
| A11 | Pflege-Startkachel | privat | ✅ | ✅ | ❌ | `[pflege-ergebnis]` (voll); `test/test-pflege-start.js` (start) |
| A12 | Pflege & Rente: Einstieg | privat | – | – | ✅ | `test/e2e-variante-kinder.js` (pflege) |
| A13 | Vorgänge verwalten | privat, berater | ✅ | ✅ | ❌ | `[vorgaenge]` (voll); `[vorgang-pin-dom]` (voll); `[kette-ordner-start]` (start) |
| A14 | Profi-Lizenz und Gesprächsansicht | berater | ✅ | ✅ | – | `test/test-gespraech-dom.js`; `[kette-profi]` |
| A15 | Für Klient zusammenstellen | berater | ✅ | ✅ | – | `test/test-klient-dom.js` |
| A16 | Geld und Schulden: Krise bis Haushalt | privat | – | ❌ | – | fehlt |
| A17 | Pfändung | privat | – | ❌ | – | fehlt |
| A18 | Haushaltsbuch und Spartipps | privat | – | ❌ | – | fehlt |
| A19 | Ich ziehe aus | privat | – | ✅ | – | `[az-oberflaeche]` (voll) |
| A20 | Suche | privat | ✅ | ✅ | ✅ | `test/test-suche.js` |
| A21 | Sprache wechseln | privat | ✅ | ✅ | ❌ | `test/test-anzeige.js` (voll); `test/test-kette-check.js` (start); `[kette-ordner]` (start) |
| A22 | Einfache Sprache | privat | ✅ | ✅ | ❌ | `test/e2e-einfach.js` (voll); `[ks-einfach]` (start) |
| A23 | Große Schrift und kleine Handys | privat | ✅ | ✅ | ✅ | `test/e2e-klein.js` |
| A24 | Daten sichern und löschen | privat | ✅ | ✅ | ❌ | `test/test-sicherheit-dom.js` (voll, start); `[ks-daten]` (start); `[kette-ordner-start]` (start) |
| A25 | Meine Anträge und Untätigkeit | privat | ✅ | ❌ | – | `[ks-antraege]` (start) |
| A26 | Start-Version: nur vier Bereiche | privat | ✅ | – | – | `test/test-umfang-start-dom.js` (start) |
| A27 | Store-App ohne Netz | privat | ✅ | ✅ | ✅ | `test/app-test.js` (voll, start); `test/app-test-pflege.js` (pflege) |
| A28 | Statistik ohne Namen (Monatssummen) der Beratungsstelle | berater, weitergabe | ✅ | – | – | `[statistik-dom]` (start) |
| A29 | Werte vom Kontoauszug übernehmen | privat | ✅ | ❌ | – | `[kette-kontoauszug]` (start) |
| A30 | Ausfüllhilfe zum Antrag | privat | ✅ | ❌ | – | `[kette-ausfuellhilfe]` (start) |
| A31 | Web-App am PC oder Tablet ohne Netz | privat | ✅ | – | – | `test/e2e-pwa.js` (start) |
| A32 | Berater-Startseite „Fälle“ (Arbeitsplatz) | berater, weitergabe | ✅ | ✅ | – | `[bw-faelle]` |
| A33 | Antrag ausfüllen lassen bis zum Widerspruch | privat, berater | ✅ | – | – | `[kette-antraege]` (start); `[kette-absender]` (start) |
| A34 | Ein Haushalt, mehrere Anträge | privat, berater | ✅ | – | – | `[kette-antraege-haushalt]` (start) |
| A35 | Antrag unterbrechen und Haushalt ändern | privat | ✅ | – | – | `[kette-antraege-stoerung]` (start) |
| A36 | Heute schon Bescheid geben | privat | ✅ | – | – | `[antrag-vorab]` (start) |

## Funktionen ohne Test

Je Bereich; dahinter die Fassungen, in denen die Funktion vorkommt (Pflicht nur, wenn „start“ dabei ist). Abarbeiten: Test schreiben, der die Funktion gezielt bedient und das Ergebnis prüft (nicht nur die id nennen), dann `node tools/landkarte.js --schreiben`.

### Allgemein (src/app.js) (1)

- Bedienelement (dynamisch) `varErgMehr` (details) – pflege – src/app.js

### Geld und Schulden (9)

- Bedienelement (dynamisch) `gs-e-*` (button) – voll – src/app.js
- Bedienelement (dynamisch) `gs-klient-wechseln` (button) – voll – src/app.js
- Bedienelement (dynamisch) `hb-brief` (textarea) – voll – src/haushalt.js
- Bedienelement (dynamisch) `hb-datum` (input) – voll – src/haushalt.js
- Bedienelement (dynamisch) `hb-wieder` (input) – voll – src/haushalt.js
- Bedienelement (dynamisch) `hbFile` (input) – voll – src/haushalt.js
- Bedienelement (dynamisch) `kc-c-*` (input) – voll – src/geld.js
- Bedienelement (dynamisch) `pfKiz` (input) – voll – src/app.js
- Bedienelement (dynamisch) `sb-u-*` (input) – voll – src/geld.js

