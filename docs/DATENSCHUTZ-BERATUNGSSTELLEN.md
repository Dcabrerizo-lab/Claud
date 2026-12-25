# SoLo in Beratungsstellen – Datenschutz-Informationen für Träger und Datenschutzbeauftragte

> **Entwurf – Prüfung durch Anwalt (E15/E21/E22, `docs/PRUEFUNG-ANWALT.md`) ausstehend.** Stand: 12.12.2026, SoLo 1.11.1.
> Rechtliche Einordnungen in diesem Blatt sind Einschätzungen des Anbieters, keine Rechtsberatung. Bitte vor der Weitergabe an Träger nicht verändern, ohne dass die Prüfung vorliegt.

Dieses Blatt richtet sich an Träger, die SoLo (Android, iPhone/iPad, Web) in der Sozialberatung einsetzen wollen, auch mit Profi-Lizenz. Es beschreibt, was die App technisch tut. Belege stehen jeweils in Klammern (Quelltext im Repo).

## 1. Wo die Daten verarbeitet werden

| Punkt | Stand |
|---|---|
| Ort der Verarbeitung | Nur auf dem Gerät, auf dem SoLo läuft. Es gibt kein Konto, keine Anmeldung, keinen Server des Anbieters, keine Werbung, kein Tracking. |
| Übertragung an den Anbieter | Keine. Die App sendet keine Eingaben an den Anbieter. Der Anbieter erhält Daten nur, wenn jemand ihm selbst eine E-Mail schickt (Knöpfe „Rückmeldung per E-Mail“ und „Fehler per E-Mail melden“ öffnen nur einen Entwurf im E-Mail-Programm; gesendet wird erst durch die Person; `src/app.js`, `feedbackMail`, `fehlerMail`). |
| Netz in der App | Sicherheitsrichtlinie der App: Verbindungen nur zu eigenen Dateien der App (`connect-src 'self'`, `scripts/build-app.js`). Links zu Behörden öffnen sich erst nach Antippen im Browser des Geräts. Android: Netzmitschnitt im Emulator mit einer Testfassung ohne Befund seit 03.12.2026; eine Messung mit der Store-Version auf einem echten Gerät steht noch aus (`docs/PLAY-DATENSICHERHEIT.md`). |
| Web-Version | Lädt beim Öffnen nichts nach. Nur die freiwillige Texterkennung und das Lesen von PDF-Dateien laden Programmteile von cdnjs (Cloudflare) und jsDelivr (dabei erfahren diese die IP-Adresse; `scripts/build.js`, `webCsp`). **Für die Beratung mit Klientendaten empfehlen wir die App**, nicht die Web-Version und nicht die Web-Version innerhalb von Claude (dort gibt es eine freiwillige Bild-Auswertung, die ein Foto an Anthropic in die USA sendet). |
| Texterkennung | Auf dem Gerät (Android: Google ML Kit mit eingebautem Modell, iPhone: Apple Vision). Den Diagnose-Versand von ML Kit an Google hat SoLo auf Android abgeschaltet (Sendeweg aus der App entfernt; `docs/PLAY-DATENSICHERHEIT.md`). |

## 2. Verantwortlichkeit und Auftragsverarbeitung

- **Verantwortlich** für die Daten von Klientinnen und Klienten, die in der Beratungsstelle in SoLo eingegeben werden, ist die **Beratungsstelle bzw. ihr Träger** (so auch die Datenschutzerklärung der App, Abschnitt „Weitergabe an eine andere SoLo-App“).
- Der Anbieter (Entwickler und Verkäufer der App) hat **keinen Zugriff** auf diese Daten und verarbeitet sie nicht. Nach unserer Einschätzung liegt deshalb **keine Auftragsverarbeitung** (Art. 28 DSGVO) durch den Anbieter vor. *(Rechtliche Bestätigung offen: E21.)*
- Ausnahme: Schickt die Beratungsstelle dem Anbieter selbst eine E-Mail (Support, Fehler), erhält er deren Inhalt. Bitte **keine Daten von Klienten** in solche E-Mails schreiben.
- Die Profi-Lizenz ist eine Datei bzw. ein Code mit Name der Beratungsstelle, Plätzen und Laufzeit. Sie wird **offline** auf dem Gerät geprüft; die App meldet nichts an den Anbieter (Datenschutzerklärung, „Profi-Lizenz“).

## 3. Technische und organisatorische Maßnahmen der App

| Maßnahme | Was die App tut | Beleg |
|---|---|---|
| Verschlüsselung aller gespeicherten Angaben | Auch ohne PIN: AES-GCM mit 256 Bit. Schlüssel: Android-Keystore (Android), Schlüsselbund nur dieses Geräts, nur entsperrt lesbar (iPhone), nicht exportierbarer WebCrypto-Schlüssel (Browser). Sehr alte Browser ohne WebCrypto speichern unverschlüsselt; die App zeigt das unter „Sicherheit und Daten“. | `src/geraet.js` |
| PIN | Zusätzliche Verschlüsselung mit einem Schlüssel aus der PIN (PBKDF2-HMAC-SHA-256, 600 000 Durchläufe, AES-GCM-256). Neue PINs mindestens 6 Ziffern, keine leicht zu ratenden Folgen; Wartezeit nach wiederholten Fehlversuchen (ab dem 5. Versuch 30 s, verdoppelt bis 15 Minuten). Einzelne Vorgänge lassen sich mit eigener PIN sperren. Eine kurze PIN ist ein Sichtschutz, kein Schutz gegen Fachleute mit viel Rechenzeit. | `src/krypto.js`, `src/vorgaenge.js` |
| Sperre und Bildschirm | Bei eingeschalteter PIN-Sperre keine Vorschau in der Übersicht der offenen Apps; auf Android zusätzlich keine Bildschirmfotos (abschaltbar). Das iPhone erlaubt Apps keine Sperre von Bildschirmfotos. | Datenschutzerklärung, `SoloSchutzPlugin` |
| Keine Cloud-Sicherung | Android: Sicherung der App aus. iPhone: Ablage mit Kennzeichnung „nicht sichern“ (Hinweis an iOS, keine Garantie von Apple). | Datenschutzerklärung |
| Löschen | „Angaben löschen“ (geöffneter Vorgang), „Alles auf diesem Gerät löschen“ (alle Vorgänge und PIN), auf Wunsch automatisches Löschen nach 30 oder 90 Tagen ohne Änderung. | Datenschutzerklärung, „Speicherdauer und Löschen“ |
| Weitergabe von Ratsuchenden | „An meine Beratungsstelle geben“ (ab 13.12.2026): Ratsuchende geben ihren Vorgang (nur Eingabewerte; Name/Anschrift einzeln abwählbar) als QR-Code oder SoLo-Datei, **immer verschlüsselt** mit demselben Weitergabe-Code-Verfahren. Mitgeschickt wird die Sprache, in der die App benutzt wurde (nur Hinweis). „Angaben für Anträge“ aus „Antrag ausfüllen lassen“ (alle Personen im Haushalt, auch Gesundheit und Staatsangehörigkeit) gehen in beide Richtungen nur mit **eigenem, nicht vorgewähltem Haken** mit, Angaben zum Aufenthalt darin nur mit einem **zweiten** Haken; Bankverbindung, Steuer-ID, Versicherungsnummern, Aktenzeichen und Geschlecht nur von Ratsuchenden zur Beratungsstelle und nur mit einem **dritten**, nicht vorgewählten Haken (Entscheidung 25.12.2026); in die andere Richtung nie. Fehlt etwas, sieht der Empfänger nur „mindestens eine Angabe wurde weggelassen“, nicht welche. Ein Aufenthalt, der im Leistungs-Check steht, geht mit dem Check mit (sonst wäre die Rechnung falsch); das steht beim Haken. Beim Empfang prüft die App den Inhalt streng (nur bekannte Felder, feste Größen), legt **immer einen neuen Vorgang** an und zeigt, an welchen Stellen Text in einer anderen Sprache steht (nie der Text selbst im Hinweis). | `src/weitergabe.js`, `src/klient.js` |
| Weitergabe an Klienten | „Für Klient zusammenstellen“: QR-Code oder SoLo-Datei, **immer verschlüsselt** (AES-GCM-256) mit einem zufälligen Weitergabe-Code aus 12 Zeichen (rund 60 Bit Zufall, PBKDF2 mit 600 000 Durchläufen). Kein Server; der Inhalt steckt ganz im Code bzw. in der Datei. | `src/weitergabe.js` |
| Statistik ohne Namen (Monatssummen) | Nur mit Profi-Lizenz im Beratungsmodus, **Standard aus**; die Stelle schaltet sie unter „Für Fachkräfte“ ein. Gespeichert werden nur Monatssummen fester Kategorien (Beratungen neu/empfangen, Leistungen mit Ergebnis „wahrscheinlich/möglich“, App-Sprache, Briefart, erstellte Anträge und Widersprüche, Weitergaben per QR/Datei) – keine Einzelereignisse, keine Uhrzeit, kein Bezug zu einem Vorgang, nie Namen, Geburtsdaten, Beträge, Postleitzahlen oder Freitext. Verschlüsselt im selben Speicher wie die Vorgänge (mit PIN zusätzlich mit dem PIN-Schlüssel); Löschen eines Vorgangs ändert die Zähler nicht, „Statistik zurücksetzen“ und „Alles auf diesem Gerät löschen“ löschen sie. Export: CSV (Excel, Spalten Monat;Kategorie;Merkmal;Wert) und Jahresübersicht mit „unter 3“ für Werte 1 und 2; „Datei für die Leitung“ mit genauen Summen und zufälliger Gerätekennung (kein Bezug zu Ratsuchenden) zum Zusammenzählen auf dem Gerät der Leitung (fremde, kaputte und doppelte Dateien werden abgelehnt). Ohne Lizenz und in der Ansicht für Ratsuchende wird nichts gezählt. Anwaltsfrage E23. | Datenschutzerklärung „Statistik ohne Namen (Monatssummen)“; Tests `test/test-statistik.js`, `test/test-statistik-dom.js` |

## 4. Was die Beratungsstelle selbst regeln sollte

- **Geräte:** Dienstgeräte mit Bildschirmsperre und aktuellem Betriebssystem; in SoLo die PIN-Sperre einschalten; automatisches Löschen nach 30 oder 90 Tagen erwägen.
- **Weitergabe-Code:** den Code **mündlich** oder auf einem anderen Weg als die Datei weitergeben, nie zusammen mit der Datei. Eine SoLo-Datei, die per Messenger oder E-Mail verschickt wird, liegt auch dort und beim Anbieter dieses Dienstes. Ein QR-Code auf dem Bildschirm kann abfotografiert werden.
- **Ausdrucke, PDF und CSV** (Antragsmappe, Blätter für Klienten) sind **unverschlüsselt**, sobald sie gespeichert, gedruckt oder geteilt werden. Für sie gelten die Regeln der Stelle für Papier und Dateien.
- **Statistik ohne Namen (Monatssummen):** Die Dateien (CSV, Jahresübersicht, Datei für die Leitung) liegen nach dem Speichern unverschlüsselt auf dem Gerät oder im gewählten Dienst. Sehr kleine Zahlen in der Datei für die Leitung sind genau (sie wird erst auf dem Gerät der Leitung mit „unter 3“ ausgegeben): nur an die Leitung geben, nicht veröffentlichen. Für Berichte an Geldgeber die Jahresübersicht oder die CSV-Datei nehmen. Die Datei für die Leitung ist nur für den Gebrauch in der Beratungsstelle gedacht. In Jahressummen steht „mindestens …“, wenn ein Monat „unter 3“ hat (keine Rückrechnung möglich).
- **Gerätekennung als Beschäftigtendaten:** Hat jede Fachkraft ein eigenes Gerät, lässt die Gerätekennung in der Datei für die Leitung erkennen, wie viele Beratungen eine Person geführt hat. Dann können es Beschäftigtendaten sein (§ 26 BDSG); eine Leistungs- und Verhaltenskontrolle ist mitbestimmungspflichtig (§ 87 Abs. 1 Nr. 6 BetrVG, im öffentlichen und kirchlichen Dienst das Personalvertretungs- bzw. Mitarbeitervertretungsrecht). Vorher mit Betriebsrat, Personalrat oder Mitarbeitervertretung klären oder Geräte gemeinsam nutzen.
- **Verzeichnis von Verarbeitungstätigkeiten, Information der Klienten (Art. 13 DSGVO), ggf. Einwilligung** – liegen bei der Beratungsstelle.

- **Empfang von Ratsuchenden** (Anwaltsprüfung E22 offen): Mit der Übernahme eines Vorgangs, den Ratsuchende selbst weitergeben, wird die Stelle für diese Angaben verantwortlich. Empfang nur auf Dienstgeräten in der App (nicht auf privaten Handys, nicht in der Web-Version und nicht in der Web-Version innerhalb von Claude). Die Ratsuchenden informieren, wie die Stelle mit den Angaben umgeht (Art. 13 DSGVO; die Daten werden bei ihnen erhoben). Gesundheitsangaben (Pflegegrad, Behinderung) sind besondere Kategorien (Art. 9 DSGVO) – die Rechtsgrundlage regelt die Stelle. Übernommene Vorgänge gehören ins Löschkonzept der Stelle (SoLo: automatisch löschen nach 30/90 Tagen möglich). SoLo-Dateien sind fremde Dateien: nur von bekannten Personen öffnen; die App prüft sie, ersetzt aber keine Vorsicht.

## 5. Schweigepflicht (§ 203 StGB)

Viele Fachkräfte in der Sozialberatung unterliegen der Schweigepflicht nach § 203 StGB (z. B. staatlich anerkannte Sozialarbeiterinnen und Sozialpädagogen, Schuldner- und Suchtberatung in anerkannten Stellen).
Da der Anbieter keinen Zugriff auf die in SoLo gespeicherten Daten hat, werden ihm nach unserer Einschätzung durch die Nutzung der App **keine fremden Geheimnisse offenbart**; eine Einbeziehung als „mitwirkende Person“ (§ 203 Abs. 3 StGB) ist dann nicht nötig. Das gilt nicht für E-Mails, die die Stelle selbst an den Anbieter schickt (siehe Abschnitt 2). *(Rechtliche Bestätigung offen: E21.)*
Offenbarungen gegenüber Dritten entstehen durch das, was die Stelle selbst teilt (Messenger, E-Mail, Cloud-Speicher, Drucker im Netz). Dafür ist die Stelle verantwortlich.

## 6. Grenzen

- SoLo ist eine Orientierung, keine Rechtsberatung, und keine App einer Behörde.
- Gemessen ist der Netzverkehr bisher nur im Emulator mit einer Testfassung; die Messung mit der Store-Version auf einem echten Gerät steht noch aus.
- Für die Sicherheit des Geräts (Betriebssystem, Bildschirmsperre, Schadsoftware) ist die Beratungsstelle verantwortlich; die App kann ein unsicheres Gerät nicht schützen.

Kontakt des Anbieters: siehe Impressum (`docs/datenschutz.html#impressum`).
