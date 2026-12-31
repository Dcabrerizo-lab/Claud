# Seiten-Aufbau: alle Seiten nach derselben Logik

Vorgabe David, 25.12.2026. Gilt für jede Seite von SoLo, neue und alte. Der Test `test/test-seiten-aufbau.js` meldet Abweichungen.

## Regeln

| Nr. | Regel | Heißt konkret |
|---|---|---|
| 1 | Handy: eine Sache pro Seite | Ein Hauptknopf. „Weiter“ unten links zuerst, „Zurück“ oben links |
| 2 | PC ab 1024 px: links Liste oder Schritte, rechts eine Sache | Mit Lizenz im Fall dazu die Reiter |
| 2a | Überall dieselbe Kopfzeile (David 26.12.2026) | Oben links „☰ Menü“, daneben das Logo (führt zu Start). Handy und PC gleich, auch über Anträgen. Im Menü oben die Bereiche, dazu „Alle Fristen“ (David 28.12.2026: eigene Fristen, in der Beratung die Fälle mit Frist; in der Ansicht für Ratsuchende nur der gezeigte Fall; „Zurück“ führt an die vorige Stelle), unten Sprache, Hilfe, Einstellungen (`src/menue.js`). Keine Leiste unten, keine einzelnen Knöpfe oben rechts |
| 3 | Nur fragen, was fehlt | Bekanntes zeigen und änderbar machen, nie neu abfragen |
| 4 | Der nächste Schritt steht oben | Fristen zuerst |
| 5 | Details zum Aufklappen | Erst das, was jetzt zählt |
| 6 | Gleiche Wörter | siehe unten |
| 7 | Weißer Hintergrund, gleicher linker Rand | Farben, Abstände und Schriftgrößen nur aus den Variablen der App |
| 8 | Beraterteile nur mit Lizenz | Sonst stehen sie nicht einmal im DOM (`[ansicht-rs]`) |
| 10 | Immer aufhören können (David 27.12.2026) | Oben rechts gegenüber „← Zurück“ steht auf jeder Seite mit Fragen klein „Später weitermachen“, nie als eigene Leiste unten. Weitermachen führt an dieselbe Stelle (`src/spaeter.js`, neue Fragenseite dort in `ORT` eintragen). Test `[spaeter]` |
| 9 | Kein Rücksprung zur Startseite | „Zurück“ führt eine Ebene hoch, nie weiter |
| 11 | Nicht zu viel auf einmal (David 27.12.2026) | Obergrenzen je Seitenart, siehe unten. Test `[dichte]` in `test/test-seiten-aufbau.js` |

**Obergrenzen (gemessen wird nur, was man sieht, ohne Zugeklapptes):**

| Seitenart | Wörter | Bildschirme am Handy (390 × 800) |
|---|---|---|
| Seite | 110 | 1,6 |
| Frage (Check, Antrag) | 120 | 2,2 |
| Liste (Antragsmappe, Meine Anträge, Fälle) | 150 | 2,3 |

- Höchstens ein Hauptknopf je Seite.
- Übersetzungen dürfen länger sein: Russisch 35 %, Arabisch 25 %. Beide werden am Handy mitgemessen, sie stehen für die übrigen Sprachen.
- Zu lang? Zuerst Doppeltes streichen, dann Erklärungen zuklappen. **Nie zuklappen:** Fristen, Beträge, Warnungen, „gibt es nicht gleichzeitig“, „nicht zusammenzählen“ und dass das Amt entscheidet.
- Ausnahmen stehen mit Grund und eigener Obergrenze in `GRENZEN`. Auch sie dürfen nicht wachsen.

**Ergebnisseite (Entwurf von David gesehen 28.12.2026):** Überschrift mit Zahl → Kasten „Am meisten bringt dir“ mit dem einzigen Hauptknopf → ein Kasten mit Balken links für alle ernsten Hinweise (auch Entweder-oder) → „Wahrscheinlich (n)“ als offene Liste → „Möglich (n)“ und „Schon vorhanden (n)“ zugeklappt → „Genauer rechnen“ → Tipps → „Wahrscheinlich nicht passend“ → Drucken.
- Zeile = Name und Betrag, antippen zeigt die ganze Karte. Zuklappen und kürzen, nie weglassen (Test `[erg-inhalt]`, 13 Sprachen).
- „Möglich“ steht offen, wenn nichts wahrscheinlich ist. Nennt der Kopf eine mögliche Hilfe (Knopf, Überschrift, ernster Hinweis, Entweder-oder), steht nur deren Zeile offen unter „Möglich (n)“, der Rest bleibt zugeklappt unter „Weitere Hilfen (n)“.
- Ein Vorbehalt („Einkommen eher zu niedrig“) steht schon in der zugeklappten Zeile. Fehlt der Unterhalt, steht das auch klein im Kasten oben.
- „Am meisten bringt dir“ entfällt, wenn irgendwo auf der Seite ein höherer Betrag steht.
- Kann eine offene Frage die Einstufung ändern, steht der Satz mit „Genauer rechnen“ auch oben (Test `[genau-oben]`).
- Zurück aus Antrag oder Erklärung: dieselbe Zeile, dieselbe Stelle (Test `[erg-rueckweg]`). Am PC steht die Liste links, rechts die gewählte Hilfe.

**„Zurück“ im Leistungs-Check (28.12.2026, Test `[zurueck-verlauf]`):** ein einziger Stapel der besuchten Seiten (`spur` in `src/schritte.js`), „Zurück“ nimmt immer die oberste weg. Knopf und Browser-Zurück tun dasselbe.

| Man ist auf … | „Zurück“ führt … |
|---|---|
| einer Frage, nacheinander beantwortet (auch nachgeholt) | zur Frage, von der man kam |
| dem Ergebnis | zur Übersicht „Deine Angaben“ |
| der Übersicht | zur letzten Frage der Reihenfolge, von dort Frage für Frage bis zur ersten |
| einer Frage, mit „ändern“ aus der Übersicht geöffnet | genau einmal zur Übersicht, an dieselbe Zeile |
| einem Abschnitt aus der Seitenliste (PC) | zur Seite, von der man kam |
| einer Frage über „Jetzt angeben“ oder „Genauer rechnen“ | zum Ergebnis |
| der ersten Frage | kein Zurück-Knopf; hinaus auf dem Weg, auf dem man hereinkam |
| einer Frage nach dem Neuladen | zur Frage davor in der festen Reihenfolge |
| einem Abschnitt, geöffnet während „Jetzt angeben“ | zur Frage; „Weiter“ führt danach wieder zum Ergebnis |

Eine schon gezeigte Frage kommt weiter unten nicht noch einmal, weder mit „Zurück“ noch mit „Weiter“.

**Gleiche Wörter:** Weiter · Zurück · ändern · Später · Antrag ausfüllen · Mein Ordner · Fristen · Meine Anträge · wahrscheinlich / möglich.

## Bausteine

`src/seitenrahmen.js` (`Rahmen`), Stile `.rahmen…` und `.pc-…` in `src/pc.css`. Farben hell und dunkel, Arabisch und große Schrift sind schon dabei.

```js
var r = Rahmen.bauen(box, { name: 'Antrag Wohngeld' });      // { links, rechts }
Rahmen.schritte(r.links, [
  { id: 'haus',   titel: 'Haushalt', text: '1 Kind', stand: 'fertig', fn: aendern },
  { id: 'wohnen', titel: 'Wohnen', stand: 'jetzt' },
  { id: 'geld',   titel: 'Geld', stand: 'offen' }
], { h: 'Dein Antrag', jetzt: 'Du bist hier', aendern: 'ändern' });
// rechts: eine Überschrift, eine Sache
Rahmen.fuss(r.rechts, { haupt: { text: 'Weiter', fn: weiter }, neben: [{ text: 'Später', fn: spaeter }] });
```

| Klasse | Wofür |
|---|---|
| `.rahmen`, `.rahmen-links`, `.rahmen-rechts` | Zwei Spalten ab 1024 px. Am Handy und bei großer Schrift eine Spalte, die Liste steht unter dem Inhalt. Mit `nurPc: true` entfällt sie dort: nur erlaubt, wenn dieselbe Liste anders erreichbar ist |
| `.rahmen-fuss` | Knöpfe: erst der Hauptknopf, dann die anderen als Link |
| `.pc-knopf`, `.pc-haupt`, `.pc-link` | Knopf, Hauptknopf (höchstens einer je Seite), Link |
| `.pc-liste`, `.pc-tabelle`, `.pc-mehr` | Liste, Tabelle, Aufklappen |

- Texte kommen aus den Sprachdateien (13 Sprachen), nie aus dem Baustein.
- Die Seite setzt keinen eigenen Rand und keinen eigenen Hintergrund.
- Klassen nur bei echter Änderung setzen (Beobachter, sonst Endlosschleife).
- **Druck:** Listen und Schritte der PC-Ansicht stehen nicht auf dem Papier. Regeln für den PC deshalb mit `@media screen and (min-width: 1024px)`, sonst gelten sie auch für breites Papier.
- **Noch nicht übernommene Werte:** Wer dabei auf einen Menüpunkt tippt, bleibt einmal stehen und liest es; erst das zweite Tippen geht weiter.

## Neue Seite: so geht es

1. Mit `Rahmen.bauen` anfangen, eine Überschrift (`h2`), eine Sache.
2. Zurück-Knopf mit `data-nav-zurueck` oder `Navigation.kopfHtml`.
3. Seite in die Seitenkarte aufnehmen, dann `node test/test-seiten-aufbau.js`.
4. Geht es wirklich nicht anders: Ausnahme mit Grund in `test/seiten-aufbau-ausnahmen.json`.
