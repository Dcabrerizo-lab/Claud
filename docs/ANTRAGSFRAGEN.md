# Fragen-Bildschirm für alle Anträge (Stand 25.12.2026, noch nicht in die App eingebaut)

| Datei | Aufgabe |
|---|---|
| `src/antragsfragen.js` | Bildschirm: Haushalt → offene Fragen → „Stimmt alles?“ → Schluss-Seite, Füllen, Blatt zum Abschreiben, Brief |
| `src/fragen/gemeinsam.js` | Fragen, die mehrere Anträge gleich stellen (Person, Anschrift, Familie, Wohnung, Krankenkasse, Einkommen) |
| `src/fragen/<antrag>.js` | Texte und Speicherorte je Antrag; ihre Frage geht der gemeinsamen vor |
| `src/fragen/verzeichnis.js` | gleicht die verschiedenen Aufrufe der Rechenteile an |
| `src/antragsfragen.css` | zusätzliche Stile, beim Einbau nach `src/template.html` |

Ladereihenfolge: Akte und Rechenteile, dann `gemeinsam.js`, `verzeichnis.js`, die Tabellen (`unterhaltsvorschuss.js` vor `bildung.js`), zuletzt `antragsfragen.js`.

## Schnittstelle
`oeffnen(kasten, ctx, seite?)`, `zurueck()` (false auf der ersten Seite), `zuruecksetzen()`, `seite()`, `gehe(seite)` wie `src/antragsweg.js`. `ctx` steht im Kopf von `src/antragsfragen.js`.
In der Akte zusätzlich: `gefragt` (welche Fragen beantwortet sind, ohne Antwort) und `fragenEntwurf` (noch nicht mit „Weiter“ übernommen).

## Form einer Frage (Zusätze zur Bauvorschrift)
| Feld | Bedeutung |
|---|---|
| `weiss: true` | Knopf „Weiß ich nicht“, `setz(k, 'weiss')` |
| `keine: { text, ist, setz }`, `keine`/`leer`: Text | Liste ausdrücklich leer; nur Text → `setz(k, [])` |
| `buendel: 'haushalt'` oder `'person'` | dasselbe Frage-Objekt steht bei mehreren Kürzeln, wird einmal gezeichnet |
| `verdeckt(k)` | Kürzel derselben Person, die erst danach gefragt werden |
| `aendern` (auch Funktion) | bei „Stimmt das noch?“ und bei einem Widerspruch: Kürzel oder `{ id, seite, person }`, `'haushalt'` = Knopf zur Haushaltsseite |
| `ersteMalStill` (auch Funktion) | still bestätigen, nur wenn `zeigt(k)` leer ist |
| `wenn(k)`, Unterfrage `frei: true` | nur dann anbieten; darf leer bleiben |
| vierter Wert in `wahl` | Zwischenüberschrift |
| `max: 1` | zusammengehörige Felder statt Liste |
| Tabelle: `buendeln(liste, a)`, `freiwillig`, `frei(land)` | Sammelfragen; freiwillige Fragen unter „Mehr angeben (freiwillig)“ |

Einträge mit `weiter: true` sind Hinweise. `grund` „sperre“ und „pruefen“ halten die Seite nicht auf. Solange „widerspruch“, „veraltet“ oder „sperre“ offen ist, füllt SoLo nichts. `keinKind` beendet die Fragen dieses Antrags.
