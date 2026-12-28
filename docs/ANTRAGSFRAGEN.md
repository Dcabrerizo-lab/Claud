# Fragen-Bildschirm für alle Anträge (Stand 25.12.2026, eingebaut in SoLo Start über src/antragsweg-app.js)

| Datei | Aufgabe |
|---|---|
| `src/antragsfragen.js` | Bildschirm: Haushalt → offene Fragen → „Stimmt alles?“ → Schluss-Seite, Füllen, Blatt zum Abschreiben, Brief |
| `src/fragen/gemeinsam.js` | Fragen, die mehrere Anträge gleich stellen (Person, Anschrift, Familie, Wohnung, Krankenkasse, Einkommen) |
| `src/fragen/<antrag>.js` | Texte und Speicherorte je Antrag; ihre Frage geht der gemeinsamen vor |
| `src/fragen-bekannt.js` | „Schon angegeben“: welche Frage anderswo schon beantwortet ist; Vorschlag an der Frage, gilt erst nach der Bestätigung |
| `src/fragen/verzeichnis.js` | gleicht die verschiedenen Aufrufe der Rechenteile an |
| `src/frage-bau.js` | Baukasten für Tabellen, deren Rechenteil eine Liste `FRAGEN` hat (Landespflegegeld, Beratungs- und Prozesskostenhilfe, Änderung beim Jobcenter); `FrageBau.fuellen` behebt falsche Umlaute (`kodierung: true`) und zu große feste Schrift (`kleiner`) in amtlichen Dateien `FrageBau.bindung`: Jeder dieser Rechenteile sagt in `BINDUNG` je Frage, woran die Antwort hängt (Person, Rolle, Haushalt, Familienstand, Anschrift, Monat, Rechtssache); ändert es sich, wird neu gefragt. Neue Frage ohne Eintrag: `test/test-antwort-bezug.js` wird rot (`--tabelle` zeigt die Übersicht) |
| `src/antragsfragen.css` | zusätzliche Stile, `scripts/build.js` setzt sie an der Marke `AFSTIL` in `src/template.html` ein |
| `src/antrag-konto.js` | Seite „Konto und Nummern“ (IBAN, Steuer-ID, Geschlecht), gespeichert nur in `lotse.akte-privat` |
| `src/antragsweg-app.js` | Einbau: ein Eintrag je Leistung (`mitFragen`), amtliche Dateien je Wohnort (`DATEIEN`), Vordrucke wählen und prüfen, Speicher je Vorgang |
| `src/akte-check.js` | Haushaltsakte → Check: Unterschiede finden, Leeres füllen, bei Widerspruch fragen; Schnittstelle im Kopf der Datei, Anzeige im Arbeitsplatz am PC |
| `src/vendor/pdfjs/` | repariertes pdf.js für den Browser, erzeugt mit `node tools/pdfjs-web.js`; in der App liegt dieselbe Fassung im Paket |
| `src/kiz-weitere.js`, `src/kiz-weitere-fragen.js` | Anlagen KiZ 5c (Unterhalt) und KiZ 6 (Vermögen), Teil des Kinderzuschlags; Antworten gelten im laufenden Monat (`setz`, `block`) |
| `src/kindergeld-weitere.js`, `src/kindergeld-weitere-fragen.js` | Pflegekind (KG 12a) und Anlage EU (KG 1-AnEU), Teil des Kindergelds |
| `src/kizkurz-antrag.js`, `src/fragen/kiz-kurz.js` | Kurzantrag KiZ 1-K: eigener Eintrag `kizkurz` (`ZUSATZ`), nur bei laufendem Kinderzuschlag sichtbar |

**Woran hängt die Antwort?** Jede neue Frage dieser Vordrucke, der Jobcenter-Anlagen, der Weiterbewilligung und der Anträge Unterhaltsvorschuss, Elterngeld, Bildung und Teilhabe, BAföG und BAB, Sozialhilfe, Schwerbehindertenausweis, Pflegegrad, Arbeitslosengeld, Asylbewerberleistungen, Wohngeld, Wohnberechtigungsschein, Rundfunkbeitrag, Kindergeld, Kinderzuschlag und Hauptantrag beim Jobcenter braucht einen Eintrag in `ANTRAEGE` (`test/test-antwort-bindung.js`, Anleitung für weitere Anträge steht oben in der Datei): Person, Partner, Kind, Haushalt, Anschrift, Staatsangehörigkeit, Monat. Ändert sich das, gilt die Antwort nicht mehr und wird neu gefragt.

**Wer steht auf der Karte?** Das merkt sich die Karte, nicht der Antrag: ein Merker für alle (`a.personenStand.karte`, `PersonenStand.unklar(a)`). Steht ein anderer Vorname da, fragt jeder Antrag zuerst (`personGewechselt`), der Bildschirm zeigt nichts anderes und `FragenVerzeichnis.fuer(T)` füllt nichts; eine Antwort gilt überall. Ein neuer Rechenteil braucht dafür nur `PersonenStand.offene/passend/aufraeumen` und die Frage `personGewechselt` in der Tabelle; `test/test-personenfrage-paare.js` nimmt ihn von selbst auf. Ohne Wechsel darf eine Bindung keine Frage auslösen (`test/test-fragen-ohne-wechsel.js`).

**Fehltipp „andere Person“:** Der Stand vor dem Wechsel liegt als Text in `a.vorWechsel` (Nummern: `vorWechsel` in `lotse.akte-privat`), bis für die neue Person etwas eingetragen ist. Nichts darf ihn lesen außer `src/personen-stand.js`; er geht nie in die Weitergabe. `T.lauf` nur über `FragenVerzeichnis.lauf` aufrufen, eigenes Aufräumen in `PersonenStand.mitStand` einpacken, sonst gilt es als Eintrag des Nutzers. Jede Stelle, die `lotse.akte` liest oder schreibt, ruft vorher `PersonenStand.zumSpeichern(a)`: Es stellt den alten Stand her oder löscht ihn (weitergemacht, über 30 Tage). Tests: `test/test-fehltipp.js`, `test/test-fehltipp-speicher.js` (sieht den Speicher an).

Ladereihenfolge (Liste `ANTRAGSWEG` in `scripts/build.js`, geprüft von `test/test-antraege-einbau.js`): `gleich.js`, `gehoert.js`, `personen-stand.js`, Akte und Rechenteile, dann `gemeinsam.js`, `verzeichnis.js`, die Tabellen (`unterhaltsvorschuss.js` vor `bildung.js`), zuletzt `antragsfragen.js`.

## Regeln, die leicht übersehen werden
- **Nichts doppelt fragen (David 27.12.2026):** Fragt eine neue Frage eine Tatsache, die es schon gibt, bekommt sie einen Ort in `FAKTEN` oder `RECHNEN` (`src/fragen-bekannt.js`). `test/test-keine-doppelfrage.js` vergleicht jede Frage mit jeder; Ausnahmen mit Grund in `test/daten/doppelfragen-ausnahmen.json`. Ein Wert zum Schreiben steht im Feld und gilt mit „Weiter“; Auswahl, Listen und mehrere Möglichkeiten übernimmt nur der Knopf „Übernehmen“. Ausgerechnetes heißt „ausgerechnet“ und geht nur über den Knopf; Geleertes merkt sich `a.vorschlagWeg` (nie den Wert). Kein Vorschlag nach einem Umzug, bei einer vielleicht anderen Person, bei einer Summe mit unbekanntem Teil. Beträge von Einnahmen nie: Sie meinen je Vordruck brutto, netto oder Zahlbetrag.
- **Umzug:** `umgezogen` (Wohngeld, Wohnberechtigungsschein, Kinderzuschlag) und `gleich:wohnung` (Sozialhilfe) sind dieselbe Frage. Eine Antwort gilt für alle Anträge mit derselben alten Anschrift, auch für nicht geöffnete (`umzug()` in `verzeichnis.js`). Die Miete der Akte bleibt sichtbar, der Stand der Sozialhilfe fällt weg: erst bestätigen, dann eintragen.
- **Kind lebt nicht hier:** Der Rechenteil und jede Funktion der Tabelle sehen die Akte gleich (`tabelle()` in `verzeichnis.js`), außer bei `kinderAussen`. Sonst fragt „Stimmt das noch?“ endlos.
- **Partnerin oder Partner dazu oder weg:** Der Familienstand wird bestätigt (`familienstandPruefen`).
- **Entwurf:** Personen stehen darin mit ihrer Kennung (`@p3`), nie mit ihrer Nummer.
- **Schluss, Blatt, Füllen:** erst, wenn alle Angaben in „Stimmt alles?“ gezeigt wurden. Dort steht alles, was in den Antrag kommt, auch aus anderen Anträgen.
- **Einnahmen (`brutto`):** Wohngeld und Wohnberechtigungsschein haben eigene Fassungen, weil Vordrucke den Betrag vor oder nach Abzug der Kosten meinen.

- **Lange Listen (mehr als 7 Möglichkeiten):** `oft: [Werte]` an der Frage nennt die 5–6 häufigsten (ohne `oft`: die ersten fünf), der Rest steht hinter „Weitere anzeigen“. Nach der Wahl bleibt die Antwort mit „Ändern“; in einer Zeile erscheinen die übrigen Felder erst dann. Ankreuzlisten: Vor „Weiter“ werden immer erst alle Punkte gezeigt. Antworten wie „nein“ bei einer Auswahl gehören in `oft`.
- **PC ab 900 px:** Antworten und kurze Felder zweispaltig, links „Noch offen“ und zugeklappt „Fertig“ (nur, was auf diesem Bildschirm beantwortet wurde).

## Arbeitsplatz am PC (`src/arbeitsplatz.js`, `src/pc.css`)
Nur mit gültiger Profi-Lizenz im Beratungsmodus ab 1024 px. Hülle um Vorhandenes: Reiter öffnen die bestehenden Seiten. „Angaben“ und „Anträge“ stehen anstelle von „Mein Ordner“ (`#apFlaeche`). Dieselbe Akte und dieselbe Fragen-Seite, eingebettet über `ctx.eingebettet` (`AntragswegApp.platz()`): Nach „Weiter“ oder „Später“ übernimmt der Arbeitsplatz. `Antragsfragen.zeilen()` liefert alle Angaben und offenen Fragen, `bearbeiten(key)` öffnet die passende Seite. Gewählte Anträge: `akte.fallAntraege` und „Meine Anträge“. Notiz: `lotse.fallnotiz` (nie in der Weitergabe). `#apRechenweg` ist der Platz für Rechenweg und „Was wäre, wenn“.
Die Stile `.pc-…` sind allgemein gehalten und auch für die PC-Ansicht ohne Lizenz gedacht.

## PC-Ansicht für Ratsuchende (`src/pc-ansicht.js`, `src/pc.css`, Texte `src/lang/pc/`)
Ohne Beratungsmodus ab 1024 px (`html.pc-rs`); darunter und am Handy unverändert. Nur Aufbau, keine zweite Logik: Knöpfe lösen die vorhandenen Knöpfe aus.
- Start: Check groß, drei Wege, rechts „Hier geht es weiter“ (Frist, angefangener Antrag, Check) oder „So funktioniert SoLo“.
- Check: Abschnitte aus `Schritte.bereiche()` mit „ändern“. Ergebnis: Liste links, rechts die gewählte Karte; im Druck stehen wie bisher alle Karten.
- Nie dabei: Rechenweg, „Was wäre, wenn“, Fallliste, Zeit, Statistik, zweisprachige Ansicht. Tests `[pc-rs]` und `[ansicht-rs]`.

## Schnittstelle
`oeffnen(kasten, ctx, seite?)`, `zurueck()` (false auf der ersten Seite), `zuruecksetzen()`, `seite()`, `gehe(seite)` wie `src/antragsweg.js`. `ctx` steht im Kopf von `src/antragsfragen.js`.
In der Akte zusätzlich: `gefragt` (welche Fragen beantwortet sind, ohne Antwort) und `fragenEntwurf` (noch nicht mit „Weiter“ übernommen).

## Form einer Frage (Zusätze zur Bauvorschrift)
| Feld | Bedeutung |
|---|---|
| `weiss: true` | Knopf „Weiß ich nicht“, `setz(k, 'weiss')` |
| `keine: { text, ist, setz }`, `keine`/`leer`: Text | Liste ausdrücklich leer; nur Text → `setz(k, [])` |
| `spaet: true` | steht nie auf einer Seite vor ihrem Platz: Der Bildschirm legt sie nicht mit früheren kurzen Seiten zusammen (zum Beispiel „Ändern sich deine Kosten?“ erst nach den Kosten) |
| `buendel: 'haushalt'` oder `'person'` | dasselbe Frage-Objekt steht bei mehreren Kürzeln, wird einmal gezeichnet |
| `verdeckt(k)` | Kürzel derselben Person, die erst danach gefragt werden |
| `aendern` (auch Funktion) | bei „Stimmt das noch?“ und bei einem Widerspruch: Kürzel oder `{ id, seite, person }`, `'haushalt'` = Knopf zur Haushaltsseite |
| `ersteMalStill` (auch Funktion) | still bestätigen, nur wenn `zeigt(k)` leer ist |
| `wenn(k)`, Unterfrage `frei: true` | nur dann anbieten; darf leer bleiben |
| vierter Wert in `wahl` | Zwischenüberschrift |
| `max: 1` | zusammengehörige Felder statt Liste |
| Tabelle: `buendeln(liste, a)`, `freiwillig`, `frei(land)` | Sammelfragen; freiwillige Fragen unter „Mehr angeben (freiwillig)“ |

| Tabelle: `ende: { Kürzel: Satz }`, `stelle` | Mit dieser Antwort passt der Antrag nicht (nur mit `grund`) → ruhige Seite „Dieser Antrag passt im Moment nicht“; „Frag … nach“ (Vorgaben in `verzeichnis.js`) |
| Tabelle: `kinderAussen: true`, eigene Frage `kind` | Antrag betrifft auch Kinder, die nicht hier leben (`p.lebtWoanders` oder Kindergeld-Antwort „wohnt nicht bei dir“). In allen anderen Anträgen zählen sie nicht mit |
| `weiss` als Text | eigener Wortlaut, zum Beispiel „Gibt es nicht“ |

**Folgefragen** (Betrag, seit wann) stehen direkt unter dem Angetippten, auch wenn ihre `seite` eine andere ist: Der Bildschirm vergleicht, was vor und nach der Antwort offen ist. Mehr als vier auf einmal oder zehn auf der Seite kommen auf eigene Seiten. Darum muss jede Frage für sich stehen („Wie viel Altersrente im Monat?“); `textfunde` in `test/fragen-lauf.js` prüft das und das Wort „Akte“.
**Kurze Themen** derselben Person kommen zusammen auf einen Bildschirm, höchstens fünf Fragen und etwa eine Handylänge.
**Vorschläge** (`lies` gibt etwas, das noch nicht gespeichert ist): Geschriebenes übernimmt „Weiter“, Ja/Nein und Auswahl nie.
**PC** ab 1000 px: links die offenen Themen, rechts die Seite.

`ctx.andererAntrag()` (freiwillig): Knopf „Anderen Antrag wählen“, sonst `ctx.schliessen()`.

Einträge mit `weiter: true` sind Hinweise. `grund` „sperre“ und „pruefen“ halten die Seite nicht auf. Solange „widerspruch“, „veraltet“ oder „sperre“ offen ist, füllt SoLo nichts. `keinKind` beendet die Fragen dieses Antrags.

## Tests im Browser
`node test/test-antraege-einbau-browser.js` spielt jeden Antrag vom Check bis zum Ende durch. `AMT_PDF=<Ordner mit KG1.pdf, WG-BY.pdf …>` füllt echte Vordrucke (nicht im Repo), `START=<Zahl>` andere Zufallsantworten, `ZUFALL=1` auch widersprüchliche, `NUR=kindergeld,ketten` nur Teile.

## Antrag ohne amtliches Formular

Füllt SoLo kein Formular aus (kein Vordruck des Landes, unbekannte Fassung, Name passt nicht), macht `src/antrag-fertig.js` aus denselben Angaben einen Antrag zum Abgeben: Brief, „Angaben zum Antrag“, Unterlagenliste, eine PDF. Welche Leistung, welcher Satz, welche Belege: `docs/ANTRAGSFORM.md`. Seite `antrag:<Tabelle>` in `src/antragsfragen.js`. Neue Leistung: Eintrag in `LEISTUNG`, neue Nachweis-Kürzel in `PAPIER`. Test `test/test-antrag-fertig.js`.

## Sprachen (src/antrag-sprache.js, seit 25.12.2026)
Bildschirme und Tabellen bleiben deutsch. Gezeichnet wird deutsch, danach ersetzt `AntragSprache.anzeigen` die sichtbaren Texte in der App-Sprache. Gespeichert und ins Formular geschrieben wird immer der deutsche Wert. Schlüssel = deutscher Text in `src/lang/antragsweg/<Sprache>.json`; zusammengesetzte Texte sind Muster mit `{1}`, `{2}`. Fehlt eine Übersetzung, steht Deutsch da.

| Aufgabe | Befehl |
|---|---|
| Lücken je Sprache zeigen | `node tools/antrag-texte.js` |
| Fehlende Texte einer Sprache ausgeben (Nummer, Text) | `node tools/antrag-texte.js --offen tr 300` |
| Übersetzung einlesen und prüfen | `node tools/antrag-texte.js --einlesen tr <Datei>` |
| Übersetzungen ohne deutschen Text entfernen | `node tools/antrag-texte.js --aufraeumen` |
| Risikosätze zählen (Fristen, muss/kann, möglich, Verneinung, Rechtsfolge, Betrag, Unterschrift, Aufenthalt, geheimer Ort) | `node tools/antrag-risiko.js` |
| Vier-Augen-Prüfung 1: nur Übersetzung zeigen, zurückübersetzen | `node tools/antrag-risiko.js --blind tr --teil 1/6` |
| Vier-Augen-Prüfung 2: danach mit Deutsch vergleichen | `node tools/antrag-risiko.js --vergleich tr --teil 1/6` (auch `--art frist,verneinung`) |

Datei zum Einlesen: eine Zeile je Text in derselben Reihenfolge, mindestens jede zehnte Zeile beginnt mit `@Nummer ` (Nummer aus `--offen`). Stimmt die Zeilenzahl eines Blocks nicht, wird nur dieser Block verworfen. `-` = bleibt deutsch.
Nach einer Änderung eines deutschen Textes erscheint dieser Satz auf Deutsch, bis er neu übersetzt ist; nichts geht kaputt. Sätze aus Rechenteilen stehen in `tools/antrag-texte-zusatz.json`, Bruchstücke und Ortsnamen in `tools/antrag-texte-ohne.json`.
Regeln: seriöses Du, in fa, fa-AF und ps die höfliche Form; amtliche Begriffe mit deutschem Wort in Klammern; „möglicherweise“ nie als sicher übersetzen; „bitte auf Deutsch“ steht bei Freitext automatisch.
**Lese-Blatt** (`src/antrag-leseblatt.js`): Knopf auf dem Schluss-Bildschirm, zweisprachig, nur zum Lesen; ohne IBAN, Steuer-ID und Rentennummer.
