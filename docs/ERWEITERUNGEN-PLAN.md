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
| 7 | Übersetzungen der Erweiterungen | teilweise (03.12.2026): „Brief prüfen“ in allen 12 Sprachen (502 Texte, `src/lang/erweiterungen/`, `erweiterungen/sprache.js`); offen siehe Abschnitt „Übersetzungen der Erweiterungen“ |
| 8 | Dokumentscanner, Mitteilungen, Kauf in der App (braucht App-Einbau, erst nach Freigabe) | später |
| 9 | **Übernächstes Update** (Entscheidung David 02.12.2026): feste Ausfüllhilfen für die 5 häufigsten Anträge (Grundsicherungsgeld-Hauptantrag + Anlagen, Wohngeld, Kinderzuschlag, Pflegegrad-Antrag, Grundsicherung im Alter) – Frage für Frage erklärt, Werte aus dem Check zum Abschreiben, keine mitgelieferten Vordrucke, jede Erklärung mit amtlicher Quelle, Fable-Prüfung. Ersetzt in der Start-Version die ausgeblendete Formular-Hilfe (docs/UMFANG-START.md) | gebaut, in der Start-Version aus (Schalter `UMFAENGE.start.ausfuellhilfe`, docs/AUSFUELLHILFE.md); offen: Fable-Prüfung, Übersetzung |
| 10 | **Danach** (Entscheidung David 02.12.2026): Angaben direkt in ausfüllbare amtliche PDF übernehmen – Nutzer lädt das PDF selbst von der Amtsseite (keine mitgelieferten Vordrucke), SoLo füllt bekannte Felder aus dem Check; zuerst bundesweit einheitliche Formulare (Grundsicherungsgeld-Hauptantrag + Anlagen, Kinderzuschlag); Fassungserkennung je Formular (unbekannte Fassung → nichts eintragen), Kontrollansicht aller Felder vor dem Speichern, Tests je Fassung; Haftungsfrage vorausgefüllter Felder zum Anwalt (docs/PRUEFUNG-ANWALT.md). Online-Anträge: nur Kopier-Knöpfe je Frage | umgesetzt 03.12.2026 (nur App, Start-Version aus; HA, KDU, EK, VM 10/2026; KiZ-PDFs verschlüsselt → nur Hinweis), Doku `docs/AUSFUELLHILFE.md` |

## Übersetzungen der Erweiterungen (Punkt 7, Stand 03.12.2026)

- **Wie:** Die festen deutschen Texte des Prüfpakets bleiben im Code. `erweiterungen/sprache.js` ersetzt bei anderer App-Sprache die sichtbaren Texte unter „Brief prüfen“ (Textknoten, placeholder, aria-label) durch die Übersetzung aus `src/lang/erweiterungen/<Sprache>.json` (Schlüssel `ppx.*`, deutscher Text in `de.json`, lädt mit der Sprache). Schreiben an Ämter und Vermieter (Textfelder) bleiben deutsch und förmlich. Zurück auf Deutsch stellt alles her. Rechtsbegriffe mit deutschem Begriff in Klammern (z. B. „housing benefit (Wohngeld)“).
- **Übersetzt (12 Sprachen):** alle sichtbaren festen Texte aus `vorschau.html` und `vorschau.js` (Pflegegutachten-Check, Widerspruch/Höherstufung, Bescheid-Checks Grundsicherungsgeld, Grundsicherung im Alter, Wohngeld, Kinderzuschlag, Nebenkosten, „Anderer Brief“, Fristen, Kopieren), die Knöpfe und Hinweise zum Abgeben der Schreiben (`src/app.js`), Namen der Posten, Hinweise und „Nicht geprüft“ aus `bescheid-*.js`. Prüfung: `test/test-erw-sprachen.js`.
- **Nachgetragen (03.12.2026, zweiter Durchgang):** (1) Pflegegutachten-Formular: Alltagserklärung je Kriterium (64), Kurzform und Bedeutung der Stufen, Bereiche, Sätze der Erklärung und Zusammenfassung; amtliche Namen bleiben deutsch. (2) Befunde der Nebenkosten-Prüfung mit eingesetzten Posten, Privat- (neutral) und Profi-Fassung getrennt. (3) Begründungen der Profiansicht (`grund` in `bescheid-*.js`). Technik: Schlüssel `ppm.*`, der deutsche Text steht nur im Modul (`Pflege.TEXTE`, `Nebenkosten.TEXTE`, `Bescheid*.TEXTE`, Ausgabe unverändert), Übersetzungen in `src/lang/erw-module/<Sprache>.json` (laden mit der Sprache; `de.json` dort nur Vergleichsfassung) – der beim Start geparste deutsche Teil wächst dadurch nicht. `sprache.js` übersetzt zusätzlich Kriterium mit Nummer, „amtlich (Kurzform)“, Satzfolgen und eingesetzte Listen. (4) Einfache Sprache der Modul-Texte in `src/lang/einfach/brief/brief.json` (Begründungen der Profiansicht bleiben fachlich). (5) Sie-Ebene: deutsch über `src/lang/sie/brief/brief.json`; übersetzte Texte in tr, ru, uk, pl, ro, fr über `src/lang/sie/erw/<Sprache>.json` (nur VARIANTE=pflege); `sprache.js` erkennt den schon in Sie-Form gesetzten deutschen Text. Prüfung: `test/test-erw-sprachen.js`. Offen: (6) Erklärtexte aus `brief-lesen.js` (eigener Auftrag). (7) Keine muttersprachliche Prüfung; je Sprache Stichprobe rückübersetzt.

## Prüfvermerk (03.12.2026): Übersetzungen der Erweiterungen (Punkt 7)

Unabhängige Prüfung der 12 Sprachdateien `src/lang/erweiterungen/*.json` (502 Schlüssel) und von `briefe.nurDe` (13 Sprachen + Einfach). Verfahren: Rückübersetzung aller Rechtstexte (ppx.442–451, 306/307, 363, 398/400, 495–502) in allen 12 Sprachen, dazu je Sprache dieselbe Zufalls-Stichprobe von 30 weiteren Schlüsseln; maschineller Abgleich aller 502 Schlüssel je Sprache auf Zahlen, Paragrafen, Gesetzesnamen, Platzhalter, Klammern. Gesetzesstellen am 03.12.2026 auf gesetze-im-internet.de abgerufen. **Keine muttersprachliche Prüfung** (bleibt offen, vor allem Somali, Paschto, Dari).

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Zahlen, Paragrafen, Gesetzesnamen, Platzhalter: in allen 12 Sprachen und 502 Schlüsseln wie im Deutschen | – | keine nötig | maschineller Abgleich; `test/test-sprachen-zahlen.js`, `test/test-erw-sprachen.js` |
| so ppx.497: Sinn verdreht („die Bruttorente kann etwas höher sein“ statt „der Freibetrag kann mit der Bruttorente etwas höher sein“; „Bruttorente gibt es nicht“ statt „fehlt“) | hoch | neu gefasst | § 82a Abs. 1 SGB XII |
| ps, fa, fa-AF ppx.398: „übernehmen“ als „annehmen/akzeptieren“ übersetzt (Amt „akzeptiert“ die Nachzahlung statt sie zu zahlen); ps „fällig“ als „wird gezahlt“ | hoch | „auf sich nehmen/tragen“; ps „Monat, in dem die Zahlung fällig ist“ | § 22 Abs. 1 SGB II (Text unverändert deutsch) |
| ps ppx.400: „verrechnet“ als „rechnet zusammen mit“ (unklar) | mittel | „zieht von den Kosten der Unterkunft ab“ | § 22 Abs. 3 SGB II: Guthaben mindern die Aufwendungen „nach dem Monat der Rückzahlung oder der Gutschrift“ |
| ps ppx.501/502: „um bis zu {1} höher“ las sich als „steigt auf {1}“ | mittel | „kann bis zu {1} mehr sein“ | deutscher Text |
| so ppx.446/447: „weniger“ als „ein wenig“; „darf weniger oder nichts mehr zahlen“ unklar | mittel | klar gefasst (kürzen oder Zahlung einstellen) | § 39 Nr. 1 SGB II |
| ps ppx.446: Rückforderung „wird gezahlt, wenn …“ (Passiv, wer zahlt unklar) | niedrig | „müssen Sie meist erst zahlen, wenn …“ | § 86a Abs. 1 SGG |
| Deutsche Rechtsbegriffe fehlten in Klammern, obwohl man sie beim Gericht oder im Bescheid braucht: Eilantrag, Sozialgericht, Verwaltungsgericht, aufschiebende Wirkung, Klage, Rechtsbehelfsbelehrung (ppx.442, 446–451, 363; alle 12 Sprachen) | mittel | in Klammern ergänzt (13 Stellen je Sprache) | Vorgabe „Rechtsbegriffe mit deutschem Begriff in Klammern“ |
| ppx.073: Klammerbegriff doppelt („(Grundsicherung im Alter) … (Grundsicherung)“) in ru, uk, pl, ro, fr, fa, fa-AF, ps | niedrig | zweite Klammer entfernt | – |
| ppx.019: „falsch“ abgeschwächt zu „ungenau“ (tr, fr, pl, ro, ar, uk, fa, fa-AF); so holprig | niedrig | „falsch“ | deutscher Text |
| ppx.239: ar „deshalb“ statt „dafür“; so „deswegen würde sich vieles ändern“ | niedrig | „dafür müsste sich einiges ändern“ | deutscher Text |
| ppx.370: pl, ro „weniger“ statt „zu wenig“ | niedrig | korrigiert | deutscher Text |
| ru ppx.502: Freibetrag als „Vergünstigung“ (sonst „вычет“) | niedrig | „nicht angerechneter Betrag“ | – |
| fa-AF ppx.499: iranisches Fachwort für Selbständige; tr ppx.501 Wortstellung missverständlich; tr ppx.398 „fällig“ | niedrig | Dari-üblich umschrieben; umgestellt | – |
| „kann“ bleibt „kann“, „in der Regel/meist“ erhalten, keine Zusagen; Anrede: Du (en, tr, ar, ru, uk, pl, ro, fr, so), höflich (fa, fa-AF, ps) | – | kein Fehler gefunden | Rückübersetzung, Suche nach Sie-Formen |
| `briefe.nurDe` (13 Sprachen + Einfach): sinngleich mit dem deutschen Text | – | keine nötig | Rückübersetzung |
| Rechtslage der geprüften Texte: Bekanntgabe am vierten Tag (§ 37 Abs. 2 SGB X); keine aufschiebende Wirkung bei Aufhebung und Minderung (§ 39 Nr. 1 SGB II); aufschiebende Wirkung als Regel (§ 86a Abs. 1 SGG, § 80 Abs. 1 VwGO); Freibetrag 30 % (§ 82 Abs. 3 SGB XII); Grundrenten-Freibetrag „aus der gesetzlichen Rente“ (§ 82a Abs. 1 SGB XII); sechs Monate, Mindesteinkommen 900/600 € (§ 6a Abs. 1 Nr. 2, Abs. 8 BKGG) | – | stimmt | gesetze-im-internet.de, Abruf 03.12.2026 |
| Deutscher Text ppx.499: „sechs Monate vor dem Antrag“; das Gesetz sagt „vor Beginn des Bewilligungszeitraums“ (meist der Antragsmonat) | niedrig | **offen** (deutscher Grundtext im Code, nicht Teil dieses Auftrags) | § 6a Abs. 8 Satz 1 BKGG |
| „Einwände“ gegen die Nebenkostenabrechnung (ppx.388, 453) heißen in ar, fa, fa-AF, ps, ru, uk wie der „Widerspruch“ gegen einen Bescheid | niedrig | **offen** (kein Fehler, aber verwechselbar; bei muttersprachlicher Prüfung klären) | – |
| Nicht geprüft: die übrigen rund 445 Schlüssel je Sprache im Wortlaut (nur maschinell auf Zahlen und Platzhalter) | – | **offen** | – |

## Prüfvermerk (03.12.2026, zweiter Durchgang): Modul-Texte `ppm.*` und Sie-Fassungen (Punkt 7)

Unabhängige Prüfung auf Branch `claude/nu-erw-sprachen2`. Verfahren: Rückübersetzung der Nebenkosten-, Bescheid- und Pflege-Texte (`ppm.nk.*`, `ppm.sgb2.*`, `ppm.gsa.*`, `ppm.wg.*`, `ppm.kiz.*`, `ppm.pk.z.*`, `ppm.pk.ink`, `ppm.pk.so.*`) in so, ps, fa-AF, ar; die neutralen Privat-Fassungen in allen 12 Sprachen und Einfacher Sprache; maschineller Abgleich aller 220 Schlüssel je Sprache auf Zahlen, Paragrafen, Platzhalter; alle Sie-Fassungen in `src/lang/sie/erw` gegen die aktuelle Du-Fassung. Gesetze am 03.12.2026 auf gesetze-im-internet.de abgerufen. **Keine muttersprachliche Prüfung.**

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Sie-Fassungen waren älter als die korrigierten Du-Fassungen: In ppx.363, 442, 446–451 (tr, ru, uk, pl, ro, fr) fehlten die deutschen Rechtsbegriffe in Klammern (Eilantrag, Sozialgericht, Verwaltungsgericht, aufschiebende Wirkung, Klage); ppx.073 hatte noch die doppelte Klammer „(Grundsicherung)“. | mittel | Sie-Fassungen aus der aktuellen Du-Fassung neu gebildet (nur Anrede geändert). | Vorgabe „Rechtsbegriffe mit deutschem Begriff in Klammern“ |
| Du-Anrede in SoLo Pflege & Rente, weil der Sie-Eintrag fehlte: ppx.449/450 in ru, uk, pl, ro („дай“, „daj“, „Dă“), ppx.009/058/092 in ru („в твоём“), ppx.403 in ru, uk, pl, ro, ppx.442 in ro, dazu 15 Texte in pl und 9 in ro (ppx.022, 176, 178, 181, 182, 185, 192, 220, 273, 292, 316, 323, 369, 464, 493). Die Prüfliste der Du-Formen kannte diese Wörter nicht. | mittel | Sie-Einträge ergänzt. `test/sie-du-formen.js` um „твоём“, „дай“, „Сравни“, „Порівняй“ erweitert; dadurch gefunden und ergänzt: `bp.datum.frage` in `src/lang/sie/ru.json`, `uk.json`. | `test/test-sie-ebene.js`, `test/test-erw-sprachen.js` |
| Paschtu `ppm.pk.z.geld`, `.geld1`: Entlastungsbetrag als „د سپکاوي مبلغ“; „سپکاوی“ heißt Beleidigung, Herabsetzung. | hoch | „د بار کمولو مبلغ (Entlastungsbetrag)“ wie in `pflege/ps.json`. | deutscher Text |
| Somali `ppm.nk.zuSpaet`: „way dhacaysaa“ kann auch „findet statt“ heißen (Sinn umgekehrt: Nachzahlung fällt an). | hoch | „… looma baahna in la bixiyo“ (muss voraussichtlich nicht gezahlt werden). Nur Profiansicht. | deutscher Text |
| Somali, Paschtu `ppm.nk.frist`: „Ein Guthaben muss er trotzdem auszahlen“ als „das restliche Geld muss trotzdem gezahlt werden“ (wer an wen, blieb offen). | mittel | Klar gefasst: Guthaben des Mieters, Vermieter zahlt aus; deutscher Begriff in Klammern. | § 556 Abs. 3 Satz 3 BGB |
| Somali `ppm.nk.heiz0`, `.heiz` (auch neutral): „nach Verbrauch“ als „für den Verbrauch“. | niedrig | „si waafaqsan isticmaalka“ (entsprechend dem Verbrauch). | § 7 Abs. 1 HeizkostenV |
| Arabisch `ppm.sgb2.mehrWW`, `ppm.gsa.mehrWW`: Boiler als „غلاية“ (Wasserkocher). | niedrig | „سخان بخزان (Boiler)“. | deutscher Text |
| Paschtu `ppm.nk.heiz0`, `.co2fehlt` (Passiv), `ppm.gsa.freibetrag.netto` („statt“ ohne „د“); Somali `ppm.nk.nicht.7` ohne den Begriff Nebenkostenprivileg. | niedrig | korrigiert | – |
| Deutscher Grundtext `ppm.gsa.kdu`: nur „§ 35 Abs. 2 SGB XII“. Abs. 2 regelt die Mitteilung im ersten Bescheid, die Senkung der Kosten (in der Regel längstens sechs Monate) steht in Abs. 3 Satz 2; die App nennt an anderer Stelle Abs. 3. | niedrig | „§ 35 Abs. 2 und 3 SGB XII“ im Modul, in 13 Sprachdateien und in Einfacher Sprache. | § 35 Abs. 2, Abs. 3 Satz 2 SGB XII |
| Privat-Fassungen (`.neutral`) der Nebenkosten-Befunde: in allen 12 Sprachen und in Einfacher Sprache nur Eingabe und allgemeine Regel („Die allgemeine Regel nennt …“, „laut Eingabe“); kein „falsch“, „zu viel“, „nicht umlagefähig“, „entfällt“, „darf kürzen“. | – | kein Fehler | § 2 Abs. 1 RDG; Rückübersetzung |
| Zahlen und Paragrafen in allen 12 Sprachen wie im Deutschen (220 Schlüssel). Schwellen 12,5 / 27 / 47,5 / 70 / 90 Punkte; Kinder: Vergleich mit altersentsprechend entwickelten Kindern; bis 18 Monate eine Stufe höher. | – | stimmt | § 15 Abs. 3 Satz 4, Abs. 6, Abs. 7 SGB XI |
| Kinderzuschlag: Freibetrag bis 348 € (100 + 84 + 144 + 20), mit minderjährigem Kind 378 € (Grenze 1.500 €); Minderung um 45 % des Kindeseinkommens und um 45 % der Erwerbseinkünfte über dem Bedarf, anderes Einkommen voll. Quelle stand im Code nur allgemein. | niedrig | Quellenzeile mit Abrufdatum in `erweiterungen/bescheid-kiz.js` ergänzt. | § 11b Abs. 2, 3 SGB II; § 6a Abs. 3 Satz 3, Abs. 6 BKGG |
| Nebenkosten-Regeln: 12 Monate Abrechnungsfrist, Ausschluss der Nachforderung; Verwaltung und Instandhaltung keine Betriebskosten; Kabelgebühren nur „bis zum 30. Juni 2024“; sonstige Betriebskosten Nr. 17; Glasfaser höchstens 60 € im Jahr; 50 bis 70 % nach Verbrauch; Kürzung 15 %; Kürzung 3 %. | – | stimmt | § 556 Abs. 3 BGB; § 1 Abs. 2, § 2 Nr. 15, 17 BetrKV; § 72 Abs. 2 TKG; § 7 Abs. 1, § 12 Abs. 1 HeizkostenV; § 7 Abs. 4 CO2KostAufG |
| Weitere Zahlen: Freibetrag 30 % (§ 82 Abs. 3 Satz 1 SGB XII), Kostensenkung (§ 22 Abs. 1 SGB II). | – | stimmt | gesetze-im-internet.de |
| BGH VIII ZR 62/19 (Notdienstpauschale): Datum 18.12.2019 und Aktenzeichen in der Trefferliste von juris.bundesgerichtshof.de bestätigt; der Volltext ließ sich am 03.12.2026 nicht abrufen. | niedrig | **offen** (Inhalt nicht erneut am Volltext geprüft) | juris.bundesgerichtshof.de |
| `ppm.nk.nicht.7` sagt „Kabelfernsehen ist … nicht mehr umlagefähig“. Der Betriebsstrom der Verteilanlage bleibt umlagefähig; weggefallen sind die Kabelgebühren. | niedrig | **offen** (deutscher Grundtext, nur Profiansicht; bei Änderung alle Sprachen nachziehen) | § 2 Nr. 15 Buchst. a und b BetrKV |
| Dari (fa-AF): Nebenkosten-Texte wortgleich mit Persisch („صاحبخانه“, „مستأجر“, „اجاره“); verständlich, aber nicht Dari-üblich (so auch in `erweiterungen/fa-AF.json`). Arabisch „الحساب“ für Abrechnung ist verwechselbar mit „Konto“. | niedrig | **offen** (muttersprachliche Prüfung) | – |
| Nicht geprüft: die 64 Alltagserklärungen des Pflegegutachtens (`ppm.pk.k.*`) im Wortlaut, nur Zahlen und Platzhalter; Sie-Fassungen der `ppm.*`-Texte nur maschinell. | – | **offen** | – |

## Gesprächsansicht (zweisprachig) für Beratungsstellen (gebaut 03.12.2026, nächstes Update)

Wunsch David 03.12.2026, gehört zur Profi-Lizenz. Berater und Ratsuchende sehen dasselbe nebeneinander: links in der Sprache der Ratsuchenden, rechts Deutsch.

| Punkt | Stand |
|---|---|
| Schalter Einstellungen > Für Fachkräfte, nur mit gültiger Profi-Lizenz im Beratungsmodus, nur bei App-Sprache ≠ Deutsch; ohne Lizenz ausgegraut mit Hinweis und Kontakt | fertig |
| Breit (ab 1000 px, auch PWA): Ergebnis des Leistungs-Checks, Brief-Erklärung (Anhörung, Mitwirkung, Termin, Kindergeld), Fristen-Übersicht, Pflege-Leistungen je Pflegegrad (nur wo die Pflege-Übersicht übersetzt ist) | fertig |
| Schmal (Handy): je Karte „Auf Deutsch zeigen“ / zurück | fertig |
| Barrierefreiheit: lang/dir je Spalte, Spaltenköpfe, 44-px-Knöpfe, Vorlesen bleibt auf der linken Spalte (Karten), Druck zweispaltig | fertig |
| Nicht zweispaltig (bleiben einspaltig): „Gut zu wissen“-Tipps unter den Karten, Kasten „Beachten“ über den Karten, Nachrechnen von Bescheiden (Prüfpaket) | bewusst offen |

Technik und Tests: siehe `docs/ERWEITERUNGEN.md`, Abschnitt „Privat und Profi“; `test/test-gespraech-dom.js`.

## Gesprächsansicht (zweisprachig) für Beratungsstellen (gebaut 03.12.2026, in der Start-Version seit 07.12.2026, Entscheidung David)

Wunsch David 03.12.2026, gehört zur Profi-Lizenz. Berater und Ratsuchende sehen dasselbe nebeneinander: links in der Sprache der Ratsuchenden, rechts Deutsch.

| Punkt | Stand |
|---|---|
| Schalter Einstellungen > Für Fachkräfte, nur mit gültiger Profi-Lizenz im Beratungsmodus, nur bei App-Sprache ≠ Deutsch; ohne Lizenz ausgegraut mit Hinweis und Kontakt | fertig |
| Breit (ab 1000 px, auch PWA): Ergebnis des Leistungs-Checks, Brief-Erklärung (Anhörung, Mitwirkung, Termin, Kindergeld), Fristen-Übersicht, Pflege-Leistungen je Pflegegrad (nur wo die Pflege-Übersicht übersetzt ist) | fertig |
| Schmal (Handy): je Karte „Auf Deutsch zeigen“ / zurück | fertig |
| Barrierefreiheit: lang/dir je Spalte, Spaltenköpfe, 44-px-Knöpfe, Vorlesen bleibt auf der linken Spalte (Karten), Druck zweispaltig | fertig |
| Nicht zweispaltig (bleiben einspaltig): „Gut zu wissen“-Tipps unter den Karten, Kasten „Beachten“ über den Karten, Nachrechnen von Bescheiden (Prüfpaket) | bewusst offen |

Technik und Tests: siehe `docs/ERWEITERUNGEN.md`, Abschnitt „Privat und Profi“; `test/test-gespraech-dom.js`.

## Übernächstes Update

- **Installierbare Web-App (PWA) für Windows, Linux, Mac und Tablets** (vorgemerkt, Entscheidung David 02.12.2026; **gebaut 03.12.2026, nicht veröffentlicht**: `npm run build:pwa`, Freischalten siehe `docs/PWA.md`): Manifest + Service Worker für die Browser-Fassung auf GitHub Pages, offline, automatische Updates. Zielgruppe vor allem Beratungsstellen am PC (zusammen mit der Profi-Lizenz). Optional danach Eintrag im Microsoft Store (PWA). Keine eigene Desktop-App.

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

Nachtrag 03.12.2026 (Verkaufsprüfung, Branch `claude/sg-brief`): Offener Punkt (2) erledigt. Die Erklärtexte stehen als `bp.erkl.anh`, `bp.erkl.mit`, `bp.erkl.termin`, `bp.erkl.kg` in `src/lang/zusatz/*.json` (13 Sprachen), Einfache Sprache (`src/lang/einfach/zusatz.json`) und Sie-Ebene (`src/lang/sie/de, einfach, tr, ru, uk, pl, ro, fr`); `src/app.js` zeigt sie über den Schlüssel. Deutscher Text unverändert gleich `BriefLesen.ERKLAERUNG` (Test `test/test-brief-sg.js`). Inhalt rechtlich unverändert; Übersetzungen nicht muttersprachlich geprüft (wie (1)). Dazu: SoLo Pflege & Rente siezt in „Brief prüfen“ (Wörterbuch `src/lang/sie/brief/brief.json`), „Frist merken“ bei Dauer-Fristen rechnet nur mit dem geprüften Briefdatum im Feld.

### Prüfvermerk (03.12.2026): Brief – Übersetzungen und Fassungen (`bp.erkl.*`, `bp.abgeben.*`, Einfach „Nicht geprüft“)

Unabhängige Prüfung auf Branch `claude/sg-brief`. Amtliche Quellen abgerufen am 03.12.2026 (gesetze-im-internet.de). Übersetzungen per Rückübersetzung geprüft, nicht muttersprachlich.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Paschtu `bp.erkl.anh`: „bevor“ fehlte. Der Satz sagte: Die Anhörung findet statt, wenn das Amt zu deinen Ungunsten entscheidet (Sinn verkehrt, Anhörung wirkt nutzlos). | hoch | `src/lang/zusatz/ps.json`: „مخکې له دې کېږي چې …“ (bevor). | § 24 Abs. 1 SGB X |
| Türkisch `bp.erkl.anh` (Du und Sie): „ödemeyi kesmeden“ heißt eher „Zahlung einstellen“ als „kürzen“ (verschärft). | mittel | „ödemeyi azaltmadan“ (kürzen) in `zusatz/tr.json`, `sie/tr.json`. | deutscher Text |
| Französisch `bp.abgeben.amt` (Du und Sie): „preuve de dépôt“ ist der Beleg der Aufgabe bei der Post, nicht des Einwurfs beim Empfänger. | niedrig | „preuve de remise dans la boîte aux lettres“ in `zusatz/fr.json`, `sie/fr.json`. | deutscher Text |
| Arabisch `bp.abgeben.amt/.vermieter`: „إثبات الإيداع“ gleiches Missverständnis (Aufgabe statt Einwurf). | niedrig | Amt: „… في صندوق بريد المستلم“ ergänzt; Vermieter: deutscher Begriff Einwurf-Einschreiben genannt (wie in den anderen Sprachen). | deutscher Text |
| Dari `bp.erkl.termin`: „تذکره“ meint den afghanischen Ausweis; gemeint ist jeder Ausweis. | niedrig | „سند هویت (Ausweis)“. | deutscher Text |
| Geprüft und richtig: Paragrafen und Fristen in allen 13 Sprachen, Einfach und Sie identisch (§ 66 SGB I; § 32, § 7b Abs. 4, § 39 SGB II; §§ 122, 347, 355 AO; „ein Monat“, „vierter Tag“, „drei Termine“). „kann“ bleibt überall „kann“ (keine Zusage, keine Verschärfung). fa, fa-AF, ps in Höflichkeitsform. Sie-Fassungen (de, einfach, tr, ru, uk, pl, ro, fr) sinngleich. | – | keine | § 32 SGB II (wiederholt, 30 %, ein Monat), § 7b Abs. 4 SGB II (drei aufeinanderfolgende Meldeaufforderungen), gesetze-im-internet.de |
| `bp.abgeben.amt` fachlich richtig: Widerspruch schriftlich, in elektronischer Form (qualifizierte Signatur) bzw. schriftformersetzend oder zur Niederschrift; eine einfache E-Mail genügt nicht. „in der Regel“ ist richtig, weil das Schreiben an die Pflegekasse nicht immer ein Widerspruch ist. | – | keine | § 84 Abs. 1 SGG; § 70 Abs. 1 VwGO; § 36a Abs. 2, 2a SGB I, gesetze-im-internet.de |
| Einfache Sprache, 6 Hinweise „Nicht geprüft“ (`src/lang/einfach/brief/brief.json`): inhaltlich gleich dem Standardtext; § 6a Abs. 8 BKGG (6 Monate), § 82a SGB XII, § 259 BGB, 150/300 € unverändert. | – | keine | Abgleich mit `erweiterungen/bescheid-*.js`, `nebenkosten.js` |

Offen: (1) Somali, Paschtu, Dari, Persisch, Arabisch weiter nicht muttersprachlich geprüft. (2) Knöpfe am Schreiben („Als PDF teilen“, „Drucken“, „PDF speichern“, `src/app.js` `schreibenKnopf`) sind fest deutsch im Code; nicht Teil dieser Prüfung.

## Prüfvermerk (02.12.2026): Bescheid-Prüfung Privat / Profi aus PR #230

Unabhängige Prüfung. Gesetzestexte abgerufen am 02.12.2026 auf gesetze-im-internet.de. BGH I ZR 113/20 wurde nicht erneut abgerufen (Stand: Projektunterlage `docs/PRUEFUNG-ANWALT.md`).

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Nebenkosten, Privatansicht: Die Befunde enthielten weiter die rechtliche Einordnung des Einzelfalls („ist nicht umlagefähig“, „trägt der Vermieter“, „darf um 15 % gekürzt werden, hier … €“, „müssen neu berechnet werden“), dazu der Hinweis „entfällt die Nachzahlung voraussichtlich ganz“, die Tabelle „Alle Posten mit Bewertung“ und „Strittige Posten erst mit dem Vermieter klären“. | hoch | Jeder Befund hat eine neutrale Fassung (`neutral` in `erweiterungen/nebenkosten.js`): nur Eingabe und allgemeine Regel. Privat: keine Hinweise zum Ausgang, Tabelle „Alle Posten“ nur mit „prüfen lassen“, neuer Text `pb.nk.abr` (13 Sprachen, Einfache Sprache). Profi unverändert. | § 2 Abs. 1 RDG; § 556 Abs. 3 BGB; § 1 Abs. 2, § 2 BetrKV; § 7 Abs. 1 HeizkostenV |
| Einwendungsfrist des Mieters wurde bis zum Monatsende gerechnet (Zugang 10.06.2026 → 30.06.2027). Das Gesetz sagt „bis zum Ablauf des zwölften Monats nach Zugang“. Die taggenaue Lesart (10.06.2027) ist die frühere; ein zu spätes Datum kostet den Mieter alle Einwände. Welche Lesart die Gerichte anwenden, habe ich amtlich nicht belegen können: taggenau ist die sichere Seite. | hoch | `einJahrNach` (taggenau, 29.02. → 28.02.) für `fristen.einwendungBis`; überall „in der Regel nur bis …“. Die Abrechnungsfrist des Vermieters bleibt beim Monatsende (für den Mieter die vorsichtige Seite). | § 556 Abs. 3 Satz 5 und 6 BGB; § 188 Abs. 2 BGB |
| Kinderzuschlag, Frist vorbei: Der Kasten sagte „Ist der Bescheid falsch, muss die Stelle ihn auch jetzt noch ändern“ und „höchstens für 4 Jahre“. Beim Kinderzuschlag muss die Familienkasse nur für die Zukunft zurücknehmen; für die Vergangenheit entscheidet sie nach Ermessen. | hoch | Neuer Text `bp.vb.kiz` (13 Sprachen, Einfache Sprache) ersetzt beim Kinderzuschlag `bp.vb.sonst.t`; der Absatz „Wie weit zurück gibt es Geld?“ entfällt dort. Quellenzeile um § 11 Abs. 5 BKGG ergänzt. Der Antrag selbst bleibt „nach § 44 SGB X“ (gilt mit dieser Abweichung). | § 11 Abs. 5 BKGG; § 44 Abs. 1 und 4 SGB X |
| Fristwahrender Widerspruch und Überprüfungsantrag (Privat) enthielten „… mir die zustehenden Leistungen in richtiger Höhe nachzuzahlen“ bzw. „zurückzunehmen, soweit er rechtswidrig ist“. Das unterstellt eine Bewertung und passt nicht zu jedem Bescheid (z. B. Rückforderung). | mittel | Im fristwahrenden Schreiben entfällt der Satz: Widerspruch bzw. Überprüfungsantrag, „Die Begründung reiche ich nach.“, Bitte um Eingangsbestätigung. Profi unverändert. | § 2 Abs. 1 RDG; § 84 SGG; § 44 SGB X |
| Rechtsgrundlage der Überprüfung je Leistung: § 44 SGB X gilt auch für Wohngeld und Kinderzuschlag, weil Wohngeldgesetz und Bundeskindergeldgesetz besondere Teile des Sozialgesetzbuchs sind. §§ 48, 51 VwVfG sind nicht einschlägig. Beim Wohngeld bleiben nur Widerspruch und Klage nach der VwGO (Hinweis `fri.wid.wg` vorhanden). | kein Fehler | keine | § 68 Nr. 9 und 10 SGB I; § 44 SGB X |
| Kinderzuschlag-Hinweise in der Privatansicht: „Dann ist ein … höherer Kinderzuschlag richtig.“ | niedrig | „Dann kann ein … höherer Kinderzuschlag herauskommen.“ | § 2 Abs. 1 RDG |
| Pflege: Überschrift „Wo das Gutachten zu niedrig ist“ und „Mit diesen Änderungen ergäbe sich Pflegegrad X“ lasen sich als Bewertung durch SoLo. | mittel | „Wo du es anders einschätzt als das Gutachten“; „Nach deinen Angaben ergäbe die Punkte-Rechnung Pflegegrad X. Ob das so ist, entscheidet die Pflegekasse nach einer neuen Begutachtung.“ | § 2 Abs. 1 RDG; § 15 SGB XI |
| Pflege-Widerspruch und Antrag auf Höherstufung bleiben in der Privatansicht mit Begründung. Einschätzung: vertretbar. Die Begründung besteht nur aus eigenen Angaben (eigene Stufe je Kriterium, eigener Alltagstext); SoLo zählt die Punkte nach der gesetzlichen Tabelle zusammen und prüft weder das Gutachten noch die Angaben rechtlich. Der Antrag auf Höherstufung ist ein gewöhnlicher Leistungsantrag. Restrisiko: Die Liste wird aus dem Vergleich mit dem Gutachten vorbelegt, und das Schreiben nennt einen Ziel-Pflegegrad. Das gehört in die Anwaltsfrage A1. | offen (Anwalt) | keine Umstellung auf fristwahrend; Wortlaut entschärft (Zeile darüber) | § 2 Abs. 1 RDG; § 33 Abs. 1 SGB XI; § 15 SGB XI |
| Test `test/test-profi-dom.js`: Sie-Ebene nicht geprüft; Nebenkosten nur auf „Fehler|strittig“; deutsche Liste ohne „rechtswidrig“, „zu viel“, „zu hoch“, „nicht umlagefähig“, „entfällt“. | mittel | Sie-Ebene aufgenommen, deutsche Liste erweitert, ganze Nebenkosten-Ansicht (auch verspätete Abrechnung), Hinweistext je Schreiben, Kinderzuschlag-Kasten. Die Wortlisten der anderen Sprachen bleiben Stichproben; sie ersetzen keine muttersprachliche Prüfung. | – |
| `docs/STORE-START.md`, `docs/STORE-START-SPRACHEN.md`: keine Formulierung „hilft beim Widerspruch“ oder „zu deinen Lasten“ gefunden. Privat-Texte `pb.*`, `bp.jc.was`, `home.brief.t`, `pl.*` (Deutsch, Einfache Sprache, Sie-Ebene, Stichprobe en/tr/ar/uk/fr): neutral. | kein Fehler | keine | – |

Offen: (1) Ein Überprüfungsantrag ganz ohne Begründung kann von der Stelle ohne Sachprüfung abgelehnt werden; `pb.ue.t` sagt nur „reiche sie nach“. Rechtsprechung dazu nicht amtlich abgerufen, daher nicht in den Text aufgenommen. (2) `pb.wid.t` „Er wahrt die Frist“ gilt nur, wenn das Schreiben unterschrieben und rechtzeitig bei der Stelle ankommt; steht in der Frist-Zeile daneben nur als Datum. (3) Neue Übersetzungen (`bp.vb.kiz`, `pb.nk.abr`) sind nicht muttersprachlich geprüft.

Nachtrag 02.12.2026 (zweiter PR zu #230): Die offenen Punkte (1) und (2) sind erledigt. (1) `pb.ue.t` endet mit „Ohne Begründung weiß die Stelle nicht, was sie prüfen soll.“ – bewusst ohne Aussage zu Erfolgsaussichten und ohne Rechtsprechungszitat. (2) `pb.wid.t`: „Er wahrt die Frist, wenn er unterschrieben ist und vor Fristende bei der Stelle ankommt.“ (§ 84 Abs. 1 SGG, § 70 Abs. 1 VwGO: schriftlich, Eingang bei der Stelle). Je 13 Sprachen, Einfache Sprache, Sie-Ebene; nicht muttersprachlich geprüft.
