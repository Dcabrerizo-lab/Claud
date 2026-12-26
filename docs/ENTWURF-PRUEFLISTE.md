# Entwurfs-Prüfliste (fest verankert, Wunsch des Nutzers 11.12.2026)

Jeder neue Entwurf (Bildschirm, Ablauf, Funktion) und jede Oberflächen-Änderung wird **vor dem Vorlegen und vor dem Bauen** gegen diese
Blickwinkel geprüft – nicht erst beim zweiten Hinsehen. Zusätzlich prüft eine **andere Instanz** (Agent `pruefer` bzw. Opus, nicht der
Autor) den Entwurf mit derselben Liste. Teil jeder Verkaufsreife-Prüfung (Bereich „Bedienung“).

Herkunft: Bei der Beratungsansicht (11.12.2026) wurden in drei Durchgängen jeweils neue Lücken gefunden. Jede Zeile unten hätte einen
davon gleich im ersten Durchgang gezeigt.

| Nr. | Blickwinkel | Prüffrage | Beispiel-Fund |
|---|---|---|---|
| 1 | Wer hält das Gerät? | Fachkraft, Klient, Kollegin, jemand schaut mit – was sieht jeder davon? | „Klient zeigen“ ohne Sperre zurück |
| 2 | Mengen 0 – 1 – 50 | Erster Start (nichts da), genau ein Eintrag, sehr viele Einträge | leere Kästen; fehlende Suche |
| 3 | Wohin gehört das Ergebnis? | Weiß jede Aktion, zu welchem Fall/Vorgang sie gehört? | Werkzeuge ohne Fallbezug |
| 4 | Wer pflegt das? | Was muss jemand von Hand ausfüllen – tut er das im Alltag wirklich? Kann die App es vorschlagen? | leeres Feld „Nächster Schritt“ |
| 5 | Liegengelassen | Gerät offen, App im Hintergrund, Pause, Akku leer, Neustart | fehlende automatische Sperre |
| 6 | Verwechslung | gleiche Namen, ähnliche Kürzel, zwei Fristen am selben Tag | doppelte Initialen |
| 7 | Alltag statt Gesetz | Was tut der Nutzer täglich, auch ohne gesetzliche Frist? | Wiedervorlage fehlte |
| 8 | Versteckt? | Liegt Häufiges dort, wo man es braucht (oben, ein Tipp)? Seltenes aufklappbar? | Wiedervorlage in der Fußzeile |
| 9 | Handy und PC | 390 px und 1280 px; Tastatur; Querformat | Kacheln nur halbe Breite am PC |
| 10 | Datenschutz | Welche Angaben einer Person kann eine andere sehen? Was bleibt nach „Neu“/„Löschen“ übrig? | voriger Vorgang sichtbar |
| 11 | Zurück und Abbrechen | Kommt man von jeder Stelle zurück, ohne Angaben zu verlieren? | „Alles auf einer Seite“ ohne Zurück |
| 12 | Laien und Sprachen | Versteht es jemand ohne Bürokratiewissen? Passt es in Arabisch (RTL), langen Wörtern, Sie-Form? | – |
| 13 | Fehler und Unsicherheit | Was zeigt die App, wenn etwas nicht erkannt wird oder unsicher ist? Nie falsche Zusage | – |
| 14 | Halbfertiges | Zeigt der Entwurf Dinge, die es noch nicht gibt? Weglassen statt ausgrauen | – |
| 15 | Herkunft der Werte | Woher kommt jeder Vergleichs- oder Eingabewert? Darf eine andere Quelle (Bescheid, Foto, Weitergabe) ihn überschreiben? Eigene Angaben nie still ersetzen | Bescheid überschrieb Miete/Heizung aus dem Check (13.12.2026) |
| 16 | Ganze Kette | Läuft der Ablauf am Stück über alle Bereiche (z. B. Antrag → Bescheid → Widerspruch → Weitergabe), in jeder Rolle und Fassung? Wo bricht er ab oder muss man doppelt eingeben? | Widerspruch kam bei der Weitergabe nicht mit (13.12.2026) |
| 17 | Seitenaufbau nach `docs/SEITEN-AUFBAU.md` | Gleicher Rahmen, ein Hauptknopf, Zurück an derselben Stelle, gleicher linker Rand? | Antragsfragen als eigenes Blatt ohne Leiste |

## So wird es gemacht

1. Entwurf erstellen.
2. Jede Zeile beantworten (kurz, im PR-Text oder in der Antwort an David: „Entwurfs-Prüfliste: 1 ok, 2 Suche ab 8 ergänzt, …“).
3. Funde einarbeiten, **dann** vorlegen bzw. bauen.
4. Zweitprüfung durch eine andere Instanz mit derselben Liste; neue Fehlerarten als neue Zeile hier ergänzen und, wo möglich, als Test.
5. Was nur echte Nutzer zeigen (Zögern, Missverstehen): Nutzertest nach `docs/NUTZERTEST.md`.
