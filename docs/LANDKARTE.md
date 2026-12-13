# Landkarte aller Funktionen und Abläufe

Automatisch erzeugt von `node tools/landkarte.js --schreiben` (Stand 2026-12-13). Nicht von Hand ändern. Abläufe von Hand in `docs/ABLAEUFE.md`.

Ziel (Qualitätstor Punkt 1, Vorgabe David 13.12.2026): **jede Funktion und jeder Ablauf mit Test, 100 %**. Eine Funktion gilt als getestet, wenn ihre id bzw. ihr Schlüssel in einer Testdatei steht, die wirklich läuft (244 Dateien: Testlisten, npm-Skripte, Workflows, Prüfbibliothek und ihre Hilfsdateien). Das heißt: Ein Test spricht die Funktion gezielt an. Ob er sie richtig prüft, misst die Mutationsquote (`fallbibliothek-mutation.yml`).

## Kurz

| Fassung | Funktionen | davon mit Test | Abdeckung Funktionen | Abläufe | davon mit Test am Stück | Abdeckung Abläufe |
|---|---|---|---|---|---|---|
| Start-Version | 476 | 390 | **81.9 %** | 21 | 3 | **14.3 %** |
| Vollversion | 511 | 419 | **82 %** | 25 | 15 | **60 %** |
| SoLo Pflege & Rente | 461 | 375 | **81.3 %** | 17 | 5 | **29.4 %** |

Ausgeblendete Teile einer Fassung (Start: Geld und Schulden, Ich ziehe aus; Pflege & Rente: dieselben und die ausgeblendeten Startkacheln) zählen dort nicht.

## Nach Art

| Art | Anzahl (alle Fassungen) | mit Test | Abdeckung |
|---|---|---|---|
| Ansicht | 14 | 14 | 100 % |
| Unterseite | 7 | 7 | 100 % |
| Startkachel | 7 | 7 | 100 % |
| Bedienelement | 339 | 268 | 79.1 % |
| Bedienelement (dynamisch) | 96 | 74 | 77.1 % |
| Briefart | 12 | 12 | 100 % |
| Leistung (Karte) | 32 | 32 | 100 % |
| Brief-Erweiterung | 13 | 13 | 100 % |

## Je Bereich und Fassung

| Bereich | Start-Version | Vollversion | SoLo Pflege & Rente |
|---|---|---|---|
| Allgemein (src/app.js) | 76.3 % (29/38) | 76.3 % (29/38) | 75.6 % (31/41) |
| Beratung und Weitergabe | 88.2 % (15/17) | 88.2 % (15/17) | 88.2 % (15/17) |
| Brief prüfen | 68.2 % (144/211) | 68.2 % (144/211) | 68.7 % (147/214) |
| Einstellungen | 95.7 % (22/23) | 95.7 % (22/23) | 95.7 % (22/23) |
| Geld und Schulden | – | 80 % (24/30) | – |
| Ich ziehe aus | – | 100 % (3/3) | – |
| Leistungs-Check | 97.5 % (116/119) | 97.5 % (116/119) | 97.1 % (100/103) |
| Mein Ordner | 81.3 % (13/16) | 81.3 % (13/16) | 84.6 % (11/13) |
| Pflege | 100 % (4/4) | 100 % (4/4) | 100 % (4/4) |
| Pflege & Rente (Einstieg) | – | – | 100 % (1/1) |
| Rahmen (Kopf, Leiste, Blätter) | 97.6 % (41/42) | 97.6 % (41/42) | 97.6 % (40/41) |
| Start | 100 % (5/5) | 100 % (7/7) | 100 % (3/3) |
| Suche | 100 % (1/1) | 100 % (1/1) | 100 % (1/1) |

## Die größten Lücken

| Bereich | ungetestet | Beispiele |
|---|---|---|
| Brief prüfen | 67 | `elFile`, `pf-pgb`, `pf-harn`, `pf-stuhl`, `pf-anschrift`, `pf-ort` |
| Allgemein (src/app.js) | 10 | `plzAendern`, `gs-klient-wechseln`, `gs-e-*`, `vgPinAendern`, `elZuWerten`, `es-teilen` |
| Geld und Schulden | 6 | `kc-c-*`, `sb-u-*`, `hb-brief`, `hb-datum`, `hb-wieder`, `hbFile` |
| Leistungs-Check | 3 | `ek2NhBtn`, `b-wohngeld`, `b-kiz` |
| Mein Ordner | 3 | `antBrief-*`, `friFeld*`, `friFeldD*` |
| Beratung und Weitergabe | 2 | `kwAusCodeNeu`, `kwAusFertig` |
| Einstellungen | 1 | `thema-hell` |
| Rahmen (Kopf, Leiste, Blätter) | 1 | `jumpBtn` |

## Abläufe

| Nr | Ablauf | Rollen | Start-Version | Vollversion | SoLo Pflege & Rente | Test |
|---|---|---|---|---|---|---|
| A01 | Leistungs-Check bis zur Antragsmappe | privat | ❌ | ✅ | ✅ | `test/e2e-rundgang.js` (voll); `test/e2e-variante-kinder.js` (pflege) |
| A02 | Antrag, Bescheid, Widerspruch (privat) | privat | ❌ | ❌ | ❌ | `[kette-bescheid]` – nicht gefunden |
| A03 | Antrag, Bescheid, Widerspruch (Beratung) | berater | ❌ | ❌ | – | fehlt |
| A04 | Brief, Frist, Erinnerung | privat | ❌ | ❌ | ❌ | fehlt |
| A05 | Brief einlesen (Foto/PDF) | privat | ❌ | ✅ | ❌ | `test/e2e-pdf.js` (voll) |
| A06 | Beratung gibt an Ratsuchende weiter | berater, weitergabe | ❌ | ✅ | – | `[weitergabe-dom]` (voll) |
| A07 | Ratsuchende geben an die Beratung zurück | weitergabe, berater | ✅ | ✅ | ✅ | `[wg-rueckweg]` |
| A08 | Widerspruch über die Weitergabe | weitergabe, berater | ✅ | ✅ | ✅ | `[wg-widerspruch]` |
| A09 | Pflegegrad bis Widerspruch | privat | ❌ | ❌ | ❌ | `[kette-pflege]` – nicht gefunden |
| A10 | Pflege-Einschätzung und Höherstufung | privat | ❌ | ✅ | ❌ | `test/e2e-pflege.js` (voll) |
| A11 | Pflege-Startkachel | privat | ❌ | ✅ | ❌ | `[pflege-ergebnis]` (voll) |
| A12 | Pflege & Rente: Einstieg | privat | – | – | ✅ | `test/e2e-variante-kinder.js` (pflege) |
| A13 | Vorgänge verwalten | privat, berater | ❌ | ✅ | ❌ | `[vorgaenge]` (voll); `[vorgang-pin-dom]` (voll) |
| A14 | Profi-Lizenz und Gesprächsansicht | berater | ❌ | ❌ | – | fehlt |
| A15 | Für Klient zusammenstellen | berater | ❌ | ✅ | – | `test/test-klient-dom.js` (voll) |
| A16 | Geld und Schulden: Krise bis Haushalt | privat | – | ❌ | – | fehlt |
| A17 | Pfändung | privat | – | ❌ | – | fehlt |
| A18 | Haushaltsbuch und Spartipps | privat | – | ❌ | – | fehlt |
| A19 | Ich ziehe aus | privat | – | ✅ | – | `[az-oberflaeche]` (voll) |
| A20 | Suche | privat | ❌ | ✅ | ❌ | `[suche]` (voll) |
| A21 | Sprache wechseln | privat | ❌ | ✅ | ❌ | `test/test-anzeige.js` (voll) |
| A22 | Einfache Sprache | privat | ❌ | ✅ | ❌ | `test/e2e-einfach.js` (voll) |
| A23 | Große Schrift und kleine Handys | privat | ❌ | ✅ | ❌ | `test/e2e-klein.js` (voll) |
| A24 | Daten sichern und löschen | privat | ❌ | ❌ | ❌ | fehlt |
| A25 | Meine Anträge und Untätigkeit | privat | ❌ | ❌ | – | fehlt |
| A26 | Start-Version: nur vier Bereiche | privat | ✅ | – | – | `test/test-umfang-start-dom.js` (start) |
| A27 | Store-App ohne Netz | privat | – | ✅ | ✅ | `test/app-test.js` (voll); `test/app-test-pflege.js` (pflege) |

## Funktionen ohne Test

Je Bereich; in Klammern die Fassungen, in denen die Funktion vorkommt. Abarbeiten: Test schreiben, der die Funktion gezielt bedient und das Ergebnis prüft (nicht nur die id nennen), dann `node tools/landkarte.js --schreiben`.

### Allgemein (src/app.js) (10)

- Bedienelement (dynamisch) `elZuWerten` (button) – start, voll, pflege – src/app.js
- Bedienelement (dynamisch) `empf-*` (textarea) – start, voll, pflege – src/app.js
- Bedienelement (dynamisch) `es-teilen` (button) – start, voll, pflege – src/app.js
- Bedienelement (dynamisch) `es-text` (textarea) – start, voll, pflege – src/app.js
- Bedienelement (dynamisch) `gs-e-*` (button) – start, voll, pflege – src/app.js
- Bedienelement (dynamisch) `gs-klient-wechseln` (button) – start, voll, pflege – src/app.js
- Bedienelement (dynamisch) `pfKiz` (input) – start, voll, pflege – src/app.js
- Bedienelement (dynamisch) `plzAendern` (button) – start, voll, pflege – src/app.js
- Bedienelement (dynamisch) `varErgMehr` (details) – pflege – src/app.js
- Bedienelement (dynamisch) `vgPinAendern` (button) – start, voll, pflege – src/app.js

### Beratung und Weitergabe (2)

- Bedienelement (dynamisch) `kwAusCodeNeu` (button) – start, voll, pflege – src/klient.js
- Bedienelement (dynamisch) `kwAusFertig` (button) – start, voll, pflege – src/klient.js

### Brief prüfen (67)

- Bedienelement `an-lesen` (button) – start, voll, pflege
- Bedienelement `an-text` (textarea) – start, voll, pflege
- Bedienelement `bs-b-schw` (input) – start, voll, pflege
- Bedienelement `bs-ber-copy` (button) – start, voll, pflege
- Bedienelement `bs-wid-copy` (button) – start, voll, pflege
- Bedienelement `bs-ww` (input) – start, voll, pflege
- Bedienelement `elFile` (input) – start, voll, pflege
- Bedienelement `ga-anschrift` (input) – start, voll, pflege
- Bedienelement `ga-b-ww` (input) – start, voll, pflege
- Bedienelement `ga-ber-copy` (button) – start, voll, pflege
- Bedienelement `ga-ber-text` (textarea) – start, voll, pflege
- Bedienelement `ga-brutto1` (input) – start, voll, pflege
- Bedienelement `ga-brutto2` (input) – start, voll, pflege
- Bedienelement `ga-g2` (input) – start, voll, pflege
- Bedienelement `ga-gr2` (input) – start, voll, pflege
- Bedienelement `ga-lohn2` (input) – start, voll, pflege
- Bedienelement `ga-lohnb2` (input) – start, voll, pflege
- Bedienelement `ga-name` (input) – start, voll, pflege
- Bedienelement `ga-ort` (input) – start, voll, pflege
- Bedienelement `ga-sonst1` (input) – start, voll, pflege
- Bedienelement `ga-sonst2` (input) – start, voll, pflege
- Bedienelement `ga-stelle` (input) – start, voll, pflege
- Bedienelement `ga-vers1` (input) – start, voll, pflege
- Bedienelement `ga-vers2` (input) – start, voll, pflege
- Bedienelement `ga-wid-copy` (button) – start, voll, pflege
- Bedienelement `ga-ww` (input) – start, voll, pflege
- Bedienelement `ga-zus2` (input) – start, voll, pflege
- Bedienelement `kz-anschrift` (input) – start, voll, pflege
- Bedienelement `kz-b1` (input) – start, voll, pflege
- Bedienelement `kz-ber-copy` (button) – start, voll, pflege
- Bedienelement `kz-ber-text` (textarea) – start, voll, pflege
- Bedienelement `kz-n1` (input) – start, voll, pflege
- Bedienelement `kz-n2` (input) – start, voll, pflege
- Bedienelement `kz-ort` (input) – start, voll, pflege
- Bedienelement `kz-plus` (button) – start, voll, pflege
- Bedienelement `kz-wid-copy` (button) – start, voll, pflege
- Bedienelement `nk-anschrift` (input) – start, voll, pflege
- Bedienelement `nk-co2` (input) – start, voll, pflege
- Bedienelement `nk-co2ab` (input) – start, voll, pflege
- Bedienelement `nk-co2fehlt` (input) – start, voll, pflege
- Bedienelement `nk-copy` (button) – start, voll, pflege
- Bedienelement `nk-faellig` (input) – start, voll, pflege
- Bedienelement `nk-kg` (input) – start, voll, pflege
- Bedienelement `nk-leist` (select) – start, voll, pflege
- Bedienelement `nk-mitpruefen` (input) – start, voll, pflege
- Bedienelement `nk-name` (input) – start, voll, pflege
- Bedienelement `nk-ort` (input) – start, voll, pflege
- Bedienelement `nk-plus` (button) – start, voll, pflege
- Bedienelement `nk-stelle` (input) – start, voll, pflege
- Bedienelement `nk-verbr` (input) – start, voll, pflege
- Bedienelement `nk-verm` (input) – start, voll, pflege
- Bedienelement `pf-anschrift` (input) – start, voll, pflege
- Bedienelement `pf-ber-copy` (button) – start, voll, pflege
- Bedienelement `pf-harn` (input) – start, voll, pflege
- Bedienelement `pf-ort` (input) – start, voll, pflege
- Bedienelement `pf-pgb` (select) – start, voll, pflege
- Bedienelement `pf-stuhl` (input) – start, voll, pflege
- Bedienelement `pf-vnr` (input) – start, voll, pflege
- Bedienelement `pf-wid-copy` (button) – start, voll, pflege
- Bedienelement `wg-ae` (input) – start, voll, pflege
- Bedienelement `wg-anschrift` (input) – start, voll, pflege
- Bedienelement `wg-ber-copy` (button) – start, voll, pflege
- Bedienelement `wg-name` (input) – start, voll, pflege
- Bedienelement `wg-ort` (input) – start, voll, pflege
- Bedienelement `wg-sb` (input) – start, voll, pflege
- Bedienelement `wg-wid-copy` (button) – start, voll, pflege
- Bedienelement (dynamisch) `ks-copy` (button) – start, voll, pflege – erweiterungen/kostensenkung.js

### Einstellungen (1)

- Bedienelement `thema-hell` (input) – start, voll, pflege

### Geld und Schulden (6)

- Bedienelement (dynamisch) `hb-brief` (textarea) – voll – src/haushalt.js
- Bedienelement (dynamisch) `hb-datum` (input) – voll – src/haushalt.js
- Bedienelement (dynamisch) `hb-wieder` (input) – voll – src/haushalt.js
- Bedienelement (dynamisch) `hbFile` (input) – voll – src/haushalt.js
- Bedienelement (dynamisch) `kc-c-*` (input) – voll – src/geld.js
- Bedienelement (dynamisch) `sb-u-*` (input) – voll – src/geld.js

### Leistungs-Check (3)

- Bedienelement `b-kiz` (input) – start, voll, pflege
- Bedienelement `b-wohngeld` (input) – start, voll, pflege
- Bedienelement `ek2NhBtn` (button) – start, voll, pflege

### Mein Ordner (3)

- Bedienelement (dynamisch) `antBrief-*` (textarea) – start, voll – src/antraege.js
- Bedienelement (dynamisch) `friFeld*` (input) – start, voll, pflege – src/fristen.js
- Bedienelement (dynamisch) `friFeldD*` (input) – start, voll, pflege – src/fristen.js

### Rahmen (Kopf, Leiste, Blätter) (1)

- Bedienelement `jumpBtn` (button) – start, voll, pflege

