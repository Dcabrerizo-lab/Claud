# SoLo – Arbeitsanweisung (wird in jeder Claude-Code-Sitzung automatisch geladen)

**Zuerst `STATUS.md` lesen** (Stand, Entscheidungen, offene Punkte, nächste Schritte). Danach dort anknüpfen.

## Grundsätze
- Antworten auf Deutsch, kurz, übersichtlich. Nutzer ist Laie in Technik: einfache Sprache, Tabellen statt langer Texte.
- Korrektheit hat dieselbe Priorität wie Bedienbarkeit. Unsichere Fälle „möglich“, nie falsche Zusagen. Jede Zahl, Grenze und Anschrift braucht eine amtliche Quelle mit Datum.
- Nie einen unsicheren Empfänger einsetzen. Dann nur die Art der Stelle nennen.
- App-Nutzer sind Laien ohne Bürokratiewissen: erst das, was jetzt zählt, Details zum Aufklappen.

- **Alle drei Fassungen gleich mitziehen (Vorgabe des Nutzers 12.12.2026):** Jede Änderung, die alle betrifft, wird im selben PR für die **Start-Version** (`UMFANG=start`), die **Vollversion** (`UMFANG=voll`) und **SoLo Pflege & Rente** (`VARIANTE=pflege`, Sie-Form) umgesetzt und getestet – nicht nacheinander. Nur wenn eine Funktion in einer Fassung bewusst fehlt (z. B. Beratungsmodus nicht in Pflege), dort weglassen und im PR-Text begründen.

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
  3. **Fable NUR für die Rechtsprüfung** (Regeln, Beträge, Grenzen, Fristen, Rechtsaussagen): bei Gesetzesänderung (Gesetzes-Wächter, Werte 2027 u. Ä., je Gesetzespaket) und einmal vor jeder Version. Alle anderen Prüfungen und Korrekturen macht Opus. Nie mehrere Fable-Agenten parallel.
  4. **Urteilsfragen** (Verständlichkeit, Ton, Markt, Store-Regeln): Opus nur vor einer Version, mit Rest-Prüfauftrag (`node tools/pruefbibliothek.js --rest --seit <Commit>`) und nur dem Unterschied seit der letzten Prüfung.
  5. **Echte Nutzer, Geräte, Muttersprachler: David.**
  - **Prüftiefe nach Risiko** (Feld `risiko` im Katalog): hoch (Beträge, Recht, Datenschutz) = volle Pyramide; mittel = Tests + Opus je PR; **niedrig (Text, Optik) = nur Tests, kein Agent.**
  - **Mutationsquote als Messwert:** neue Prüfarbeit nur dort, wo die Quote schwach ist (`fallbibliothek-mutation.yml`). **Jeder Fund wird Test + Katalogeintrag.**
  - **Wöchentliche geplante Prüf-Sitzung** (montags): liest Wochenbericht und offene `pruefung-*`-Issues, arbeitet sie ab; ohne Funde endet sie sofort.
- **Qualitätstor vor jeder Weitergabe an Beratungsstellen oder andere Testpersonen von außen (Vorgabe des Nutzers 13.12.2026, „sehr hoher Stellenwert“; geht dem übrigen Fahrplan vor):** Erst freigeben, wenn ALLE Punkte erfüllt sind: (1) Landkarte aller Funktionen und Abläufe (automatisch aus dem Code) zu 100 % mit Test; (2) alle Ablauf-Tests (jede Nutzerreise × Rolle privat/Berater/Weitergabe × Fassung Start/Voll/Pflege) grün; (3) Mutationsquote auch für Abläufe über 90 %; (4) zwei aufeinanderfolgende gründliche unabhängige Prüfrunden ohne roten Fund; (5) Rechtssätze durch Fable, Anwalt für Widerspruch/Datenschutz; (6) Davids Probelauf mit 5 echten Fällen am Handy und PC ohne Stocken; (7) alle Seiten und Abläufe zusätzlich in WebKit (Technik der iPhone-App) und Firefox grün; (8) Layout-Wächter grün (jede Seite × Handy/Tablet/PC × Schrift 100/200 % × Arabisch: keine Überlappung, kein abgeschnittener Text, Knöpfe groß genug, kein seitliches Scrollen, einheitliche Abstände/Schriftgrößen); (9) Zufallsreisen mit Prüfregeln grün (tausendfach zufällig bedienen; nach jedem Schritt: keine Skriptfehler, keine Daten verloren, nichts vom vorigen Vorgang sichtbar, keine fremdsprachigen Reste, überall ein Weg zurück). Danach nur ein kleiner Pilot (eine wohlgesonnene Stelle, offen als Pilot, feste Ansprechperson, schnelle Korrekturen), erst nach 2–3 Wochen ohne ernsten Fehler weitere Stellen.
- **Prozessketten statt nur Bausteine (Vorgabe des Nutzers 13.12.2026, nach Fund „Bescheid überschreibt eigene Angaben“):** Jeder Ablauf muss am Stück sauber laufen und jede einzelne Funktion auch. Jede Reife-/Vertriebsreife-Prüfung enthält einen Pflichtteil „Prozessketten“ (z. B. Antrag → Bescheid → Widerspruch; Brief → Frist → Erinnerung; Beratung ↔ Weitergabe ↔ Ratsuchende) in allen Rollen und Fassungen, mit einem festen Satz **eingebauter Fehler** (z. B. Miete/Heizung gekürzt, Einkommen zu hoch, Pflegegrad zu niedrig) und **Gegenprobe ohne Fehler** (es darf kein Grund erfunden werden). Prüfer bekommen ausdrücklich den Auftrag „Finde Fehler“, nicht „prüfe, ob es läuft“. Zusätzlich bei jeder Vertriebsreife-Prüfung **ein älterer Bereich gründlich, reihum** (die Rest-Prüfung „nur Neues seit …“ allein lässt alte blinde Flecken stehen). Jeder Fund wird einer **Fehlerart** zugeordnet; Test für die ganze Art, nicht nur für den Einzelfall.
- **Arbeiten laufen parallel weiter (Vorgabe des Nutzers 13.12.2026):** Schreibt David zwischendurch, laufen alle Aufträge und Agenten weiter; anhalten nur, wenn sie sich gegenseitig in die Quere kämen. Fragen beantworten, Arbeit fortsetzen.
- **Entwurfs-Prüfliste (Wunsch des Nutzers 11.12.2026):** Jeden neuen Entwurf und jede Oberflächen-Änderung vor dem Vorlegen und Bauen gegen `docs/ENTWURF-PRUEFLISTE.md` prüfen (16 Blickwinkel, z. B. wer hält das Gerät, Mengen 0–1–50, Datenschutz, Herkunft der Werte, ganze Kette), Ergebnis kurz im PR/in der Antwort nennen; Zweitprüfung durch eine andere Instanz nur bei Risiko mittel/hoch (Bedienablauf, Daten, Recht) – reine Optik/Text deckt die Prüfbibliothek ab (Vorrang Prüfpyramide, David 12.12.2026). Auch Teil jeder Verkaufsreife-Prüfung.
- Abläufe, die Befunde als Issue melden, legen keine PRs an (GitHub erlaubt das Abläufen hier nicht). Liegt ein Ergebnis auf einem Zweig, legt die Sitzung den PR an.

## Builds und Store
- **Builds nur auf ausdrückliche Anweisung starten.** Nie von selbst.
- **Vor jeder Reife-, Verkaufsreife- oder Vertriebsreife-Prüfung immer zuerst die komplette Prüfpyramide (Pflicht-Reihenfolge, Vorgabe des Nutzers 12.12.2026, „immer“):**
  1. Stufe 1 komplett: `pruefbibliothek.yml` von Hand (Run workflow, `ci_erzwingen` an; alle drei Fassungen), Abgleich amtliche Rechner (`gross-abgleich.yml`, `gross-schwer.yml`), schwere Tests (`schwer.yml`), Freigabe-Prüfung (`freigabe.yml`).
  2. Stufe 3: Fable-Rechtsprüfung (nur Regeln, Beträge, Grenzen, Fristen, Rechtsaussagen; Rest-Prüfauftrag Stufe 3).
  3. Alle roten Funde beheben (jeder Fund Test + Katalogeintrag), Stufe 1 danach wieder grün.
  4. Erst danach die Reifeprüfung (Stufe 4): Opus nur für Urteilsfragen und Neues seit der letzten Prüfung.
  5. Davids Teil (Stufe 5): Geräte, Nutzer, Store-Vorprüfung (`docs/FREIGABE-CHECKLISTE.md`).
- **Verkaufsreife-Prüfung vor jeder Version (SoLo und SoLo Pflege & Rente)** (Wunsch des Nutzers 05.12.2026, Prüfer nach der Prüfpyramide 12.12.2026): Schritt 4 oben. Ampel je Bereich (Rechnen, Brief/Pflege, Bedienung, Sprachen, Technik/Store, Recht/Markt). Jedes Mal zusätzlich Dinge und Details prüfen, die bis dahin noch nicht getestet wurden (frühere Berichte in der Projekt-Doku `claude/verkaufsreife-*.md` lesen, neue Wege, Geräte, Texte, Grenzfälle wählen). Ziel: so fehlerfrei und nutzerfreundlich wie möglich. Dazu immer der Abgleich mit den amtlichen Rechnern (`gross-abgleich.yml`, `gross-schwer.yml`), auch nach jeder Werte-Umstellung (Vorgabe des Nutzers 12.12.2026). Rote Funde vor dem Bau beheben; Ergebnis als `claude/verkaufsreife-<app>-<datum>.md` ins Projekt (mit geprüftem Commit, für `--rest --seit`). Neue Fehlerarten als dauerhaften Test + Katalogeintrag verankern.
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
- *Ersetzt durch Prüfpyramide 12.12.2026 (Abschnitt „Prüfungen“): Fable nur Stufe 3 (Rechtsprüfung bei Gesetzesänderung und einmal vor jeder Version), alles andere Opus. Frühere Fassung zur Nachvollziehbarkeit:* ~~Fable vorerst NICHT nutzen (Vorgabe des Nutzers 12.12.2026, geht der Regel darunter vor): Alle Prüfungen – je PR, Verkaufsreife-/Abschlussprüfung, monatliche Blindprüfung, Aktualitätsprüfung (z. B. Werte 2027) – macht Opus (Agent-Typ `pruefer`, immer eine andere Instanz als der Autor). **Einzige Ausnahme (Freigabe des Nutzers 12.12.2026): neue Rechtsregeln und Werte** (z. B. Werte 2027, Gesetzesänderungen) prüft Fable einmal je Gesetzespaket – eng begrenzt auf die geänderten Regeln/Beträge/Fristen und ihre amtlichen Quellen, nicht die ganze App. Sonst Fable erst wieder nach ausdrücklicher Freigabe. Was sonst Fable geprüft hätte, im PR-Text unter „Für eine spätere Fable-Prüfung“ sammeln.~~ Rechtsinhalte eines PRs (Stufe 3) im PR-Text unter „Für die Fable-Rechtsprüfung“ sammeln.
- **Warteschlange komplett abarbeiten (Vorgabe des Nutzers 12.12.2026):** Alles im FAHRPLAN der Übergabe (`claude/uebergabe-sitzung.md`) wird der Reihe nach abgearbeitet, Sitzung für Sitzung, ohne auf neue Aufträge zu warten. Nur bei echten Weichenstellungen oder Davids Teilen (Anwalt, Entscheidungen) melden und mit dem nächsten Punkt weitermachen.
- *Ersetzt durch Prüfpyramide 12.12.2026:* ~~Fable sparsam (Vorgabe des Nutzers 06.12.2026): Unabhängige Zwischenprüfungen je PR (Inhalte, Recht, Sicherheit) macht Opus – Agent-Typ `pruefer` (steht auf Opus), immer eine andere Instanz als der Autor. Fable prüft **einmal pro Update** den fertigen Gesamtstand (Abschlussprüfung vor dem Bau, Teil der Verkaufsreife-Prüfung; Agent mit `model: fable`), nicht jeden PR einzeln. Ausnahmen mit Fable bleiben: monatliche Blindprüfung und die Aktualitätsprüfung (z. B. Werte 2027). Nie mehrere Fable-Agenten parallel. Inhalte, die nur Opus geprüft hat, im PR-Text unter „Für die Fable-Abschlussprüfung“ sammeln.~~ Monatliche Blindprüfung entfällt als eigene Fable-Prüfung (Wochenlauf der Prüfbibliothek + Stufe 3 vor jeder Version).
- Agenten (präzisiert durch die Prüfpyramide 12.12.2026: Prüf-Agenten nur nach Stufe und Risiko, bei Risiko niedrig keiner): normalerweise 2–3 gleichzeitig; **bei Bedarf auch mehr Opus-Agenten parallel erlaubt** (Vorgabe des Nutzers 12.12.2026), wenn die Teilaufgaben unabhängig sind (eigene Worktrees, keine Überschneidung in denselben Dateien) – nur so viele wie die Arbeit wirklich braucht. Zusammengehörige Fixes in einem PR bündeln.
- Selten nachsehen: Wächter höchstens stündlich, Agenten warten auf GitHub mit langen Pausen.
- Lange Tests nur auf GitHub (schwere Tests vor jedem Release und sonntags), lokal nur das Nötigste.
- Nach jedem erledigten Auftrag committen und pushen (siehe „Mehrere Sitzungen parallel“).
- Unverändert: amtliche Quellen, keine Builds und keine Store-Aktionen ohne Anweisung, Schlüssel nie ins Repo.
- E-Mail-Adresse und persönliche Daten des Nutzers privat halten.
