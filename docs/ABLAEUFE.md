# Abläufe (Nutzerreisen) der App

Stand 13.12.2026, Pflicht nur Start (Vorgabe David: „Wie kann man sicher sein, dass wirklich alle Fehler gefunden werden?“; Qualitätstor Punkt 1 und 2 in CLAUDE.md).
Jede Zeile ist eine Nutzerreise, die **am Stück** laufen muss – nicht nur ihre einzelnen Bausteine. `tools/landkarte.js` liest diese Tabelle und
rechnet die Abdeckung der Abläufe je Fassung in Prozent aus (Bericht `docs/LANDKARTE.md`, Wochenbericht der Prüfbibliothek).

**Spalten (fest, maschinenlesbar – nicht umbenennen):**

| Spalte | Inhalt |
|---|---|
| Nr | A01, A02 … (eindeutig) |
| Rollen | `privat` (Ratsuchende selbst), `berater` (Beratungsstelle, Beratungsmodus/Profi-Lizenz), `weitergabe` (Daten gehen zwischen beiden hin und her) |
| Fassungen | immer `start` (Auslieferfassung) |
| Test | Test, der den Ablauf **am Stück** abdeckt: Testmarke `[marke]` oder Datei `test/….js`; mehrere mit `;` getrennt. `fehlt` = kein Ablauf-Test. |
| Bausteine | Tests, die nur Teile prüfen (zählen nicht als Abdeckung, Ausgangspunkt für den Ablauf-Test) |

Eine Ablauf-Zeile gilt je Fassung als abgedeckt, wenn eine genannte Marke bzw. Datei in einem Test steht, der wirklich läuft (Testlisten, npm-Skripte, Workflows).

**Pflicht: 100 % (Tor 1, `docs/ABGABE-PRUEFUNG.md`). Geprüft wird nur die Auslieferfassung (David 27.12.2026).** Die Abläufe der Vollversion und von SoLo Pflege & Rente (A12, A16–A19) sind entfallen, ihre Nummern werden nicht neu vergeben.
Neuer Ablauf-Test: Marke hier eintragen, `node tools/landkarte.js --schreiben`.

| Nr | Ablauf | Schritte | Rollen | Fassungen | Test | Bausteine |
|---|---|---|---|---|---|---|
| A01 | Leistungs-Check bis zur Antragsmappe | Start → Leistungs-Check (Schritt für Schritt oder alles auf einer Seite) → Ergebnis mit Karten → Antragsmappe | privat | start | test/e2e-rundgang.js; test/test-kette-check.js (start) | test/e2e-beh.js, test/test-ergebnis-dom.js |
| A02 | Antrag, Bescheid, Widerspruch (privat) | Check → Ergebnis → Antragsmappe → Meine Anträge → Bescheid prüfen → Abweichung → Widerspruch | privat | start | [kette-bescheid] | [ant], [profi], test/erweiterungen/test-bescheid.js |
| A03 | Antrag, Bescheid, Widerspruch (Beratung) | Beratungsmodus → Vorgang → Check → Bescheid prüfen (Profi-Ansicht mit Bewertung) → Widerspruch mit Begründung | berater | start | [kette-bescheid] | [profi], [wg-grenz10] |
| A04 | Brief, Frist, Erinnerung | Brief prüfen → Absender wählen oder einlesen → Frist erkannt → Frist merken → Mein Ordner/Fristen → Erinnerung (Hinweis, Handy-Erinnerung) → erledigt | privat | start | test/test-kette-brief.js; [ks-frist] (start) | [fristen-dom], [push], [brief-r1] |
| A05 | Brief einlesen (Foto/PDF) | Brief prüfen → PDF oder Foto wählen → Text gelesen → Absender erkannt → Werte übernommen → Prüfung | privat | start | test/e2e-pdf.js; [ks-foto] (start); test/app-test.js (start) | test/test-fotos-ocr.js, [brief-scan] |
| A06 | Beratung gibt an Ratsuchende weiter | Beratungsmodus → Vorgang → „An Klient weitergeben“ (ganz/Teile, PIN) → QR/SoLo-Datei → Import bei Ratsuchenden → Vorschau → neuer Vorgang, Fristen-Rückfrage | berater, weitergabe | start | test/test-weitergabe-dom.js | test/test-weitergabe.js, test/test-weitergabe-boese.js |
| A07 | Ratsuchende geben an die Beratung zurück | Vorgang bei Ratsuchenden (auch andere Sprache) → „An meine Beratungsstelle geben“ → Code → Import in der Beratung → gleiche Ergebnisse und Fristen | weitergabe, berater | start | [wg-rueckweg] | [wg-gross], [wg-rs-boese] |
| A08 | Widerspruch über die Weitergabe | Ratsuchende geben Bescheid weiter → Beratung prüft und schreibt Widerspruch → Rückgabe an Ratsuchende → Frist und Schreiben im Ordner | weitergabe, berater | start | [wg-widerspruch] | [wg-rueckweg] |
| A09 | Pflegegrad bis Widerspruch | Pflegegrad einschätzen → Ergebnis → beantragen (Antragsmappe) → Gutachten prüfen → Widerspruch | privat | start | [kette-pflege] | test/e2e-pflege.js, test/test-gutachten-vollstaendig.js |
| A10 | Pflege-Einschätzung und Höherstufung | Pflegegrad einschätzen → Übernahme in den Fragebogen → Höherstufung mit vorausgefüllter Gutachten-Prüfung → später weitermachen | privat | start | test/e2e-pflege.js; [kette-pflege] | test/erweiterungen/test-pflege.js |
| A11 | Pflege-Startkachel | Kachel Pflege → Pflegegrad-Frage → Übersicht (was beim Pflegegrad gilt) → Einschätzung → Zurück | privat | start | [pflege-ergebnis]; test/test-pflege-start.js (start) | test/test-pflege-einfach-dom.js |
| A13 | Vorgänge verwalten | Mein Ordner → Vorgang anlegen → wechseln → kopieren → schon gesperrten Vorgang öffnen (falsche PIN) und entsperren → löschen | privat, berater | start | [vorgaenge]; [vorgang-pin-dom]; [kette-ordner-start] (start) | test/test-vorgaenge.js, test/test-vorgang-pin.js |
| A14 | Profi-Lizenz und Gesprächsansicht | Profi-Lizenz einlesen → Profi-Ansicht (Bescheid) → Gesprächsansicht zweisprachig → Klient wechseln | berater | start | test/test-gespraech-dom.js; [kette-profi] | [profi], test/test-gespraech-dom.js, test/erweiterungen/test-lizenz.js |
| A15 | Für Klient zusammenstellen | Beratungsmodus → Ergebnis → Auswahl → Blatt (zweisprachig) → Teilen/Drucken | berater | start | test/test-klient-dom.js | – |
| A20 | Suche | Suchfeld → Begriff (Tippfehler, Alltagswort) → Treffer → Sprung in den Bereich → Zurück | privat | start | test/test-suche.js | – |
| A21 | Sprache wechseln | Einstellungen → Sprache → App in der Sprache (auch rechts-nach-links) → Check → Ergebnis | privat | start | test/test-anzeige.js; test/test-kette-check.js (start); [kette-ordner] (start) | test/test-sprachen-je-app.js, test/test-sprachpakete.js |
| A22 | Einfache Sprache | Einstellungen/Start → Einfache Sprache an → Check → Ergebnis → Antragsmappe | privat | start | test/e2e-einfach.js; [ks-einfach] (start) | test/test-pflege-einfach-dom.js, test/test-einfach-gleich.js |
| A23 | Große Schrift und kleine Handys | Einstellungen → Große Schrift → alle Seiten bedienbar (320 px, Systemschrift 200 %) | privat | start | test/e2e-klein.js | test/pruefbibliothek/oberflaeche-schwer.js |
| A24 | Daten sichern und löschen | Einstellungen → Sicherheit → PIN der App → alle Daten löschen (mit Rückfrage) → App leer | privat | start | test/test-sicherheit-dom.js; [ks-daten] (start); [kette-ordner-start] (start) | test/test-sicherheit-dom.js |
| A25 | Meine Anträge und Untätigkeit | Antrag gestellt → Meine Anträge → Frist Untätigkeit → Sachstandsanfrage | privat | start | [ks-antraege] (start) | [ant] |
| A26 | Start-Version: nur vier Bereiche | Start-Version → ausgeblendete Bereiche nicht erreichbar (Kachel, Suche, Adresse) → Daten bleiben | privat | start | test/test-umfang-start-dom.js (start) | – |
| A27 | Store-App ohne Netz | App starten (ohne Netz) → Sprache → Antragsmappe teilen/PDF → Foto-Scan → speichern | privat | start | test/app-test.js | test/e2e-sicherheit.js |
| A28 | Statistik ohne Namen (Monatssummen) der Beratungsstelle | Lizenz → Statistik einschalten → Vorgang → Check → Brief → Antrag → Widerspruch → Weitergabe → Beratung abschließen → Jahresübersicht/CSV → Dateien anderer Geräte einlesen → zurücksetzen | berater, weitergabe | start | [statistik-dom] (start) | [statistik] |
| A29 | Werte vom Kontoauszug übernehmen | Leistungs-Check → Einkommen → „Werte vom Kontoauszug übernehmen“ → Foto, PDF oder Text → „Das haben wir gefunden“ (Herkunft je Zeile, Haken) → übernehmen → Ergebnis | privat | start | [kette-kontoauszug] (start) | test/test-kontoauszug.js, test/test-kontoauszug-dom.js |
| A30 | Ausfüllhilfe zum Antrag | Check → Ergebnis → Antragsmappe → „Antragsformular ausfüllen“ → Werte aus dem Check kopieren → zurück zur Mappe | privat | start | [kette-ausfuellhilfe] (start) | test/test-ausfuellhilfe.js |
| A31 | Web-App am PC oder Tablet ohne Netz | Web-App öffnen → Service Worker speichert die App-Dateien → ohne Netz neu laden → Leistungs-Check mit Kontoauszug → Ausfüllhilfe | privat | start | test/e2e-pwa.js (start) | test/test-pwa.js |
| A32 | Berater-Startseite „Fälle“ (Arbeitsplatz) | Lizenz → Beratungsmodus → Start „Fälle“ → Neuer Fall / Von Ratsuchenden bekommen → Zeile mit Status und Frist → Fall öffnen → Brief einlesen → Frist merken → Zeile rutscht nach oben; Suche, „Weitere anzeigen“, gesperrter Fall, „nur Kürzel“; Ansicht für Ratsuchende: nichts davon | berater, weitergabe | start | [bw-faelle] | [ansicht-rs], [ansicht-rs-leck] |
| A33 | Antrag ausfüllen lassen bis zum Widerspruch | Check → Ergebnis → Antragsmappe → „Antrag ausfüllen lassen“ → Fragen → Vordruck → Meine Anträge: abgeschickt → Bescheid da → Bescheid prüfen → Widerspruch (Beratung mit Begründung, privat fristwahrend) | privat, berater | start | [kette-antraege] (start); [kette-absender] (start) | [antraege-einbau], [aw-bekannt] |
| A34 | Ein Haushalt, mehrere Anträge | Kindergeld → Wohngeld → Kinderzuschlag → Unterhaltsvorschuss → Jobcenter, nur Fehlendes gefragt → Name und Anschrift einmal ändern → alle Anträge und Briefe neu | privat, berater | start | [kette-antraege-haushalt] (start) | [antraege-einbau] |
| A35 | Antrag unterbrechen und Haushalt ändern | Antrag beginnen → Vorgang wechseln, neu starten, PIN-Sperre, Zurück → weitermachen → Kind dazu, Trennung, Umzug → alles löschen | privat | start | [kette-antraege-stoerung] (start) | test/test-antragsweg-app-browser.js |
| A36 | Heute schon Bescheid geben | Antrag öffnen → „Heute schon Bescheid geben“ → kurzer Brief → drucken → zurück zum Antrag; laufendes Wohngeld oder Kinderzuschlag: Hinweis statt Brief | privat | start | [antrag-vorab] (start) | – |
