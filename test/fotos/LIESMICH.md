# Testfotos fiktiver Musterbriefe (Fototest ML Kit)

- Inhalt: Handyfotos der **fiktiven** Musterbriefe M01–M15 (Jobcenter, Wohngeld, Familienkasse, Sozialamt, Mahnbescheid, Inkasso, Pflegekasse, Rente, Vermieter). Alle Namen, Stellen, Anschriften, Nummern und Bankdaten sind erfunden („Musterstadt“, „Max Beispiel“, IBAN DE00 …). Jede Seite trägt die Fußzeile „Fiktives Muster – Testdokument SoLo“.
- Aufgenommen von David am 03.12.2026 auf einer Unterlage (Stoff bzw. Holzboden). Bei der Sichtprüfung waren keine anderen Gegenstände oder persönlichen Daten im Bild.
- Bearbeitet: alle Metadaten entfernt (EXIF, GPS, Gerät, Uhrzeit, Farbprofil; Bild neu geschrieben), auf höchstens 1600 Pixel verkleinert, JPEG-Qualität 77, zusammen etwa 14 MB.
- `soll.json`: erwartete Werte je Brief (Art, Vorschlag, Datum, Frist, Felder) und je Foto Brief, Seite und Aufnahmeart (`gerade`, `schief`, `geknickt`, `schatten`, `quer`).
- Nicht übernommen: künstlich gedrehte Hilfsbilder aus der Vorarbeit (`f3r-*`, `s3r`), weil sie keine echten Aufnahmen sind.
- Verwendet von: `tools/emulator-fotos.js` (Schwere Tests, Eingabe `nur_fotos`), Auswertung mit `tools/fotos-vergleich.js`. Beschreibung: `docs/PRUEFUNGEN.md`, Abschnitt „Fototest (ML Kit)“.
