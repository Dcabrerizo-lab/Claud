# Prüfungen

Übersicht der wiederkehrenden Prüfungen. Jede Prüfung hat einen eigenen Abschnitt.

## Lesbarkeit

Prüfung: `node test/test-lesbarkeit.js` (in `npm run test:rules`). Stand des Berichts: 03.12.2026.

**Was gemessen wird** (je Text in `src/lang/de.json`, `src/lang/*/de.json`, `src/lang/einfach/**`, `src/lang/*/einfach.json`, Sie-Ebene `src/lang/sie/`):

| Maß | Einfache Sprache | Standardtext | Quelle |
|---|---|---|---|
| Wörter je Satz (längster Satz) | höchstens 15 | höchstens 25 | Einfache Sprache: „kurze Sätze, die bis zu 15 Wörter umfassen können“ (KOMMUNAL.DE, U. Roth, „Barrierefreie Kommunikation: Kurze Sätze, bitte!“, 29.06.2018). Standard: eigene Festlegung; amtliche Leitfäden nennen keine Zahl, nur „Seien Sie sparsam mit langen Sätzen“ (Bayer. StMI, „Freundlich, korrekt und klar“, 2008, Abschn. 3.5). |
| Nebensätze je Satz (Schachtelsatz) | höchstens 1 | höchstens 2 | DIN 8581-1:2024-05 (Einfache Sprache „kann Nebensätze enthalten“, vermeidet „komplexe Satzkonstruktionen“, nach DIN Media, abgerufen 03.12.2026); „Vermeiden Sie Schachtelsätze“ (Bayer. StMI 2008, Abschn. 3.5). |
| LIX (ab 30 Wörtern) | höchstens 45 | höchstens 55 | Björnsson 1968; Einordnung unter 40 leicht, 40–50 mittel, 50–60 schwer, über 60 sehr schwer (Lenhard & Lenhard, psychometrica.de, abgerufen 03.12.2026). |
| Wortlänge, Flesch nach Amstad | nur Bericht | nur Bericht | FRE = 180 − ASL − 58,5 × ASW (Amstad 1978). Silben genähert, darum keine Regel. Lange Wörter sind oft amtliche Namen (z. B. „Grundsicherungsgeld“), die bleiben müssen. |

Ausgenommen: förmliche Schreiben an Behörden (Briefformeln wie „Sehr geehrte“, „Hiermit“), Suchwörter (`src/lang/suche/woerter/`), Meta-Schlüssel. Einträge „=“ in Einfacher Sprache werden mit dem Standardtext und den strengen Regeln geprüft.

**Basisliste:** `test/listen/lesbarkeit-basis.json` hält den Ist-Stand vom 03.12.2026. Der Test meldet nur neue Verstöße; die Zahl der alten darf nur sinken (`--basis-aufraeumen` entfernt behobene Einträge, fügt nie neue hinzu). Satz- und Nebensatz-Erkennung ist eine Näherung (Abkürzungen, Ordinalzahlen und Platzhalter werden vorher geglättet).

| Ist-Stand | Texte | Satz zu lang | Schachtelsatz | LIX zu hoch |
|---|---|---|---|---|
| Einfache Sprache | 4889 | 151 | 25 | 11 |
| Standard/Sie | 4610 | 63 | 0 | 8 |

**Die 30 schwersten Texte** (gemessen an der Überschreitung der Richtwerte):

| # | Datei | Schlüssel | Art | Wörter | längster Satz | Nebens. | LIX | Flesch | Verstoß | längster Satz (Auszug) |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | einfach/brief/brief.json | `texte.Nicht geprüft: kostenaufwändige Ernährung, …` | einfach | 97 | 65 | 3 | 63 | 44 | satz, schachtel, lix | Geld für teures Essen wegen Krankheit, Mehrbedarf bei Behinderung, einmalige Kosten, Kürzungen (Sanktionen), … |
| 2 | einfach/brief/brief.json | `texte.Nicht geprüft: Mietenstufe der Gemeinde (bi…` | einfach | 77 | 54 | 1 | 52 | 46 | satz, lix | Das prüft SoLo nicht: die Mietenstufe der Gemeinde (bitte aus dem Bescheid nehmen), Geld aus Selbständigkeit,… |
| 3 | einfach/brief/brief.json | `texte.Einzutragen sind alle Personen der Bedarfsg…` | einfach | 34 | 34 | 2 | 55 | 53 | satz, schachtel, lix | Trag alle Personen ein, für die das Jobcenter zusammen rechnet: du, dein Partner oder deine Partnerin und eur… |
| 4 | einfach/b.json | `t.mu.frist` | einfach | 88 | 32 | 1 | 27 | 72 | satz | Nach einer Fehlgeburt ab der 13․ Schwangerschaftswoche darfst du eine Zeit lang nicht arbeiten: ab der 13․ Wo… |
| 5 | sie/einfach.json | `el.ks.d.karenz` | einfach | 84 | 32 | 1 | 31 | 77 | satz | Das freie erste Jahr gilt nicht, wenn die Miete über der Mietpreisbremse liegt, über einer Höchstgrenze pro Q… |
| 6 | einfach/brief/brief.json | `texte.Nicht geprüft: ob einzelne Beträge zu hoch …` | einfach | 38 | 29 | 1 | 45 | 58 | satz | Das prüft SoLo nicht: ob einzelne Beträge zu hoch sind (Wirtschaftlichkeitsgebot), was im Mietvertrag steht, … |
| 7 | einfach/a.json | `t.alg1.nahtlos` | einfach | 36 | 19 | 2 | 37 | 62 | satz, schachtel | Das gilt auch, wenn du wegen Krankheit nur eingeschränkt arbeiten kannst, solange die Rentenversicherung prüf… |
| 8 | einfach/a.json | `t.ggeld.u25Eltern` | einfach | 64 | 19 | 2 | 27 | 81 | satz, schachtel | Dann nimmt das Jobcenter an, dass deine Eltern dich unterstützen, wenn sie genug verdienen (§ 9 Abs․ 5 SGB II… |
| 9 | einfach/brief/brief.json | `texte.Nicht geprüft: kostenaufwändige Ernährung, …` | einfach | 37 | 26 | 1 | 39 | 60 | satz | Geld für teures Essen wegen Krankheit, den Mehrbedarf von 35 % bei Eingliederungshilfe, einmalige Kosten, Ver… |
| 10 | de.json | `t.kindergeld.mehr` | standard | 57 | 43 | 1 | 53 | 51 | satz | Kindergeld gibt es auch für Kinder bis 21, die keine Arbeit haben und bei der Agentur für Arbeit arbeitsuchen… |
| 11 | einfach/a.json | `t.uvg.getrennt` | einfach | 37 | 25 | 1 | 34 | 76 | satz | Er ist auch möglich, wenn dein Ehepartner lange weg ist: mindestens 6 Monate in einer Klinik, einem Heim oder… |
| 12 | einfach/pflege/pflege.json | `ui.erg.grenzen` | einfach | 39 | 25 | 0 | 39 | 82 | satz | Pflegegrad 1 gibt es ab 12,5 Punkten, Pflegegrad 2 ab 27, Pflegegrad 3 ab 47,5, Pflegegrad 4 ab 70 und Pflege… |
| 13 | einfach/scanpruef.json | `bp.vb.quellen` | einfach | 25 | 25 | 0 | 33 | 92 | satz | Quellen: (§ 44 SGB X; § 40 Abs․ 1 SGB II; § 116a SGB XII; § 11 Abs․ 5 BKGG; §§ 66, 67, 84 SGG; Wohngeld: §§ 5… |
| 14 | sie/einfach.json | `z.grenzen` | einfach | 48 | 25 | 0 | 43 | 52 | satz | Die App rechnet diese Dinge nur grob oder gar nicht: die genaue Mietobergrenze Ihrer Stadt, stark schwankende… |
| 15 | einfach/ausziehen2.json | `az.p.kindergeld.t` | einfach | 94 | 17 | 2 | 31 | 75 | satz, schachtel | Nach der ersten Ausbildung nur, wenn du höchstens 20 Stunden pro Woche arbeitest (§ 32 Abs․ 4 EStG). |
| 16 | einfach/ausziehen2.json | `az.p.papiere.t` | einfach | 38 | 18 | 0 | 63 | 9 | satz, lix | Für Ausbildung oder Job braucht dein Arbeitgeber deine Steuer-ID, dein Geburtsdatum (§ 39e Abs․ 4 EStG) und d… |
| 17 | de.json | `el.ks.d.karenz` | standard | 163 | 40 | 2 | 40 | 64 | satz | Ob das 1,5-Fache auch gilt, wenn dein erstes Jahr vor dem 1․7․2026 begonnen hat, ist nicht ausdrücklich gereg… |
| 18 | einfach/brief/brief.json | `texte.Ein Guthaben wird vom {1} im Monat nach der…` | einfach | 28 | 24 | 1 | 28 | 87 | satz | Ein Guthaben zieht das X im Monat danach von der Miete ab, die es zahlt (§ 22 Abs․ 3 SGB II, im SGB XII genau… |
| 19 | sie/de.json | `el.ks.d.karenz` | standard | 163 | 40 | 2 | 40 | 64 | satz | Ob das 1,5-Fache auch gilt, wenn Ihr erstes Jahr vor dem 1․7․2026 begonnen hat, ist nicht ausdrücklich gerege… |
| 20 | sie/einfach.json | `bp.w.bg` | einfach | 33 | 24 | 1 | 29 | 77 | satz | Sie, Ihr Partner oder Ihre Partnerin und Ihre Kinder unter 25, die bei Ihnen wohnen und nicht verheiratet sin… |
| 21 | einfach/ausziehen2.json | `az.p.wohngeld.t` | einfach | 61 | 16 | 2 | 30 | 80 | satz, schachtel | Bist du in einer Ausbildung oder einem Studium, für das es BAföG oder Berufsausbildungsbeihilfe geben kann? |
| 22 | einfach/f.json | `vg.auto.frage` | einfach | 31 | 16 | 2 | 26 | 89 | satz, schachtel | Wenn du das so einstellst, löscht die App sofort Vorgänge, die du länger nicht geändert hast. |
| 23 | einfach/pflege/pflege.json | `text.3.9.0` | einfach | 16 | 16 | 2 | 16 | 87 | satz, schachtel | Wie oft muss jemand helfen, weil die Person Dinge sieht oder glaubt, die nicht echt sind? |
| 24 | sie/einfach.json | `vg.auto.frage` | einfach | 31 | 16 | 2 | 26 | 83 | satz, schachtel | Wenn Sie das so einstellen, löscht die App sofort Vorgänge, die Sie länger nicht geändert haben. |
| 25 | ausziehen/de.json | `az.p.u25.t` | standard | 125 | 39 | 2 | 39 | 70 | satz | Das Jobcenter muss zusagen, wenn du aus schwerwiegenden sozialen Gründen nicht bei deinen Eltern wohnen kanns… |
| 26 | de.json | `el.ks.d.tod` | standard | 38 | 38 | 0 | 56 | 53 | satz, lix | Waren die Kosten vorher angemessen und ist ein Mitglied des Haushalts gestorben, muss die Miete mindestens 12… |
| 27 | einfach/a.json | `t.uvg.mitwirken` | einfach | 40 | 11 | 2 | 33 | 77 | schachtel | Sag dem Jugendamt alles, was du über den anderen Elternteil weißt. |
| 28 | einfach/ausziehen.json | `az.p.kv.t` | einfach | 100 | 14 | 2 | 29 | 77 | schachtel | Oder wenn du mehr als X im Monat verdienst (im Minijob gilt die Minijob-Grenze). |
| 29 | einfach/b.json | `t.pflegeplus.budget` | einfach | 42 | 15 | 2 | 30 | 71 | schachtel | Du kannst sie nutzen, wenn die Person, die dich pflegt, ausfällt oder eine Pause braucht. |
| 30 | einfach/brief/brief.json | `texte.Eine Anhörung kommt, bevor das Amt etwas zu…` | einfach | 51 | 14 | 2 | 22 | 85 | schachtel | Wenn du nicht antwortest, entscheidet das Amt nur mit dem, was es schon weiß. |

## Sicherheit der Abhängigkeiten

Workflow: `.github/workflows/sicherheit-abhaengigkeiten.yml` (montags 02:41 UTC und von Hand). Auswertung: `tools/sicherheit-auswerten.js`. Label: `pruefung-sicherheit`.

| Was | Wie |
|---|---|
| npm (Web und App) | `npm audit --omit=dev` für `package-lock.json` und `app/package-lock.json`, dazu OSV-Scanner (google/osv-scanner, feste Version mit Prüfsumme) |
| Android | Gradle-Lockfile wird im Lauf erzeugt (Init-Skript `dependencyLocking`, Repo bleibt unverändert). Geprüft wird nur `releaseRuntimeClasspath` (was in der App landet). Build-Werkzeuge (Lint, AAPT, Kotlin-Compiler) bleiben draußen: Sie brachten im ersten Lauf 39 Fehlalarme (netty, protobuf, guava-jre), die nie auf ein Handy kommen |
| iOS | Die App nutzt Swift Package Manager, kein CocoaPods. `Package.resolved` wird im Lauf erzeugt, soweit das unter Linux geht; sonst steht es im Bericht unter „nicht geprüft“. Die iOS-Plugins sind dieselben npm-Pakete wie in `app/package-lock.json` |
| Befund | hoch/kritisch (CVSS ab 7,0; FIRST CVSS v3.1, Abschnitt 5) oder Schadcode (MAL-…) in Paketen, die mit der App ausgeliefert werden. Dann Issue mit Label `pruefung-sicherheit` (ein offenes Issue wird aktualisiert, nie doppelt), Lauf rot. Ohne Befund wird das offene Issue geschlossen |
| Nicht als Befund | Entwicklungswerkzeuge (dev: Capacitor-CLI, ESLint, Playwright …). Sie landen nicht in der App und stehen nur im Bericht des Laufs |
| MobSF (Statikscan der APK) | weggelassen: APK-Build plus MobSF-Image kosten etwa 15–20 Minuten je Lauf; die Befunde (Manifest, Rechte, Netzwerk) decken `test/test-sicherheit.js` und `test/e2e-sicherheit.js` schon ab, der Rest wären ohne Handpflege meist Fehlalarme |

**Stand 03.12.2026 (lokal, OSV-Scanner v2.7.0):** `npm audit --omit=dev`: 0 Lücken in beiden Lockfiles. OSV: 0 Meldungen in ausgelieferten Paketen; 20 Meldungen (19 hoch, 1 mittel) im Entwicklungswerkzeug `tar` 7.5.22 (über die Capacitor-CLI in `app/package-lock.json`, dev), behoben ab 7.5.24 bzw. 8.0.0. Kein Befund für die App; `tar` bei Gelegenheit aktualisieren.

**Erster Lauf auf GitHub (03.12.2026, Lauf 47157803179):** kein Befund. Geprüft: beide package-lock.json, 95 Android-Bibliotheken der App (releaseRuntimeClasspath), iOS `Package.resolved` (unter Linux auflösbar). Der Lauf davor (alle Gradle-Konfigurationen) hatte Issue #253 angelegt (Fehlalarm aus Build-Werkzeugen); der Lauf ohne Befund hat es selbst geschlossen.
