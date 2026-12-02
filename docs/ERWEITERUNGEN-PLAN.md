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
| 7 | Übersetzungen der Erweiterungen | später |
| 8 | Dokumentscanner, Mitteilungen, Kauf in der App (braucht App-Einbau, erst nach Freigabe) | später |

## Übernächstes Update

- **Installierbare Web-App (PWA) für Windows, Linux, Mac und Tablets** (vorgemerkt, Entscheidung David 02.12.2026; nichts gebaut): Manifest + Service Worker für die Browser-Fassung auf GitHub Pages, offline, automatische Updates. Zielgruppe vor allem Beratungsstellen am PC (zusammen mit der Profi-Lizenz). Optional danach Eintrag im Microsoft Store (PWA). Keine eigene Desktop-App.
