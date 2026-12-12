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
- Übersicht aller Prüfungen und wie man einen Befund abarbeitet: `docs/PRUEFUNGEN.md`.
- **Entwurfs-Prüfliste (Wunsch des Nutzers 11.12.2026):** Jeden neuen Entwurf und jede Oberflächen-Änderung vor dem Vorlegen und Bauen gegen `docs/ENTWURF-PRUEFLISTE.md` prüfen (14 Blickwinkel, z. B. wer hält das Gerät, Mengen 0–1–50, Datenschutz), Ergebnis kurz im PR/in der Antwort nennen; Zweitprüfung durch eine andere Instanz. Auch Teil jeder Verkaufsreife-Prüfung.
- Abläufe, die Befunde als Issue melden, legen keine PRs an (GitHub erlaubt das Abläufen hier nicht). Liegt ein Ergebnis auf einem Zweig, legt die Sitzung den PR an.

## Builds und Store
- **Builds nur auf ausdrückliche Anweisung starten.** Nie von selbst.
- **Vor jeder Version (SoLo und SoLo Pflege & Rente): Verkaufsreife-Prüfung** (Wunsch des Nutzers 05.12.2026). Parallele Prüfer, Inhalte durch Opus, solange Fable pausiert (sonst Fable einmal pro Update, siehe Effizienz), Ampel je Bereich (Rechnen, Brief/Pflege, Bedienung, Sprachen, Technik/Store, Recht/Markt). Jedes Mal zusätzlich Dinge und Details prüfen, die bis dahin noch nicht getestet wurden (frühere Berichte in der Projekt-Doku `claude/verkaufsreife-*.md` lesen, neue Wege, Geräte, Texte, Grenzfälle wählen). Ziel: so fehlerfrei und nutzerfreundlich wie möglich. Dazu immer der Abgleich mit den amtlichen Rechnern (`gross-abgleich.yml`, `gross-schwer.yml`), auch nach jeder Werte-Umstellung (Vorgabe des Nutzers 12.12.2026). Rote Funde vor dem Bau beheben; Ergebnis als `claude/verkaufsreife-<app>-<datum>.md` ins Projekt. Neue Fehlerarten möglichst als dauerhaften Test verankern.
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
- **Fable vorerst NICHT nutzen (Vorgabe des Nutzers 12.12.2026, geht der Regel darunter vor):** Alle Prüfungen – je PR, Verkaufsreife-/Abschlussprüfung, monatliche Blindprüfung, Aktualitätsprüfung (z. B. Werte 2027) – macht Opus (Agent-Typ `pruefer`, immer eine andere Instanz als der Autor). **Einzige Ausnahme (Freigabe des Nutzers 12.12.2026): neue Rechtsregeln und Werte** (z. B. Werte 2027, Gesetzesänderungen) prüft Fable einmal je Gesetzespaket – eng begrenzt auf die geänderten Regeln/Beträge/Fristen und ihre amtlichen Quellen, nicht die ganze App. Sonst Fable erst wieder nach ausdrücklicher Freigabe. Was sonst Fable geprüft hätte, im PR-Text unter „Für eine spätere Fable-Prüfung“ sammeln.
- **Warteschlange komplett abarbeiten (Vorgabe des Nutzers 12.12.2026):** Alles im FAHRPLAN der Übergabe (`claude/uebergabe-sitzung.md`) wird der Reihe nach abgearbeitet, Sitzung für Sitzung, ohne auf neue Aufträge zu warten. Nur bei echten Weichenstellungen oder Davids Teilen (Anwalt, Entscheidungen) melden und mit dem nächsten Punkt weitermachen.
- **Fable sparsam (Vorgabe des Nutzers 06.12.2026):** Unabhängige Zwischenprüfungen je PR (Inhalte, Recht, Sicherheit) macht Opus – Agent-Typ `pruefer` (steht auf Opus), immer eine andere Instanz als der Autor. Fable prüft **einmal pro Update** den fertigen Gesamtstand (Abschlussprüfung vor dem Bau, Teil der Verkaufsreife-Prüfung; Agent mit `model: fable`), nicht jeden PR einzeln. Ausnahmen mit Fable bleiben: monatliche Blindprüfung und die Aktualitätsprüfung (z. B. Werte 2027). Nie mehrere Fable-Agenten parallel. Inhalte, die nur Opus geprüft hat, im PR-Text unter „Für die Fable-Abschlussprüfung“ sammeln.
- Agenten: normalerweise 2–3 gleichzeitig; **bei Bedarf auch mehr Opus-Agenten parallel erlaubt** (Vorgabe des Nutzers 12.12.2026), wenn die Teilaufgaben unabhängig sind (eigene Worktrees, keine Überschneidung in denselben Dateien) – nur so viele wie die Arbeit wirklich braucht. Zusammengehörige Fixes in einem PR bündeln.
- Selten nachsehen: Wächter höchstens stündlich, Agenten warten auf GitHub mit langen Pausen.
- Lange Tests nur auf GitHub (schwere Tests vor jedem Release und sonntags), lokal nur das Nötigste.
- Nach jedem erledigten Auftrag committen und pushen (siehe „Mehrere Sitzungen parallel“).
- Unverändert: amtliche Quellen, keine Builds und keine Store-Aktionen ohne Anweisung, Schlüssel nie ins Repo.
- E-Mail-Adresse und persönliche Daten des Nutzers privat halten.
