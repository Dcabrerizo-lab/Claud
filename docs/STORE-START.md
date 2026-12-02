# Store-Texte der Start-Version (UMFANG=start)

Stand: 02.12.2026. Entwurf für **Version 1.11.0** (Markteintritt, Entscheidung David 02.12.2026). Die Store-App wird mit `UMFANG=start` gebaut
(siehe `docs/UMFANG-START.md`): nur die Bereiche **„Welche Hilfen stehen mir zu?“** (mit Antrag vorbereiten, „Lohnt sich mehr Arbeit?“, Beratungsstellen),
**„Ich habe einen Brief bekommen“**, **„Pflege“** und **„Mein Ordner“**. „Geld und Schulden“ (Schulden-Liste, Pfändung/P-Konto, Haushaltsplan und
Haushaltsbuch, Spartipps, Inkasso) und „Ich ziehe aus“ sind in dieser Fassung **ausgeblendet**. Die Texte unten versprechen sie deshalb nicht.

| Regel | Umsetzung |
|---|---|
| Keine falschen Zusagen | Nichts aus „Geld und Schulden“ und „Ich ziehe aus“ nennen (auch nicht Kassenzettel-Scan, Netto aus Brutto als eigener Rechner, Schulden im Beratungsmodus). |
| Wohnen | „Höchstbetrag der Miete beim Wohngeld“ (im Hilfen-Check) und „Wohnung zu teuer“ (Brief prüfen) bleiben: beide liegen nicht im Bereich Geld. |
| Pflichtzeile Google Play | Quellen und „keine App einer Behörde“ am Ende (wie `docs/STORE.md`). |
| Andere Sprachen | Die 13-Sprachen-Fassungen in `docs/STORE-SPRACHEN.md` müssen für die Start-Version angepasst werden: Abschnitt „Start-Version“ am Ende dieser Datei (Kurzbeschreibung, Ersatz für den Absatz „Geld, Schulden und Pflege“, Schlüsselwörter). |
| Freischaltung später | Wird ein Bereich per Update freigeschaltet, den passenden Absatz aus `docs/STORE.md` wieder aufnehmen. |
| Zeichen | per Skript gezählt (Unicode-Zeichen, Zeilenumbrüche mitgezählt) |

Unverändert aus `docs/STORE.md`: App-Name, Grunddaten, Datensicherheit, Kategorie (Finanzen; Vorschlag prüfen: ohne Geld-Bereich passt auch *Dienstprogramme* bzw. *Behördenangelegenheiten*), Barrierefreiheit.

## Google Play: Kurzbeschreibung (max. 80)

```
32 Sozialleistungen prüfen, Briefe vom Amt verstehen, Hilfe bei Pflege. Offline.
```
(80 Zeichen)

## Beschreibung, Google Play und App Store (max. 4.000)

```
Steht dir Wohngeld zu? Kinderzuschlag? Grundsicherung? SoLo prüft in etwa 5 Minuten 32 Sozialleistungen und Vergünstigungen. Die App zeigt dir, was wahrscheinlich, möglich oder unwahrscheinlich ist, mit den nächsten Schritten, der zuständigen Stelle und den nötigen Unterlagen.

Drei Bereiche, einfach zu bedienen
Welche Hilfen stehen mir zu? – Ich habe einen Brief bekommen – Pflege. Dazu dein Ordner. Fragen Schritt für Schritt oder alles auf einer Seite. Zuerst siehst du, was jetzt zählt, Details klappst du auf.

Welche Hilfen stehen mir zu?
Kindergeld, Elterngeld, Mutterschaftsgeld, Wohngeld, Kinderzuschlag, Grundsicherungsgeld, Arbeitslosengeld I, Krankengeld, Kinderkrankengeld, Bildung und Teilhabe, Unterhaltsvorschuss, Grundsicherung im Alter und bei Erwerbsminderung, BAföG, Berufsausbildungsbeihilfe, Pflegegeld, Entlastungsbetrag, Verhinderungspflege und Pflegehilfsmittel, Bayerisches Landespflegegeld, Hilfe zur Pflege, Leistungen bei Behinderung (Pauschbetrag, Schwerbehindertenausweis, Eingliederungshilfe, Budget für Arbeit, Erwerbsminderungsrente, Altersrente für schwerbehinderte Menschen), Landesblindengeld, Blindenhilfe, Wohnberechtigungsschein, Befreiung vom Rundfunkbeitrag und von Zuzahlungen, Leistungen nach dem Asylbewerberleistungsgesetz.
Dazu: Lohnt sich mehr Arbeit? Höchstbetrag der Miete beim Wohngeld. Kostenlose Beratungsstellen: in Bayern nach Postleitzahl, sonst über amtliche Suchseiten.

Antrag vorbereiten
Die App schreibt dir formlose Anträge auf Deutsch. Damit sicherst du bei vielen Leistungen den Startmonat. Teile alles als PDF, zum Drucken oder per E-Mail.

Ich habe einen Brief bekommen
Bescheid vom Jobcenter, Sozialamt, von der Wohngeldstelle oder Familienkasse, Pflegegutachten oder Nebenkostenabrechnung: Scanne den Brief, wähle ein PDF, füge den Text ein oder trage die Zahlen selbst ein. SoLo rechnet nach, zeigt Abweichungen und hilft beim Widerspruch. Die App findet Fristen, erklärt Formulare und hilft, wenn das Amt sagt, dass deine Wohnung zu viel kostet.

Pflege
Wähle, ob du Unterstützung suchst oder den Pflegegrad selbst einschätzen willst. Du siehst die Leistungen je Pflegegrad, auch Hilfen für pflegende Angehörige.

Mein Ordner
Speichere deine Angaben als Vorgang, etwa je Haushalt, und öffne sie später wieder. Eine PIN schützt sie. Die Fristen-Übersicht zeigt, was bis wann zu tun ist, auf Wunsch mit Erinnerung. Meine Anträge zeigt den Stand je Antrag. Dazu die Antragsmappe mit Checkliste der Unterlagen und ein Ergebnisblatt zum Drucken.

Für Beratungsstellen
Der Beratungsmodus zeigt bei den Ergebnissen die Rechtsgrundlagen mit Paragrafen.

Auch in Einfacher Sprache und in 13 Sprachen
Deutsch, Englisch, Türkisch, Arabisch, Russisch, Ukrainisch, Polnisch, Rumänisch, Französisch, Dari, Farsi, Paschtu und Somali. Amtsbegriffe bleiben deutsch. Der Bereich Pflege ist auf Paschtu und Somali noch deutsch.

Deine Daten bleiben bei dir
Keine Anmeldung, keine Werbung, kein Tracking. Deine Angaben werden offline auf deinem Gerät berechnet und gespeichert, auch beim Scannen von Briefen.

Für ganz Deutschland
Die Leistungen werden für alle Bundesländer geprüft. Für Bayern nennt SoLo die zuständige Stelle mit Anschrift, in den anderen Ländern die Art der Stelle oder die Anschrift des Kreises.

Wichtig: SoLo ist eine Orientierung, keine Rechtsberatung. Über deinen Anspruch entscheidet immer die zuständige Stelle.

Quellen: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo ist keine App einer Behörde.
```
(3.537 Zeichen)

## Neuigkeiten / Neu in dieser Version (max. 500, Entwurf)

Vor dem Release mit den übrigen Neuerungen von 1.11.0 abgleichen.

```
Übersichtlicher: SoLo konzentriert sich auf drei Bereiche – Welche Hilfen stehen mir zu?, Ich habe einen Brief bekommen und Pflege – und deinen Ordner mit Fristen und Anträgen. Neu: SoLo liest vor (Stimme deines Geräts, Einstellungen → Anzeige und Sprache).
```
(257 Zeichen)

## App Store: Untertitel (max. 30)

```
Hilfen finden, Briefe prüfen
```
(28 Zeichen)

## App Store: Schlüsselwörter (max. 100, kommagetrennt)

„Pfändung“ entfällt (Bereich ausgeblendet), dafür „Pflege“.

```
Wohngeld,Bürgergeld,Grundsicherung,Kinderzuschlag,Bescheid,Widerspruch,Pflegegrad,Pflege,Vorlesen
```
(97 Zeichen)

## Screenshots

Keine Bilder mit „Geld und Schulden“, Haushaltsplan, Schulden-Liste, Pfändung oder „Ich ziehe aus“ verwenden. Startseite neu aufnehmen
(drei Kacheln; Beispiele: `/home/claude/out/start-de.png`, `start-ar.png` aus der Sitzung vom 02.12.2026, oder `tools/store-bilder.js` mit der Start-Datei).
