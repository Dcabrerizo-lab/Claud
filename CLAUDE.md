# SoLo – Arbeitsanweisung (wird in jeder Claude-Code-Sitzung automatisch geladen)

**Zuerst `STATUS.md` lesen** (Stand, Entscheidungen, offene Punkte, nächste Schritte). Danach dort anknüpfen.

## Grundsätze
- Antworten auf Deutsch, kurz, übersichtlich. Nutzer ist Laie in Technik: einfache Sprache, Tabellen statt langer Texte.
- Korrektheit hat dieselbe Priorität wie Bedienbarkeit. Unsichere Fälle „möglich“, nie falsche Zusagen. Jede Zahl, Grenze und Anschrift braucht eine amtliche Quelle mit Datum.
- Nie einen unsicheren Empfänger einsetzen. Dann nur die Art der Stelle nennen.
- App-Nutzer sind Laien ohne Bürokratiewissen: erst das, was jetzt zählt, Details zum Aufklappen.
- **Übersichtlichkeit und leichte Nutzbarkeit haben immer hohen Stellenwert (David 25.12.2026):** eine Sache pro Seite, nur fragen, was fehlt, nichts doppelt eingeben. PC-Fassung für Beratungsstellen einfach und klar.
- **Alle Seiten nach derselben Logik (David 25.12.2026):** Regeln und Bausteine in `docs/SEITEN-AUFBAU.md`, neue und geänderte Seiten nur damit; `test/test-seiten-aufbau.js` meldet Abweichungen.
- **Höchster möglicher Automatisierungsgrad (David 25.12.2026):** So viel wie möglich macht SoLo selbst, der Nutzer bestätigt nur noch. Vorausgefülltes ist immer sichtbar und änderbar und gilt erst nach der Bestätigung; nie raten. Konto, Steuer-ID, Rentennummer und Geschlecht einmal abfragen, verschlüsselt im Vorgang speichern und für weitere Anträge nutzen; bei der Weitergabe nur mit eigenem Haken.
- **Besser als die Konkurrenz (David 25.12.2026):** SoLo soll die Konkurrenz (u. a. CIVIS/SO12, MeinLeistungsCheck) schon mit der ersten öffentlichen Version übertreffen. Aus deren Erfahrungen lernen und daraus ableiten, was noch fehlt (Projekt-Dokument `claude/konkurrenz-civis-2026-12-23.md`). Korrektheit geht dabei nie verloren.

- **Eine App (Entscheidung des Nutzers 13.12.2026):** Ausgeliefert wird nur noch **SoLo** (`UMFANG=start`, ohne „Geld und Schulden“ und „Ich ziehe aus“). Die Vollversion (`UMFANG=voll`) und **SoLo Pflege & Rente** (`VARIANTE=pflege`, nie veröffentlicht) werden nicht mehr ausgeliefert; **gebaut und geprüft wird nur die Auslieferfassung (David 27.12.2026: „Die Vollversion brauche ich gar nicht mehr“)**; `node scripts/build.js` baut ohne Angabe `start`. Der Code von „Geld und Schulden“, „Ich ziehe aus“ und SoLo Pflege & Rente wird nach dem Pilot in einem eigenen PR entfernt. Keine Store-Pakete für Pflege. Eine mögliche Ansicht „Pflege und Rente“ (Sie-Form, große Schrift, zwei Einstiege) innerhalb von SoLo ist eine Idee für nach dem Qualitätstor, nur mit Entwurf und Davids OK.
- **Anträge für ganz Deutschland (David 25.12.2026):** jeden Antrag möglichst für alle Bundesländer bauen; wo ein Vordruck fehlt oder je Stadt verschieden ist: Datenblatt mit denselben Angaben plus zuständige Stelle.

## Git
- Eigenen Branch von `main` anlegen. Kein Force-Push. Kein Push auf `main`.
- PRs automatisch anlegen und nach grünen Tests mergen (Genehmigung des Nutzers, 20.11.2026). main wird geschützt (nur PRs mit grünem Pflicht-Check), dann Auto-Merge nutzen.
- Commit-Fuß: `Co-Authored-By: Claude <Modell> <noreply@anthropic.com>` und `Claude-Session: <Sitzungslink>`. Keine Modell-ID im Repo.
- Tag-Push ist blockiert (403): nicht umgehen. Netz- und Rechtegrenzen nie umgehen.

## Mehrere Sitzungen parallel
- Vor dem Start: `git fetch origin`, neuen Branch von der aktuellen `origin/main` anlegen, `git branch -r` ansehen (offene Branches anderer Sitzungen).
- Pro Sitzung ein klar abgegrenzter Bereich. Wird eine Datei geändert, die ein anderer Branch auch ändert (`src/app.js`, `src/rules.js`, `src/template.html`, `src/lang/*.json`), Änderungen klein halten und Konflikte beim Zusammenführen selbst lösen.
- **Nach jedem erledigten Auftrag (auch kleinen) automatisch und ohne Nachfrage: committen, `tools/konflikt-check.sh` ausführen, pushen.** Nie ungepushte Arbeit am Ende einer Antwort liegen lassen, sonst sehen die anderen Sitzungen sie nicht. Der Check läuft vor dem Push (dauert Sekunden, ändert nichts). Meldet es „KONFLIKT“: `git merge origin/main` bzw. den genannten Branch, Konflikte lösen, Tests laufen lassen, erst dann pushen. Ohne Konflikt keine weitere Prüfung.
- `STATUS.md` und den nächsten VersionCode nur auf ausdrücklichen Wunsch ändern. Stand sonst im Commit und in der Antwort nennen.
- Builds und Store-Uploads nur vom gemergten Stand auf `main`.
- Fertige Arbeiten bei grünen Tests ohne Rückfrage zusammenführen und mergen. Nach dem Merge eines anderen Branchs den eigenen Branch mit `origin/main` aktualisieren.

## Prüfungen (fest verankert, Wunsch des Nutzers 03.12.2026)
- Zu Beginn jeder Sitzung zeigt `tools/sitzung-start.sh` die offenen Prüf-Befunde (Issues mit Label `pruefung-*`) und die letzten Läufe der Prüf-Abläufe auf main. **Rote Prüfungen und offene Befunde zuerst abarbeiten** (oder dem Nutzer melden, wenn eine Entscheidung nötig ist), dann den eigentlichen Auftrag.
- Übersicht aller Prüfungen und wie man einen Befund abarbeitet: `docs/PRUEFUNGEN.md`. Alle wiederkehrenden Prüfungen stehen im Katalog der **Prüfbibliothek** (`test/pruefbibliothek/katalog.json`, Anleitung `docs/PRUEFBIBLIOTHEK.md`); Wochenlauf `pruefbibliothek.yml` (sonntags, Issue `pruefung-bibliothek` bei Rot).
- **Prüfpyramide nach Risiko (verbindlich, Vorgabe des Nutzers 12.12.2026; ersetzt alle älteren Regeln zu Fable und Prüf-Agenten):**
  1. **GitHub:** Tests, Fallbibliothek, Prüfbibliothek, amtliche Rechner bei jeder Änderung – kostet kein Guthaben.
  2. **Je PR ein Opus-Prüfer (Agent `pruefer`, andere Instanz als der Autor) NUR für die Änderung:** vorbereiteter Prüfauftrag (Diff + betroffene Regeln/Fälle/Katalogeinträge); verlässt sich auf grüne CI, prüft Begründung und Quellen, wiederholt keine Tests.
  3. **Fable NUR für die Rechtsprüfung** (Regeln, Beträge, Grenzen, Fristen, Rechtsaussagen): bei Gesetzesänderung (Gesetzes-Wächter, Werte 2027 u. Ä., je Gesetzespaket) und einmal vor jeder Version für alles, was seit der letzten Rechtsprüfung neu, geändert oder offen ist. Alle anderen Prüfungen und Korrekturen macht Opus. Nie mehrere Fable-Agenten parallel.
  4. **Urteilsfragen** (Verständlichkeit, Ton, Markt, Store-Regeln): Opus nur vor einer Version, mit Rest-Prüfauftrag (`node tools/pruefbibliothek.js --rest --seit <Commit>`) und nur dem Unterschied seit der letzten Prüfung.
  5. **Echte Nutzer, Geräte, Muttersprachler: David.**
  - **Prüftiefe nach Risiko** (Feld `risiko` im Katalog): hoch (Beträge, Recht, Datenschutz) = volle Pyramide; mittel = Tests + Opus je PR; **niedrig (Text, Optik) = nur Tests, kein Agent.**
  - **Mutationsquote als Messwert:** neue Prüfarbeit nur dort, wo die Quote schwach ist (`fallbibliothek-mutation.yml`). **Jeder Fund wird Test + Katalogeintrag.**
  - **Uhrzeit oder Bedarf (David 19.12.2026, „am besten geprüft und dabei sparsam“):** Nach Uhrzeit läuft nur, was GitHub kostenlos prüft oder was sich ohne unser Zutun ändert (Gesetze, Links). Was Guthaben kostet, läuft bei Bedarf: bei einer Änderung, bei einem Befund, vor einer Version. Einzige feste Claude-Termine: die Prüf-Sitzung montags (endet ohne Befund sofort) und die Vollprüfung 2027 am 04.01.2027. Monatliche Blindprüfung abgeschaltet.
  - **Wöchentliche geplante Prüf-Sitzung** (montags): liest Wochenbericht und offene `pruefung-*`-Issues, arbeitet sie ab; ohne Funde endet sie sofort.
- **Abgabe-Prüfung in fünf Toren vor jeder Weitergabe nach außen und vor jeder Version (David 27.12.2026; ersetzt die Punkteliste „Qualitätstor“ vom 13.12.2026): `docs/ABGABE-PRUEFUNG.md`.** Tor 0 Einfrieren → Tor 1 Maschine (alles auf GitHub, „Abgabe-Prüfung Tor 1“) → Tor 2 Fachprüfung (Runde 10 „Anträge“, Recht) → Tor 3 Menschen → Tor 4 Freigabeblatt, David entscheidet → Tor 5 Pilot. Das nächste Tor öffnet erst, wenn das vorige bestanden ist. „Qualitätstor“ in älteren Texten meint diese Tore.
  - **Liefer-Tor vor JEDER Datei an David (David 27.12.2026, 23:22 Uhr):** Er will keine fertige Datei mehr bekommen, in der sein eigener Test Fehler zeigt. Erst wenn L1 bis L7 in `docs/ABGABE-PRUEFUNG.md` erfüllt sind, wird eine Testversion oder ein Store-Paket geschickt; die fertige Datei selbst wird wie von einem Nutzer getestet (ohne Testmarken, mit Pause und Update). Sonst nur den Stand in Worten melden. Findet er trotzdem etwas, zuerst die Lücke im Tor schließen.
  - **Ernste Fehler werden nie übergangen:** falsche Zahl, Frist, Rechtsbehelf oder Stelle, erfundener Grund, Datenverlust, Daten anderer sichtbar, Absturz oder Sackgasse, falscher Eintrag oder falsches Kreuz im Antrag, falsche Person, falsche Kontonummer, veralteter Vordruck, Angabe fehlt ohne Hinweis. Kleine Fehler kommen auf die Liste.
  - **Abgabestand einfrieren:** Ab Tor 0 nur Korrekturen; neue Wünsche in die nächste Version, außer David sagt „noch rein“. Sonst gibt es keinen Funktionsstopp.
  - **Vor den Pilot gehört die Automatisierung der Anträge (David 25.12.2026);** er startet erst, wenn sie fertig ist und Tor 4 bestanden hat.
  - **Nur Prüfungen mit Mehrwert (David 27.12.2026):** keine Prüfung nur für nicht ausgelieferte Fassungen, keine Wiederholung von schon Geprüftem, keine neue Prüfart ohne konkreten Anlass.
  - **Ohne das Ja einer Beratungsfachkraft kein Pilot.** Am 07.01.2027 Zwischenstand für David.
- **Schlussregel (David 19.12.2026, angepasst 27.12.2026):** Runde 8 und 9 sind abgeschlossen, **Runde 10 „Anträge“ ist die letzte geplante Runde** (fester Umfang). Jeder ernste Fund: beheben, Test für die ganze Fehlerart, Bereich nachprüfen, bis die Nachprüfung ohne ernsten Fund endet. Zwei oder mehr in einer Runde: gemeinsame Ursache suchen, Runde wiederholen. Danach wieder zwei oder mehr: abtrennbare Funktion abschalten und ohne sie abgeben; steckt es im Kern (Rechnen, Fristen, Trennung der Fälle, Speichern, Weitergabe), wird nicht abgegeben, bis es sauber ist.
- **Prozessketten statt nur Bausteine (Vorgabe des Nutzers 13.12.2026, nach Fund „Bescheid überschreibt eigene Angaben“):** Jeder Ablauf muss am Stück sauber laufen und jede einzelne Funktion auch. Jede Prüfrunde enthält einen Pflichtteil „Prozessketten“ (z. B. Antrag → Bescheid → Widerspruch; Brief → Frist → Erinnerung; Beratung ↔ Weitergabe ↔ Ratsuchende) in allen Rollen der ausgelieferten Fassung, mit einem festen Satz **eingebauter Fehler** (z. B. Miete/Heizung gekürzt, Einkommen zu hoch, Pflegegrad zu niedrig) und **Gegenprobe ohne Fehler** (es darf kein Grund erfunden werden). Prüfer bekommen ausdrücklich den Auftrag „Finde Fehler“, nicht „prüfe, ob es läuft“. Jeder Fund wird einer **Fehlerart** zugeordnet; Test für die ganze Art, nicht nur für den Einzelfall.
- **Reine Ansicht für Ratsuchende (Entscheidung des Nutzers 13.12.2026):** Ohne gültige Profi-Lizenz sehen Nutzer nichts, was für Berater gedacht ist: keinen Regler „Beratungsmodus“, keine Zeile „Für Fachkräfte“, keine Profi-Inhalte, keinen Link „Profi-Lizenz anfragen“ (entfällt ganz). Lizenz einlesen nur über einen kleinen Eintrag unter Einstellungen → „Über die App“ („Für Fachkräfte: Lizenz einlesen“) oder die Lizenzdatei; erst danach erscheinen „Für Fachkräfte“ und der Regler. Jede neue Berater-Funktion muss ohne Lizenz unsichtbar sein (Test `[ansicht-rs]`). Der Bereich heißt überall „Mein Ordner“ (alle Fassungen, Ratsuchende und Berater); für Ratsuchende ist ein Vorgang der Standard („Neuen Vorgang anlegen“ nur als kleiner Link), Fristen und „Meine Anträge“ bleiben; Sprache nur in Einstellungen (und über die Suche); SoLo hat keine PIN (David 28.12.2026).
- **Arbeiten laufen parallel weiter (Vorgabe des Nutzers 13.12.2026):** **Begonnene Arbeit läuft auf jeden Fall weiter, bis David sie ausdrücklich unterbricht (25.12.2026); offene Teile nie stillschweigend liegen lassen, am Ende einer Antwort einen Wecker stellen, solange etwas offen ist.** Schreibt David zwischendurch, laufen alle Aufträge und Agenten weiter; anhalten nur, wenn sie sich gegenseitig in die Quere kämen. Fragen beantworten, Arbeit fortsetzen.
- **Entwurfs-Prüfliste (Wunsch des Nutzers 11.12.2026):** Jeden neuen Entwurf und jede Oberflächen-Änderung vor dem Vorlegen und Bauen gegen `docs/ENTWURF-PRUEFLISTE.md` prüfen (17 Blickwinkel, z. B. wer hält das Gerät, Mengen 0–1–50, Datenschutz, Herkunft der Werte, ganze Kette), Ergebnis kurz im PR/in der Antwort nennen; Zweitprüfung durch eine andere Instanz nur bei Risiko mittel/hoch (Bedienablauf, Daten, Recht) – reine Optik/Text deckt die Prüfbibliothek ab (Vorrang Prüfpyramide, David 12.12.2026). Auch Teil jeder Verkaufsreife-Prüfung.
- Abläufe, die Befunde als Issue melden, legen keine PRs an (GitHub erlaubt das Abläufen hier nicht). Liegt ein Ergebnis auf einem Zweig, legt die Sitzung den PR an.

## Builds und Store
- **Builds nur auf ausdrückliche Anweisung starten.** Nie von selbst.
- **Reihenfolge vor jeder Freigabe:** die Tore in `docs/ABGABE-PRUEFUNG.md` der Reihe nach.
- **Freigabe in zwei Teilen (David 13.12.2026):** **Teil A – Qualität** = die fünf Tore, Pflicht vor dem Pilot und vor jeder Version. **Teil B – Store und Markt**, nur vor einer Store-Veröffentlichung und nur, was Teil A nicht abdeckt: Store-Regeln (Apple/Google), Store-Texte und -Bilder (13 Sprachen), Rechtstexte (Impressum, Datenschutz, Nutzungsbedingungen), Preis/Markt, Versionsnummer und Pakete; ein Opus-Prüfer (Urteilsfragen, nur Neues) plus Davids Store-Vorprüfung auf echten Geräten (`docs/FREIGABE-CHECKLISTE.md`). Ampel je Bereich (Rechnen, Brief/Pflege, Anträge, Bedienung, Sprachen, Technik/Store, Recht/Markt). Ergebnis als `claude/freigabe-<datum>.md` ins Projekt (mit geprüftem Commit, für `--rest --seit`).
- Keine Store-Aktionen (Play Console, App Store, TestFlight) ohne Freigabe.
- Upload-Schlüssel (`upload.jks`) und Passwort liegen NIE im Repo, nie im Chat, nie in Commits. Nutzer reicht sie bei Bedarf als Zip an. In den Scratchpad entpacken. Signatur-SHA beginnt mit `C8:E4:5D:61`. Nächster VersionCode: 156 für SoLo, 10002 für SoLo Pflege & Rente – erst nach Davids Veröffentlichung der gebauten Fassungen (zuletzt gebaut am 08.12.2026: SoLo 1.11.1 / 155 und SoLo Pflege & Rente 1.0.0 / 10001).
- Lizenz-Privatschlüssel des Prüfpakets nie ins Repo.
- Build: `tools/paket-bauen.sh <VC> <Ordner> <jks> <pwdatei>` (`OHNE_TESTS=1` überspringt Tests).

## Tests
- `npm test`, `npm run test:erweiterungen`, `npm run test:e2e` (lang, Timeout hoch), `npm run test:app`.
- Nie `npm install --omit=optional` (bricht esbuild).
- Nach Änderungen an Anschriften oder Texten: `docs/PRUEFLISTE.md` und Faktenblatt angleichen.

## Effizienz bei gleicher Qualität (Vorgabe des Nutzers 05.12.2026, ersetzt „Tempo hat Vorrang“ vom 20.11.2026)
- Guthaben soll lange halten, die Qualität bleibt gleich. Claude wählt den sparsamsten Weg, der dieselbe Prüftiefe hält; nur bei echten Weichenstellungen nachfragen.
- Kurze Sitzungen: nach einem großen Block Übergabe in `claude/uebergabe-sitzung.md` (Projekt) schreiben und eine neue Sitzung vorschlagen, statt eine Sitzung endlos zu verlängern.
- Passendes Modell je Aufgabe: einfache Modelle (z. B. haiku) für Wächter, Warten und Mergen; Programmieren mit dem Standardmodell.
- Rechtsinhalte eines PRs (Stufe 3) im PR-Text unter „Für die Fable-Rechtsprüfung“ sammeln.
- **Warteschlange komplett abarbeiten (Vorgabe des Nutzers 12.12.2026):** Alles im FAHRPLAN der Übergabe (`claude/uebergabe-sitzung.md`) wird der Reihe nach abgearbeitet, Sitzung für Sitzung, ohne auf neue Aufträge zu warten. Nur bei echten Weichenstellungen oder Davids Teilen (Anwalt, Entscheidungen) melden und mit dem nächsten Punkt weitermachen.
- Agenten (präzisiert durch die Prüfpyramide 12.12.2026: Prüf-Agenten nur nach Stufe und Risiko, bei Risiko niedrig keiner): normalerweise 2–3 gleichzeitig; **bei Bedarf auch mehr Opus-Agenten parallel erlaubt** (Vorgabe des Nutzers 12.12.2026), wenn die Teilaufgaben unabhängig sind (eigene Worktrees, keine Überschneidung in denselben Dateien) – nur so viele wie die Arbeit wirklich braucht. Zusammengehörige Fixes in einem PR bündeln.
- Selten nachsehen: Wächter höchstens stündlich, Agenten warten auf GitHub mit langen Pausen.
- **Alles, was sinnvoll auf GitHub laufen kann, läuft dort** (David 27.12.2026): lange Tests, Messläufe, Tor 1. Lokal nur kurze Prüfungen der eigenen Änderung.
- Nach jedem erledigten Auftrag committen und pushen (siehe „Mehrere Sitzungen parallel“).
- Unverändert: amtliche Quellen, keine Builds und keine Store-Aktionen ohne Anweisung, Schlüssel nie ins Repo.
- E-Mail-Adresse und persönliche Daten des Nutzers privat halten.
