# Asynchrone Wege in SoLo (Start) und Vorgangswechsel

Fehlerart „spätes Ergebnis nach Vorgangswechsel“ (Fable-Fund B1 zu #374): Ein Weg startet etwas, das später fertig wird (Texterkennung, PDF,
Gerät, Netz, Verschlüsselung). Wechselt die Person in der Zwischenzeit den Vorgang (Mein Ordner, Beratungsliste, neuer Vorgang, Löschen,
Sperre), darf das Ergebnis nicht im neuen Vorgang erscheinen und nicht dort gespeichert werden.

Regel für neue Wege: Lauf merken (Laufzähler wie `elNurAktuell` / `scanNurAktuell` in src/app.js, `laufNr` in src/kontoauszug.js), beim
Wechsel weiterzählen (`einleseResteLeeren` bzw. `zuruecksetzen` des Moduls), Ergebnis nur bei gleichem Lauf zeigen. Weg hier eintragen und im
Test `test/test-kette-async-wechsel.js` ergänzen (der Test prüft, dass jeder Eintrag `async:…` dort vorkommt).

Stand: 15.12.2026, ermittelt aus allen `.then(`, `await`, `setTimeout`, `FileReader` und `onload` in `dist/solo-start.html`, je Quelldatei.

## Wege mit Ergebnis im Vorgang (Test: [kette-async-wechsel], Wechsel und Gegenprobe)

| Weg | Kennung | Schutz |
|---|---|---|
| Brief prüfen: Foto (Texterkennung im Browser) | `async:brief-foto` | `elNurAktuell`, Merker je Lauf (`elMerker`) |
| Brief prüfen: PDF | `async:brief-pdf` | `elNurAktuell`, `merk.aktuell` (keine weiteren Seiten) |
| Formular verstehen: Foto | `async:formular-foto` | `scanNurAktuell` |
| Formular verstehen: PDF (Text und Vorschaubilder) | `async:formular-pdf` | Laufzähler, `merk.aktuell` |
| Formular verstehen: Kamera der App | `async:formular-kamera` | `scanNurAktuell` (Vorschaubild und Ergebnis) |
| Formular verstehen: mit Claude auswerten | `async:formular-claude` | `scanNurAktuell` |
| Kontoauszug: Bild | `async:kontoauszug-bild` | `laufNr` in src/kontoauszug.js |
| Kontoauszug: PDF | `async:kontoauszug-pdf` | `laufNr` in src/kontoauszug.js |
| Antrag ausfüllen lassen: gewählte Vordrucke lesen | `async:antragsweg-vordruck` | `lauf`, `holSeite` und Vorgang in `holen()`, src/antragsweg-app.js |
| An meine Beratungsstelle geben (Ratsuchende): SoLo-Datei und QR-Code (Verschlüsselung) | `async:weitergabe-rs-datei` | `rs.gen` in src/klient.js (zählt bei rsNeu, also beim Wechsel, und beim Zuklappen des Kastens); neuer Weitergabe-Code bei anderem Vorgang |

Nicht im Wechsel-Test, weil der Weg in SoLo Start (Web) nicht erreichbar ist, aber mit demselben Schutz:

| Weg | Schutz | Test |
|---|---|---|
| Brief prüfen: Dokument-Scanner bzw. Kamera der App (`fotoText`) | `elNurAktuell`; Scan-Ordner nur vom neuesten Scan geleert (`scanLaufNr` in `fotoText`) | [kette-bild-bescheid-scan] |
| Fragen-Bildschirm: Formulare eines Antrags nacheinander füllen und speichern, vorher fehlende Vordrucke holen (danach Lauf, Vorgang, Stand und Sperren neu geprüft) | Laufzähler, Vorgang und ctx in `fuellenAlle()`, src/antragsfragen.js; jede Eingabe und jeder Seitenwechsel zählt weiter. src/fragen/verzeichnis.js reicht nur durch | `test/test-antragsfragen.js` (Vorgang gewechselt, Seite verlassen, Blatt geschlossen, Wechsel zwischen zwei Formularen, Gegenprobe) |
| Antragsweg: „Vom Papier übernehmen“ (Foto oder Datei lesen) | Laufzähler `nr` in src/belege-seite.js (`abbrechen()` bei Zurück, Schließen, Vorgangswechsel), dazu Öffnung und Vorgang in `beleg()` (`meins()`), src/antragsweg-app.js; `merk.aktuell` hält das Lesen weiterer PDF-Seiten an | [beleg-app] (Vorgang gewechselt, Zurück), `test/test-antragsweg.js` |
| Antragsweg: leere Vordrucke beim Amt holen (nur App) | `lauf`, `holSeite`, Nummer der Öffnung und Vorgang in `abrufSeite()` (`ok()`), src/antragsweg-app.js | [vordruck-abruf] |
| Antragsweg: Rückrufe eines Blatts (Speichern, Vordruck lesen und prüfen, fertige Datei ausgeben, Konto-Seite) nach Schließen oder Vorgangswechsel | Nummer der Öffnung und Vorgang in `starten()` (`meins()`), src/antragsweg-app.js | [antraege-einbau] (Wechsel während des Füllens, alter Knopf, alter Rückruf) |
| Amtliches PDF ausfüllen: Datei lesen, Fassung erkennen, neue Datei erzeugen (Kontrollansicht `karte()`: in keinem Paket eingebunden; `lesen`/`fuellen` nutzt der Antragsweg mit eigenem Schutz) | `marke()` in src/pdf-ausfuellen.js (Lauf und Vorgang) | `test/test-pdf-ausfuellen.js` (Fall gewechselt beim Lesen und beim Füllen, Gegenprobe) |
| Antragsweg: mehrere Formulare nacheinander füllen | Laufzähler und Vorgang in `fuellenAlle()`, src/antragsweg.js | `test/test-antragsweg.js` (Fall gewechselt) |
| Antragsweg: Meldung „Alles ist gespeichert“ nach dem Schreiben | `standNr` und Vorgang in `stand()`, src/antragsweg-app.js | [antragsweg-app] |
| „Auch für den Check nutzen?“: Meldung an den Arbeitsplatz kurz nach jeder Antwort; Karte über dem Ergebnis, sobald Vorgang und Modul bereit sind | Vorgang beim Start gemerkt und vor dem Melden bzw. Zeichnen verglichen, src/akte-check-app.js `nachAntwort()` und src/antragsweg-lader.js `karte()`; jeder Knopf prüft den Vorgang noch einmal | `test/test-akte-check-app.js` (Vorgang gewechselt) |
| Hinweis „Das hat sich geändert“: Übersetzung nachladen und anzeigen | `inSprache()` in src/aenderung-app.js: Sprache beim Start gemerkt und vor dem Anzeigen verglichen; übersetzt nur den eigenen, schon gezeichneten Kasten (nach einem Wechsel ist er nicht mehr auf der Seite), speichert nichts | [aend-sprache] (Vorgangswechsel, während die Datei lädt) |
| Antragsmappe: Übersetzung der Ausfüllhilfe nachladen und anzeigen | `mappeSprache()` in src/app.js: Sprache beim Start gemerkt und vor dem Anzeigen verglichen; übersetzt nur schon gezeichnete Sätze (`.mappe-spr`), speichert nichts | [mappe-sprache] |
| Antrag ohne amtliches Formular: PDF schreiben und ausgeben | src/antrag-fertig.js (`pdf`) speichert und zeigt nichts, es gibt nur die neue Datei zurück. Der Aufrufer `antragSpeichern()` in src/antragsfragen.js prüft vor jeder Datei Lauf, ctx, Seite und Vorgang (`gilt()`) | `test/test-antrag-fertig.js` (Vorgang gewechselt, Seite verlassen, Gegenprobe) |
| „Formulare jetzt ansehen“: Stand je Antrag nacheinander rechnen, leere Vordrucke holen, alle Formulare füllen, eine Datei schreiben | src/formulare-seite.js: Laufzähler `lauf` und `h.gilt()` (Vorgang, Öffnung) vor jedem Stück, jedem Formular und vor dem Speichern; `paketHolen()` in src/antragsweg-app.js prüft `ok()` vor jeder Datei. Das Rechnen selbst (src/formulare-paket.js) arbeitet nur auf Kopien, `langsam()` verwirft mit `gilt()` | `test/test-formulare-sofort-browser.js` (Vorgang gewechselt beim Füllen), `test/test-formulare-paket.js` (Haushalt bleibt unverändert) |
| „Formular ansehen“: Vordruck holen, füllen, als Bild zeichnen, offene Stellen suchen | src/formulare-seite.js `bild()`: `gilt()` (Laufzähler und Vorgang) nach jedem Schritt; src/formular-ansicht.js zeichnet nur, solange die Ansicht offen ist (`offen`), `schliessen()` bricht ab; `FormularStellen.langsam()` (src/formular-stellen.js) arbeitet auf Kopien und verwirft mit `gilt()`. Gespeichert wird nichts | `test/test-formulare-sofort-browser.js` (Ansehen), `test/test-formular-ansicht.js` |
| Einzelner Antrag mit Lücken: vor dem Füllen, vor dem Blatt und vor dem Antrag ohne Formular rechnen, was feststeht | `sicherRechnen()` und `erstRechnen()` in src/antragsfragen.js, `fuellenAlle()` in src/antragsweg.js: Lauf, ctx, Seite und Vorgang; das Ergebnis gilt nur für genau diesen Stand der Angaben (`sicherText`) | `test/test-fast-fertig.js` |
| Antragsmappe: Übersetzung der Unterlagenliste des Jobcenters nachladen | `genauLaden()` in src/app.js: Sprache beim Start gemerkt und vor dem Neuzeichnen verglichen; danach baut sich die Mappe aus den aktuellen Angaben neu, gespeichert wird nichts; nach einem Ladefehler versucht der nächste Aufbau es noch einmal, auch in derselben Sprache | [mappe-unterlagen] |
| Antragsweg: Modul laden (App: Datei im Paket) | `nr` und Vorgang in src/antragsweg-lader.js | [blaetter-vorgang] |
| Vordrucke mit pdf.js füllen: src/wohngeld-antrag.js (`lesen`, `fuellen`) und die Anträge, die darüber laufen: src/wbs-antrag.js, src/antrag-bogen.js, src/sozialhilfe-antrag.js, src/ausweis-antrag.js, src/bafoeg-antrag.js, src/elterngeld-antrag.js, src/uvg-antrag.js, src/but-antrag.js; ebenso src/akte-anlagen.js über src/pdf-ausfuellen.js; die Hilfen dafür in src/frage-bau.js (`richten`, `fuellen`) | Die Funktionen speichern und zeigen nichts, sie geben nur die neue Datei zurück. **Wer sie aufruft, muss Lauf und Vorgang prüfen** (wie `speichern()` in src/antragsweg.js), bevor er die Datei zeigt oder teilt | [antraege-einbau], `test/test-antragsfragen.js` |
| Kontoauszug: Kamera der App (`ctx.foto`) | `laufNr` in src/kontoauszug.js (gleicher Weg wie Bild/PDF) | – |

## Wege ohne Ergebnis in einem anderen Vorgang (geprüft 15.12.2026)

| Weg | Datei | Warum kein spätes Ergebnis im neuen Vorgang |
|---|---|---|
| Von der Beratung bekommen: Datei/QR entschlüsseln | src/weitergabe.js | `Weitergabe.importLeeren` beim Wechsel verwirft ein laufendes Entschlüsseln ([kette-weitergabe-empfang]) |
| Für die ratsuchende Person zusammenstellen (Beratung): QR-Code, SoLo-Datei, HTML-Blatt | src/klient.js | Laufzähler `kwGen` (zählt bei Wechsel, geänderter Auswahl, „Anderer Code“): ein QR-Code oder eine Datei aus einem älteren Stand wird verworfen ([wg-code-neu]) |
| Prüfung „passt in einen QR-Code“ (Beratung und Ratsuchende) | src/klient.js | Laufzähler `qrLauf` / `rs.lauf`, nur Knopfdarstellung |
| PDF und Teilen: Antragsmappe, Schreiben, Ergebnisblatt | src/app.js | nur Meldung „gespeichert“/Fehler; Inhalt ist der beim Tippen gewählte |
| Kopieren in die Zwischenablage | src/app.js, erweiterungen/vorschau.js, erweiterungen/kostensenkung.js | nur Meldung „kopiert“ |
| Frist aus einer Kostensenkungsaufforderung merken | erweiterungen/kostensenkung.js | `FristenOrdner.hinzu` arbeitet sofort im geöffneten Vorgang; danach nur die Meldung |
| Erinnerungen (Benachrichtigungen) planen | src/fristen.js | gerätweit für alle Vorgänge, kein Inhalt im Vorgang |
| PIN-Sperre, gesperrte Vorgänge öffnen/sperren/aufheben | src/vorgaenge.js, src/app.js | der Vorgang, dessen PIN eingegeben wurde, wird als Ganzes geöffnet (vgNeuLaden); kein Teilergebnis in einem anderen Vorgang |
| Verschlüsselter Speicher der App | src/geraet.js | Schreibkette je Schlüssel, geschrieben wird der Stand zum Zeitpunkt des Speicherns |
| Speichern nach Eingabe (300 ms) | src/app.js `save`/`flush` | `flush` vor jedem Wechsel |
| Schreiben für die Weitergabe merken (300 ms) | src/app.js `schreibenMerken` | liest die Felder beim Auslösen; der Wechsel leert sie vorher (PruefpaketLeeren) |
| Schrittweise Fragen: nach Antwort weiter (kurze Pause) | src/schritte.js | nur Weiterblättern; die Antwort ist vorher gespeichert; `Schritte.laden` beim Wechsel |
| Lizenz einlesen, Sprachpakete, Statistik, Design, Navigation | erweiterungen/lizenz.js, erweiterungen/profi.js, src/sprachladen.js, src/statistik.js, src/stat-beratung.js (Themenliste einlesen), src/design.js, src/navigation.js, src/menue.js (Sprache im Menü: wartet auf die Einstellungen) | gerätweit, kein Vorgangsinhalt |
| „Später weitermachen“: Meldung „Gespeichert.“ nach gelungenem Speichern, Brief-Prüfung nach dem Wechsel der Ansicht öffnen | src/spaeter.js | trägt keine Angaben; Meldung nur, solange die Startseite offen ist, der Ort wird beim Tippen aus dem geöffneten Vorgang gelesen |
| Haushaltsbuch: Kassenzettel-Scan | src/haushalt.js | nicht in SoLo Start; gleiche Fehlerart offen für die Vollversion |
| Web-App-Update (neue Fassung) | src/pwa/registrierung.js, src/pwa/sw.js | sofort neu laden nur beim Start, solange nichts eingegeben ist; sonst nur ein Hinweis (Neuladen auf Knopfdruck); Zwischenspeicher der Dateien, kein Vorgangsinhalt |
| Deutsche Fachwörter auszeichnen (Zeitgeber 30 ms nach Änderungen der Seite) | src/denetz.js | setzt nur Sprach-Attribute an der gerade sichtbaren Seite, kein Inhalt |
| „Rückgängig“-Knopf nach dem Löschen einer Frist (verschwindet nach 10 s) | src/fristen.js | Rückgängig nur bei gleichem Ladestand (`nr === ladeNr`, zählt beim Vorgangswechsel) |
| PC-Ansicht neu zeichnen, offene Fragen angefangener Anträge zählen | src/pc-ansicht.js | zeichnet immer aus dem dann geöffneten Vorgang; gezählt wird nur gelesen, und die Zahl gilt nur für denselben Vorgang und denselben Stand der Angaben (`zahlen.stand`) |
| Arbeitsplatz am PC neu zeichnen, Rechenweg nachladen | src/arbeitsplatz.js, src/rechenweg-lader.js | zeichnet immer aus dem dann geöffneten Vorgang; Vorgangswechsel leert den Bereich sofort (`neu()`); Rechenweg nur, wenn der Aufklapper noch im Dokument steht und die Beratung noch aktiv ist |
| Antragsweg in der App-Sprache: Sprachdatei nachladen | src/antrag-sprache.js | die Datei enthält keine Angaben; nach dem Laden wird nur der gerade offene Kasten übersetzt, nach einem Wechsel ist er geleert |
| Lese-Blatt: Sprache wählen, drucken oder als PDF | src/antrag-leseblatt.js | Laden: nur die neueste Wahl zählt (`nr`), und nur, wenn das Blatt noch im Dokument steht (der Wechsel entfernt es); PDF: vor der Ausgabe prüft src/antragsweg-app.js `oeffnung` und `gilt()`, sonst wird es verworfen |
| Ausfüllhilfe und Kontoauszug nachladen (Programmteil beim ersten Öffnen) | src/ausfuellhilfe-lader.js, src/kontoauszug-lader.js | lädt nur Code; der Inhalt entsteht beim Öffnen aus dem dann geöffneten Vorgang |
| Schlüssel aus der PIN ableiten | src/krypto.js | Teil der PIN-Sperre (siehe oben) |
| Ältere Browser: Ergänzungen (Promise, FileReader, Zeitgeber) | src/ergaenzung-alt.js | nur Ersatz fehlender Browser-Funktionen |
| Ich ziehe aus (Notizen speichern), Schuldenliste (Datei teilen) | src/ausziehen.js, src/schulden.js | nicht in SoLo Start (Umfang „start“ ohne „Geld und Schulden“ und „Ich ziehe aus“) |

Der Test `[kette-async-wechsel]` prüft zusätzlich: Jede Quelldatei (src/, src/pwa/, erweiterungen/) mit asynchronem Code (`.then(`, `await`,
`setTimeout(`, `onload =`, `FileReader`) ist in dieser Liste genannt. Neue Datei mit solchem Code → hier eintragen.
