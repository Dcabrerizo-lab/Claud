# Prüfbibliothek

Stand 12.12.2026 (Auftrag David: „Übernehme alles in eine Prüfbibliothek, was es besser und günstiger macht“).
Die Prüfbibliothek sammelt **jede wiederkehrende Prüfung genau einmal** – aus Tests, Workflows, Freigabe-Checkliste,
Entwurfs-Prüfliste, Nutzertest und den Funden der Verkaufsreife-Prüfungen. Sie zeigt, was der Rechner von selbst prüft und was
noch ein Mensch oder Prüf-Agent tun muss. Grundlage ist die **Prüfpyramide nach Risiko** (unten).

| Was | Wo |
|---|---|
| Katalog (alle Prüfungen) | `test/pruefbibliothek/katalog.json` |
| Wächter für den Katalog | `test/test-pruefbibliothek-katalog.js` (Marke `pb-katalog`, läuft bei jedem `npm test`) |
| Wochenlauf | `.github/workflows/pruefbibliothek.yml` („Prüfbibliothek“), sonntags 05:43 UTC und von Hand |
| Werkzeug (Bericht, Rest-Prüfauftrag, Zählung) | `tools/pruefbibliothek.js` |
| Befund | Issue mit Label `pruefung-bibliothek` (zeigt `tools/sitzung-start.sh` zu Beginn jeder Sitzung) |
| Landkarte (Funktionen und Abläufe mit Test) | `tools/landkarte.js`, Abläufe `docs/ABLAEUFE.md`, Bericht `docs/LANDKARTE.md` + `test/pruefbibliothek/landkarte.json`, Test `test/test-landkarte.js` (Marke `landkarte`) |

## Der Katalog in Zahlen (12.12.2026)

| Art | Anzahl | Bedeutung |
|---|---|---|
| automatisch | 105 | läuft auf GitHub ohne Zutun (2 davon „im Bau“: Prüfbibliothek Oberfläche und Inhalte) |
| teilweise | 9 | Rechner prüft einen Teil, Rest macht Claude, ein Prüf-Agent oder David |
| manuell | 35 | nur ein Mensch oder Prüf-Agent kann es beurteilen (16 davon: Entwurfs-Prüfliste) |
| Lücke | 3 | sollte geprüft werden, es gibt aber noch keinen Weg (main-Schutz, Startzeit auf schwachem Gerät, Store-Bilder) |

Geschätzt **etwa drei Viertel** aller Prüfungen laufen automatisch. Anzahl je Bereich: `node tools/pruefbibliothek.js --zaehlen`.

Jeder Eintrag hat: Bereich (Rechnen/Recht, Brief/Fristen, Pflege, Bedienung, Sprachen, Technik/Sicherheit, Store, Rechtstexte/Vertrieb),
Prüfung in Laiensprache, Herkunft, Art, Risiko (Beträge/Recht/Datenschutz = hoch, Text/Optik = niedrig), Tests, Fassungen (Start, Voll,
Pflege), wer prüft, Stufe der Prüfpyramide, wann, und bei Handarbeit: warum nicht automatisch.

## Die Prüfpyramide nach Risiko (verbindlich seit 12.12.2026)

| Stufe | Wer | Was | Wann | Kostet Guthaben? |
|---|---|---|---|---|
| 1 | GitHub | Tests, Fallbibliothek, Prüfbibliothek, amtliche Rechner, schwere Tests | bei jeder Änderung, wöchentlich, vor jeder Version | nein |
| 2 | Opus (ein Prüfer je PR) | **nur die Änderung**: vorbereiteter Prüfauftrag mit Diff und betroffenen Regeln/Fällen; verlässt sich auf grüne CI, prüft Begründung und Quellen, wiederholt keine Tests | je PR mit Risiko hoch oder mittel | wenig |
| 3 | Fable | **nur Rechtsprüfung**: Regeln, Beträge, Grenzen, Fristen, Rechtsaussagen | bei Gesetzesänderung (Gesetzes-Wächter) und einmal vor jeder Version | ja, eng begrenzt |
| 4 | Opus | Urteilsfragen (Verständlichkeit, Ton, Markt, Store-Regeln) mit Rest-Prüfauftrag + Unterschied seit der letzten Prüfung | nur vor einer Version | mittel |
| 5 | David | echte Geräte, echte Nutzer, Muttersprachler, Verträge/Anwalt | vor einer Version bzw. einmalig | – |

- **Prüftiefe nach Risiko:** hoch = volle Pyramide; mittel = Tests + Opus je PR; **niedrig = nur Tests, kein Agent.**
- **Mutationsquote als Messwert:** neue Prüfarbeit nur dort, wo eingebaute Fehler nicht gefunden werden (`fallbibliothek-mutation.yml`, `docs/FALLBIBLIOTHEK-ABDECKUNG.md`).
- **Jeder Fund wird ein Test und ein Katalogeintrag** (oder ergänzt einen vorhandenen). Der Katalog-Test wird rot, wenn eine laufende Testdatei in keinem Eintrag steht.
- **Wöchentliche Prüf-Sitzung:** montags eine geplante Sitzung liest den Wochenbericht und die offenen `pruefung-*`-Issues; ohne Funde endet sie sofort.

## Reihenfolge vor jeder Reife-, Verkaufsreife- oder Vertriebsreife-Prüfung (Pflicht, Vorgabe David 12.12.2026)

1. **Stufe 1 komplett:** Prüfbibliothek von Hand starten (Actions → „Prüfbibliothek“ → Run workflow, `ci_erzwingen` an; baut alle drei Fassungen, CI neu),
   dazu der Abgleich mit den amtlichen Rechnern (`gross-abgleich.yml`, `gross-schwer.yml`) und die schweren Tests (`schwer.yml`), die Freigabe-Prüfung (`freigabe.yml`).
2. **Stufe 3:** Fable-Rechtsprüfung (nur Regeln, Beträge, Grenzen, Fristen, Rechtsaussagen; Rest-Prüfauftrag Stufe 3).
3. **Alle roten Funde beheben** (jeder Fund wird Test + Katalogeintrag), Stufe 1 danach wieder grün.
4. **Erst dann die Reifeprüfung (Stufe 4):** Opus nur für Urteilsfragen und Neues seit der letzten Prüfung (Rest-Prüfauftrag Stufe 4 + `git log`).
5. Davids Teil (Stufe 5): Geräte, Nutzer, Store-Vorprüfung (`docs/FREIGABE-CHECKLISTE.md` Schritte 2–4).

## Was automatisch läuft und wann

| Wann | Was | Workflow |
|---|---|---|
| bei jeder Änderung (PR, Push auf main) | Regeltests, Oberflächentests, Browser- und App-Tests, Android-Bau (Voll und Pflege), Lint; bei Oberflächen-PRs 390 px | `ci.yml` |
| bei Regeländerung auf main | Raster, Logik, Mutationstest | `schwer-regeln.yml` |
| sonntags 02:37 | 3 Mio. Haushalte, 1 Mio. Logik, Pflege-Gegenrechnung 2 Mio., Mutationstest, Browser, Android-Emulator mit Netzmitschnitt, Fototest, iOS | `schwer.yml` |
| sonntags 03:17 | Mutationsmessung der Fallbibliothek | `fallbibliothek-mutation.yml` |
| **sonntags 05:43** | **Prüfbibliothek: drei Fassungen bauen, CI nur wenn nötig, Bericht mit Ampel, Issue bei Rot** | `pruefbibliothek.yml` |
| montags | Sicherheit der Abhängigkeiten (02:41), Link-Prüfung (03:41), Gesetzes-Wächter (04:23) | je eigener Workflow |
| mittwochs 03:17 | Bildvergleich 13 Sprachen | `bildvergleich.yml` |
| monatlich (3.) | amtliche Rechner unverändert? Zuständige Stellen neu abrufen | `amtliche-rechner.yml`, `behoerden-pvog.yml` |
| vor jeder Version (Claude startet) | Freigabe-Prüfung 10–15, großer Abgleich amtliche Rechner | `freigabe.yml`, `gross-*.yml` |

Der Wochenlauf **wiederholt keine Tests**: Hat der letzte vollständige CI-Lauf auf main denselben Code geprüft, ist grün und höchstens 7 Tage alt, zählt
sein Ergebnis. Sonst ruft er `ci.yml` auf. Ergebnisse der anderen Workflows liest er aus deren letztem Lauf auf main (zu alt = gelb).

**Bericht lesen** (Zusammenfassung des Laufs bzw. Issue, Artefakt `pruefbibliothek-bericht`): 🟢 grün · 🟡 ansehen (veraltet, nicht gelaufen, Test im Bau)
· 🔴 rot: vor dem nächsten Bau beheben · ⚪ läuft nur auf Anstoß (vor einer Version) oder nur bei PRs · ✋ von Hand. Unter „Rote Prüfungen“ steht je Prüfung,
welcher Test oder Job rot war (bei Testlisten die genaue Zeile).

## Wer macht was

| Automatisch auf GitHub | Macht Claude in der Sitzung | Macht David |
|---|---|---|
| alle Einträge „automatisch“ (Stufe 1), z. B. Rechnen gegen unabhängige Referenz und amtliche Rechner, Fallbibliothek, Fristen und Rechtsbehelfe, Pflegegrad, Sprachen (Zahlen, Vollständigkeit, Sie-Form), Sicherheit, Netzmitschnitt, Bildvergleich, Store-Texte | Befunde abarbeiten (rote Prüfungen, `pruefung-*`-Issues); Gesetzes-Wächter lokal für ~220 Normen (wöchentlich); PVOG-PR anlegen; überlebende Mutationen in Fälle umsetzen; Prüf-Agenten beauftragen (Opus je PR, Fable Recht, Opus Urteilsfragen) | echte Geräte (Punkt 16), Nutzertest mit 3–5 Personen (Punkt 17), Store-Vorprüfung (Punkt 18), Muttersprachler, Verträge/Anwalt, Freigabe der Fallbibliothek |

## Landkarte: Sind wirklich alle Funktionen und Abläufe getestet? (13.12.2026)

Auftrag David: „Wie kann man sicher sein, dass wirklich alle Fehler gefunden werden?“ – Qualitätstor Punkt 1 (CLAUDE.md): Landkarte zu 100 % mit Test.

| Was | Wie |
|---|---|
| Funktionen | `tools/landkarte.js` liest die drei Builds und den Quelltext (Bereich dynamischer Elemente aus `src/app.js` nach der erzeugenden Funktion, z. B. `spRender` → Geld und Schulden): Ansichten, Unterseiten, Startkacheln, Knöpfe/Felder mit id (auch dynamisch erzeugte aus `src/*.js`, `erweiterungen/*.js`), Briefarten, Leistungen (`test/karten.js`), Brief-Erweiterungen – je Fassung, ausgeblendete Bereiche zählen nicht |
| getestet | id bzw. Schlüssel steht in einer Testdatei, die wirklich läuft (Testlisten, npm-Skripte, Workflows, Prüfbibliothek und ihre Hilfsdateien). Allgemeine Klicktests (Zufall, Klick-Vollabdeckung) zählen nicht |
| Abläufe | `docs/ABLAEUFE.md`: jede Nutzerreise mit Rollen (privat/berater/weitergabe), Fassungen und dem Test, der sie **am Stück** abdeckt (`[marke]` oder Datei; `fehlt`) |
| Bericht | `node tools/landkarte.js --schreiben` → `docs/LANDKARTE.md` (Prozent je Fassung und Bereich, größte Lücken, Ausnahmen, Liste ohne Test); der Wochenbericht zeigt beide Prozentwerte der ausgelieferten Fassung mit Ampel (🟢 100 %, 🔴 unter der Schwelle) |
| Schwelle | `SCHWELLE = 100` in `tools/landkarte.js`, nur für `AUSGELIEFERT` (zurzeit nur `start`, „Eine App“, David 13.12.2026). `test/test-landkarte.js` wird rot, sobald in Start eine Funktion oder ein Ablauf ohne Test dazukommt. Voll und Pflege & Rente werden berechnet und als „nicht ausgeliefert“ gezeigt |
| Ausnahmen | `AUSNAHMEN` in `tools/landkarte.js`: nur Funktionen ohne eigenen Nutzerablauf, je mit Grund (steht auch in `landkarte.json` und `docs/LANDKARTE.md`); höchstens `AUSNAHMEN_MAX` = 3 %; eine Ausnahme, die inzwischen einen Test hat, macht den Test rot (streichen) |
| Fassungs-Schalter | Testdateien mit `FASSUNG_START` (Argument `start`) oder `SOLO_DATEI` zählen für Start nur, wenn sie irgendwo wirklich so laufen (Zeile `node test/x.js start` in `test/listen/*.txt`, npm-Skript, Workflow) |

Grenze: Die Landkarte misst, ob ein Test eine Funktion **anspricht**, nicht ob er sie richtig prüft. Das misst die Mutationsquote (Qualitätstor Punkt 3).

## Qualitätstor: Zufallsreisen, Grundregeln, Mutationstest Abläufe (13.12.2026)

Auftrag David: Qualitätstor Punkte 3 und 9 (CLAUDE.md). Alles läuft auf GitHub, ohne Guthaben.

| Was | Wie | Wann |
|---|---|---|
| Zufallsreisen (Punkt 9) | `test/test-zufallsreisen.js` [`zufallsreisen`]: bedient die App (JSDOM, alle drei Fassungen) zufällig, aber nachstellbar; nach **jedem** Schritt Prüfregeln R1–R6 (Skriptfehler, Daten verloren, fremder Vorgang sichtbar, Sprachreste, Weg zurück, leere Seite). Fund nachstellen: `node test/test-zufallsreisen.js <fassung> <startwert> [schritte]` (steht in der Fehlermeldung) | jede Änderung 3 × 3 × 200 Schritte (`test/listen/oberflaeche.txt`); sonntags 8 × 1.000 je Fassung |
| Grundregeln | `test/test-grundregeln.js` [`grundregeln`]: Regeln, die für jeden Zufallsfall gelten (Sprache egal, Weitergabe hin und zurück, Bescheid = eigene Rechnung, Widerspruch vollständig) | jede Änderung 30 Fälle je Teil (`test/listen/regeln.txt`); sonntags 300 |
| Mutationstest Abläufe (Punkt 3) | `tools/mutation-ablaeufe.js`: baut Fehler in `src/weitergabe.js`, `src/klient.js`, `erweiterungen/vorschau.js`, `erweiterungen/widerspruch.js`, `src/fristen.js`, `src/vorgaenge.js` (Vergleiche umkehren, Bedingungen negieren, `&&`/`\|\|`, Werte vertauschen), baut neu, lässt die Ablauf-Tests laufen (`test-kette-*`, `test-weitergabe-*`, Zufallsreisen, Grundregeln). Quote = entdeckt / geprüft, Überlebende mit Datei:Zeile | sonntags und auf Knopfdruck (`mutation-ablaeufe.yml`, 4 Teile, 64 Fehler, Startwert = Laufnummer); Issue `pruefung-mutation-ablaeufe` bei Quote unter 90 % |

**Teil (c) Bescheid-Prüfung** ist scharf (`WARTET_AUF_KETTE_BESCHEID = false`, seit `claude/kette-bescheid` zusammengeführt ist): ein Fund ist rot.
**Überlebende Mutation abarbeiten:** Ablauf-Test ergänzen, der genau diesen Fehler merkt (oder als gleichwertig begründen, z. B. reine Ausgabe in der Konsole); jeder Fund wird Test + Katalogeintrag.

**Bewertung seit 14.12.2026 (Entscheidung David):** Gemessen wird die **Gesamtquote eines Laufs über alle Teile (mindestens 90 %)**, nicht jeder Teil einzeln; dafür größere Probe: **128 Fehler je Lauf** (4 Teile × 32, vorher 64). Die Teile schreiben `mutation-ablaeufe-<n>.json` (`MUT_JSON`, Teilquote ohne Bewertung, `MUT_MINDEST=0`); der Job „Gesamtquote“ fasst sie mit `MUT_GESAMT=<ordner>` zusammen (rot, wenn ein Teil fehlt oder die Gesamtquote unter 90 % liegt) und liefert den Bericht fürs Issue.

**Seit 14.12.2026 (Issue #357):**
- Testsatz: neben `test-kette-*`, `test-weitergabe-*`, Zufallsreisen und Grundregeln auch die Oberflächen-Tests genau dieser Module (`test-fristen-dom`, `test-vorgaenge-app`, `test-vorgang-pin-dom`, `test-vorgang-wechsel-dom`, `test-klient-dom`, `test-gespraech-dom`, `test-profi-dom`, `test-statistik-dom`, `test-ansicht-ratsuchende`, `test-ansicht-rs-leck`) und die schnellen Modultests `test-fristen`, `test-fristen-sprachneutral`, `test-vorgaenge`, `test-vorgang-pin`.
- Ein roter Test wird **allein bestätigt** (ohne Last). Ist er dann grün, war er nur wackelig (feste Wartezeiten) und zählt nicht als „entdeckt“; der Grundlauf bricht deshalb auch nicht mehr grundlos ab.
- **Gleichwertige Fehler** stehen mit Begründung in `tools/mutation-ablaeufe-gleichwertig.json` (Datei, Zeilentext statt Zeilennummer, Fehlerart, Nr. der Stelle in der Zeile). Sie werden nicht gezogen. Veraltete Einträge meldet das Werkzeug.
- Lokal nachstellen ohne Stunden Rechenzeit: `MUT_NUR="src/fristen.js:723:18" MUT_TESTS=test-kette-fristen.js MUT_PARALLEL=2 node tools/mutation-ablaeufe.js` (Spalte aus `MUT_LISTE=1`, nur die genannten Tests). Volle Läufe nur auf GitHub (Actions → „Mutationstest Abläufe“).

## Qualitätstor Optik und Technik: WebKit/Firefox, Layout-Wächter, ältere Android-Handys (13.12.2026)

Qualitätstor Punkte 7, 8 und 13 (CLAUDE.md). Alle drei laufen kostenlos auf GitHub, **nicht** im Pflicht-Check (neu); bei Rot auf main bzw. sonntags ein Issue.

| Punkt | Test (Marke) | Workflow / Liste | Prüft | Issue |
|---|---|---|---|---|
| 7 | `test/test-browser-engines.js` (`[engines]`) | `browser-engines.yml` (Matrix webkit, firefox), `test/listen/browser-engines.txt` | jede Seite der Seitenkarte aller drei Fassungen + Haupt-Abläufe am Stück (Check, Ergebnis, Antragsmappe, Brief „Text einfügen“, Frist, Mein Ordner, Weitergabe senden/empfangen, Beratungsmodus) + e2e-rundgang/-briefe/-pflege/-variante-kinder mit `BROWSER=…` | `pruefung-engines` |
| 8 | `test/test-layout-waechter.js` (`[layout]`) | `layout-waechter.yml` (6 Teile), `test/listen/layout.txt` | jede Seite × 360/768/1280 px × Schrift 100/200 % × Deutsch/Arabisch: Überlappung (Knöpfe und Text), abgeschnitten/auslaufender Text, Tippziele, seitliches Scrollen, verdeckt, Schrift unter `--fs-xs`; Zwischenstufen und Abstände Warnliste. Ergänzt `pb-seiten` (390 px) und `pb-schwer` (320 px, 390 px 200 %/Arabisch) | `pruefung-layout` |
| 13 | `tools/emulator-alt.js` + `.sh` (`[android-alt]`) | `android-alt.yml` (API 24 und 28 × Start- und Pflege-App, 720×1280, 2 GB; sonntags, von Hand vor jeder Version) | Start, Check mit Beispiel, Ergebnis, Mein Ordner, Weitergabe als Datei; Absturz, „reagiert nicht“, Speichermangel, JS-Fehler (WebView-Debugging per CDP, geht auch mit alten WebViews), seitliches Scrollen; Fotos je Schritt | `pruefung-android-alt` |

Lokal: Fassungen bauen, dann `BROWSER=webkit node test/test-browser-engines.js --teil seiten` bzw. `LW_EINSTELLUNGEN=h360 PB_MAX=10 node test/test-layout-waechter.js pflege`. Browser: `npx playwright install webkit firefox`.
Auch die Seiten-Prüfungen der Prüfbibliothek (`seiten.js`) und `e2e-pflege`, `e2e-briefe`, `e2e-variante-kinder` laufen jetzt mit `BROWSER=webkit|firefox`.

## Rest-Prüfauftrag für Prüf-Agenten

Alles, was nicht vollautomatisch ist (Arten teilweise, manuell, Lücke), erzeugt das Werkzeug als Prüfauftrag – geordnet nach Stufe, mit dem
Unterschied seit der letzten Prüfung:

```
node tools/pruefbibliothek.js --rest --seit <Commit der letzten Prüfung>
```

(Den Commit der letzten Prüfung nennt der letzte Bericht `claude/verkaufsreife-*.md`; ohne `--seit` nur die Liste.) Der Wochenlauf legt den Auftrag ohne
Unterschied als `rest-pruefauftrag.md` ins Artefakt.

So gibt man ihn weiter:
- **Fable (Stufe 3):** nur die Einträge der Stufe 3 + Diff der geänderten Regeln/Texte. Keine Bedienung, keine Optik.
- **Opus vor einer Version (Stufe 4):** nur Stufe 4 + Neues seit der letzten Prüfung; grüne Stufe 1 voraussetzen, keine Tests wiederholen.
- **Opus je PR (Stufe 2):** Diff des PRs, die betroffenen Katalogeinträge (Bereich, Risiko) und die Fälle der Fallbibliothek zu den geänderten Regeln. Bei Risiko niedrig kein Prüfer.
- **Rückweg:** Jeder Fund wird ein Test (oder Fall der Fallbibliothek) und ein Katalogeintrag. Wird eine Handprüfung automatisch, Art auf „automatisch“ bzw. „teilweise“ ändern.

## Neuen Test eintragen

1. Test schreiben, Zeile in `test/listen/regeln.txt` oder `oberflaeche.txt` (bzw. npm-Skript in `ci.yml`).
2. Eintrag in `test/pruefbibliothek/katalog.json` ergänzen oder vorhandenen erweitern (jede Testdatei genau einmal; eine Datei auf mehrere
   Einträge aufteilen nur mit Testmarke, z. B. `"test/test-variante-recht.js#store-pflege"`).
3. `node test/test-pruefbibliothek-katalog.js` – meldet fehlende oder doppelte Einträge.
