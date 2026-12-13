# Werte vom Kontoauszug übernehmen

Stand: 03.12.2026. Vorgemerkt von David am 20.11.2026 („Werte aus Dokumenten übernehmen“, Teil Kontoauszug). **In SoLo Start an** (Entscheidung David 13.12.2026, übernommen aus `claude/naechstes-update`; Stand dieser Datei 13.12.2026). Für Ratsuchende ohne Lizenz sichtbar. SoLo Pflege & Rente: aus.

## Was es macht

| Schritt | Was passiert |
|---|---|
| Einstieg | Dezenter Knopf „Werte vom Kontoauszug übernehmen“ im Einkommens-Teil des Leistungs-Checks (Formular: unter der Einleitung „Einkommen“; Frage für Frage: auf der Frage nach der Art des Einkommens) |
| Lesen | App: „Foto aufnehmen“ (Texterkennung des Geräts: ML Kit / Apple Vision). Browser: „Foto wählen“ (Tesseract). Beide: „PDF wählen“ (pdf.js) und „Text einfügen“ (z. B. aus dem Online-Banking). Gleiche Technik wie beim Brief-Scan |
| Erkennen | SoLo sucht Buchungen (Zeile mit Betrag + bis zu 4 Folgezeilen) und ordnet sie nach Stichwörtern zu |
| Bestätigen | Seite „Das haben wir gefunden“: je Zeile Art und Betrag im Monat, Haken „Übernehmen“, Auswahl „Art“, Feld „Betrag im Monat“, bei zwei Erwachsenen „Für wen?“. **Nichts ist vorab angehakt.** |
| Übernehmen | Nur angehakte Zeilen, erst nach „Ausgewählte übernehmen“. Danach Blatt zu, Hinweis „x Werte übernommen. Bitte prüfe sie im Check.“ |
| Laden | Erst bei Bedarf (Startgröße, Entscheidung David 05.12.2026): beim Start nur `src/kontoauszug-lader.js` (Knopf). Web: Code als gepackter Datenblock `solo-daten-kontoauszug`, beim ersten Öffnen als Skript eingefügt (CSP: Prüfsumme, kein eval, keine Fremdquelle, offline). App: `module/kontoauszug.js` im Paket. Lädt das Modul nicht: Meldung am Knopf (`kto.ui.ladeFehler`). Prüfung: `test/test-kontoauszug-dom.js` |

## Erkannte Arten und wohin sie gehen

| Art | Erkennung (Stichwörter, Auszug) | Feld im Check |
|---|---|---|
| Lohn oder Gehalt | Lohn, Gehalt, Bezüge, Entgelt, Besoldung | Art „Lohn oder Gehalt“ + „Was im Monat auf dem Konto ankommt“ (**netto**, nie Brutto) |
| Rente oder Pension | Rente, Rentenversicherung, Renten Service, Pension, Versorgungsbezüge | Art „Rente“ + Zahlbetrag (netto) |
| Arbeitslosengeld I, Krankengeld, Elterngeld | Arbeitslosengeld, ALG I / Krankengeld / Elterngeld | Art + „Betrag im Monat“ |
| Unterhalt für dich selbst | Trennungsunterhalt, Ehegattenunterhalt, nachehelich | Art „Unterhalt für sich selbst“ + Betrag |
| Unterhalt für die Kinder | Kindesunterhalt, Unterhalt Kind | Feld „Unterhalt für die Kinder“ (nur mit Kindern) |
| Waisenrente | Waisenrente, Halbwaisenrente | Feld „Waisenrente der Kinder“ (nur mit Kindern) |
| Unterhaltsvorschuss | Unterhaltsvorschuss, UVG | Haken „Der andere Elternteil zahlt keinen oder zu wenig Unterhalt …“ (Betrag nicht als Unterhalt; § 1 Abs. 1 Nr. 3 UVG) |
| Kindergeld, Kinderzuschlag, Wohngeld, Grundsicherungsgeld, Grundsicherung/Sozialhilfe (Sozialamt) | Kindergeld / Kinderzuschlag, KiZ / Wohngeld / Grundsicherungsgeld, Bürgergeld, Jobcenter / Sozialhilfe, Grundsicherung im Alter | nur Haken bei „Das bekomme ich schon“ (Beträge braucht der Check nicht) |
| Miete | Miete, Nutzungsentgelt, Hausverwaltung, Wohnungsgenossenschaft | „Miete im Monat (mit Nebenkosten und Heizung)“ |
| Heizung | Gas, Erdgas, Fernwärme, Heizöl, Wärme | „Davon Heizkosten“; mit Miete zusammen übernommen: Miete = Miete + Heizung |
| Strom | Strom, Ökostrom | wird gezeigt, **nicht übernehmbar** (der Check fragt Strom nicht ab) |
| Unterhalt, den du zahlst | Ausgang mit „Unterhalt“ (auch „Kindesunterhalt“; nicht „Unterhaltung“, „Unterhaltsreinigung“) | „Unterhalt, den du zahlst“ |
| unklar | alles Unsichere | kein Haken, bis die Person eine Art wählt |

„Unklar“ (nicht geraten) u. a. bei: „Lohn, Gehalt, Rente“ / „Gehalt/Rente“ ohne weiteren Hinweis, „Familienkasse“ ohne Kindergeld/KiZ, „Agentur für Arbeit“ ohne Leistungsname, „Unterhalt“ ohne Angabe für wen, „Grundsicherung“ ohne Stelle, Ausbildungsvergütung, „Strom und Gas“ zusammen, Garage/Kaution, Erstattungen, **einmalige Zahlungen** (Nachzahlung, Erstattung, Rückzahlung, Abfindung, Jahresabrechnung, Guthaben, Darlehen, Vorschuss – bei allen Arten mit Betrag), „Wohngeld“ als Hausgeld einer Eigentumswohnung (WEG, Hausverwaltung), alle anderen Eingänge (unter „Weitere Eingänge“ zum Aufklappen). Andere Ausgaben werden nicht gezeigt. Leistungen als Ausgang (z. B. Rückzahlung Wohngeld) zählen nicht.

## Beträge im Monat

- Beträge vom Konto sind Zahlbeträge (netto). Sie gehen nur in Netto- bzw. Betragsfelder.
- Gleiche Art und gleiche zahlende Stelle: je Monat zusammengezählt (z. B. Kindergeld für zwei Kinder).
- Mehrere Monate: **Durchschnitt, immer mit Hinweis** und den einzelnen Monatsbeträgen. Schwanken die Beträge um mehr als 15 %: Hinweis auf Einmalzahlungen (Weihnachtsgeld).
- Mehrere Zahlungen derselben Art und Stelle in einem Kalendermonat (z. B. Lohn am 1. und am 30.): zusammengezählt, **mit Hinweis** (nur bei Arten mit Betrag).
- Sonderzahlung im Lohn erkannt (Weihnachtsgeld, Urlaubsgeld, Prämie, 13. Gehalt): bleibt Lohn, immer mit Hinweis „Betrag eines normalen Monats eintragen“.
- Nicht in jedem Monat des Auszugs gezahlt: Hinweis (Abschlag für mehrere Monate oder Einmalzahlung?).
- Kein Datum erkannt: Beträge zusammengezählt, Hinweis.
- Mehrere Einkommen einer Person: das größere ins Hauptfeld, das zweite als „Weiteres Einkommen“; sind beide belegt, wird nichts überschrieben (Meldung).

## Datenschutz

- Alles auf dem Gerät. Foto, PDF und Text werden nach der Erkennung verworfen (Eingabefeld geleert, Blatt beim Schließen geleert). Das Modul nutzt keinen Speicher und kein Netz (Test prüft das).
- Gespeichert wird nur, was die Person übernimmt – als normale Angabe im Check.
- IBAN, BIC, Konto-, Karten-, Mandats- und Kundennummern (Ziffernfolgen ab 5 Ziffern) werden nie angezeigt (`maskieren()`).
- Web-Version: Texterkennung und PDF laden Programmteile nach (wie beim Brief-Scan, mit Prüfsumme); das Bild bleibt auf dem Gerät.

## Herkunft, Art. 9, Rückbuchungen, zwei Mieten (13.12.2026)

| Regel | Umsetzung |
|---|---|
| Herkunft | Jede Zeile zeigt „Vom Kontoauszug: Buchung am …“ (bzw. „Buchungen am …“, „ohne erkanntes Datum“). Nichts ist vorab angehakt; übernommen wird nur Angehaktes. |
| Art. 9 DSGVO | `ART9`/`art9()`: Suchwörter zu Gesundheit (Apotheke, Arzt, Klinik, Therapie, Pflegedienst …), Religion (Kirche, Bistum, Moschee …), Gewerkschaft (ver.di, IG Metall, GEW …), Partei (SPD, CDU, CSU, AfD, Die Linke …) und Sexualleben (LSVD, CSD, queer). Straßennamen (Kirchenstraße, Klinikweg) werden vorher entfernt. Seit dem Prüfer-Fund 13.12.2026 auch Pflegegeld/Pflegekasse/Pflegegrad, Kranken- und Pflegekassen (AOK, TK, Barmer, DAK, IKK, BKK, KKH, hkk), Versorgungsamt, Blinden- und Eingliederungshilfe, Beihilfe, Gesundheitsamt, Caritas, Diakonie, „evang.“, „ev.“, „kath.“ (nicht: Knappschaft, politische Gemeinde, AWO). Ausgaben mit solchen Wörtern fallen ganz weg; Eingänge bleiben mit Betrag und Datum, ohne Buchungstext (eindeutige Art wie Gehalt vom Klinikum als diese Art, sonst „unklar“ ohne Vermutung). Krankengeld nie mit Buchungstext. Die Seite sagt nur allgemein „Einige Buchungen zeigt SoLo bewusst nicht an …“. Nichts davon wird gespeichert. |
| Rückbuchungen | `RUECK` (Rücklastschrift, Rückbuchung, Storno …): Die Rückbuchung zählt nicht; die zurückgebuchte Zahlung (gleicher Betrag, andere Richtung; Richtung nur aus dem Vorzeichen) zählt auch nicht und die Zeile bekommt den Hinweis „zurückgebucht“. Wurde nur zurückgebucht: Zeile „unklar“ ohne Haken. |
| Zwei Mieten | Mehr als eine Zeile „Miete“ (z. B. Miete und Nebenkosten an verschiedene Stellen): Hinweis an beiden; zusammengezählt wird nur, was angehakt ist. |
| Nebenkosten | „Nebenkosten“/„Betriebskosten“ (Abschlag) zählen zur Miete (die Miete im Check enthält Nebenkosten); Nachzahlungen sind einmalig („unklar“). |
| Strom | wird gezeigt, kann aber nicht übernommen werden (der Check fragt Strom nicht ab). |

**Vorgangswechsel (Prüfer-Fund 13.12.2026, ernst):** Das Blatt merkt sich beim Öffnen den Vorgang (`ctx.vorgang`). Wechsel, neuer Vorgang, Löschen, Sperre, Ansichtswechsel und Ansicht für Ratsuchende schließen es (`blaetterZu()` in `src/app.js`, `zuruecksetzen()`), die Meldung am Knopf wird geleert. Ist doch ein anderer Vorgang geöffnet, übernimmt „Ausgewählte übernehmen“ nichts. Test: `test/test-blaetter-vorgang.js` [blaetter-vorgang].

## Schalter

`scripts/build.js`: `UMFAENGE[..].kontoauszug` (fehlt = an, `false` = aus). In SoLo Start an (13.12.2026), SoLo Pflege & Rente: immer aus. Aus = Modul nicht im Paket, kein Knopf (`KONTOAUSZUG` in `src/app.js`).

## Dateien und Tests

| Datei | Inhalt |
|---|---|
| `src/kontoauszug.js` | Erkennung (reine Funktionen `lesen`, `buchungen`, `zuordnen`, `maskieren`, `aenderungen`) und Oberfläche (Blatt `#ka`) |
| `test/test-kontoauszug.js` | 13 ausgedachte Auszüge (Sparkasse, Volksbank, DKB-CSV, ING, N26, Postbank, Commerzbank, Online-Banking-Kopie, Foto mit Erkennungsfehlern, Sparda u. a.), Maskierung, Übernahme-Logik |
| `test/test-kontoauszug-dom.js` | Knopf, Blatt, „Das haben wir gefunden“, Übernahme ins Formular, Frage für Frage, Einfache Sprache, andere Sprache, Laden bei Bedarf, Pflege ohne Modul (geprüft an SoLo Start) |
| `test/test-kette-kontoauszug.js` | Prozesskette Kontoauszug → Check → Ergebnis mit eingebauten Fehlern (zwei Mieten, Rücklastschrift, falsche/zweideutige Buchungen, Art.-9-Buchungen) und Gegenprobe (`[kette-kontoauszug]`) |

## Offen

- Übersetzung in 12 Sprachen liegt vor (`src/lang/kontoauszug/`, 03.12.2026), aber nicht muttersprachlich geprüft. Vor Freischaltung vor allem Somali, Paschtu und Dari gegenlesen lassen.
- Datenschutzerklärung: Punkt „Werte vom Kontoauszug übernehmen“ eingetragen (03.12.2026, SoLo: datenschutz.html und datenschutz-ios.html, je Hauptordner, site/, docs/). Seit 06.12.2026 verborgen (`<li hidden data-freischaltung="kontoauszug">`), bis der Schalter umgelegt ist; bei der Freischaltung `hidden` entfernen und das Stand-Datum anpassen (Test `test/test-datenschutz-freischaltung.js` prüft, dass Schalter und Absatz zusammenpassen). Vom Anwalt prüfen lassen.
- `docs/UMFANG-START.md`: Zeile „Kontoauszug“ nach dem Zusammenführen ergänzen (dort ändert gerade ein anderer Zweig dieselbe Tabelle).
- CSV mit Punkt als Dezimalzeichen (z. B. englischer N26-Export) wird nicht erkannt.
- Gerätetest mit echten Fotos (ML Kit / Vision) steht aus.

## Prüfvermerk (03.12.2026)

Unabhängige Prüfung von `src/kontoauszug.js` (Texte, Zuordnung, Netto, Datenschutz). Amtliche Quellen direkt abgerufen am 03.12.2026.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Nachzahlung, Erstattung, Abfindung, Jahresabrechnung wurden als Betrag im Monat vorgeschlagen (z. B. Renten-Nachzahlung 3.400 € als Rente im Monat, Gas-Nachzahlung als Heizung im Monat) | hoch | Arten mit Betrag werden dann „unklar“ mit Hinweis `vEinmal`; laufende Zahlung bleibt getrennt. Leistungen mit reinem Haken bleiben (Betrag wird nicht gebraucht) | eigene Regel der App: nur Betrag im Monat (`ek.netto`, `miete.label`) |
| Ausgang „Kindesunterhalt“ / „Trennungsunterhalt“ wurde nicht als gezahlter Unterhalt erkannt (Wortgrenze) | mittel | Erkennung ohne Wortgrenze; Test | Doku-Tabelle oben |
| „Unterhaltungselektronik“, „Unterhaltsreinigung“ galten als Unterhalt | mittel | ausgenommen; Test | – |
| Zwei Zahlungen in einem Kalendermonat (Lohn am 1. und 30.) ergaben den doppelten Monatsbetrag ohne Hinweis | mittel | Hinweis `mehrfach` | – |
| Lohn mit Weihnachtsgeld in nur einem Monat: kein Hinweis | mittel | Hinweis `sonder` | – |
| „Wohngeld“ einer Eigentümergemeinschaft (Hausgeld) konnte den Haken „Wohngeld“ vorschlagen oder als Miete gelten | mittel | „unklar“ mit Hinweis `vWeg` | § 9 WoGG (Miete), gesetze-im-internet.de/wogg/__9.html |
| „Entgeltabschluss“, „Kontoführung“, „Nutzungsentgelt“ konnten als Lohn gelten (Stichwort „Entgelt“) | niedrig | ausgenommen | – |
| Text Unterhaltsvorschuss: Fall „Elternteil gestorben“ fehlte; in Einfacher Sprache fehlte „nichts“; kein Hinweis für früheren Bezug | niedrig | Text ergänzt (keinen / zu wenig / gestorben; „Bekommst du ihn nicht mehr? Dann keinen Haken“). Folgerung selbst ist richtig | § 1 Abs. 1 Nr. 3 Buchst. a und b UVG, gesetze-im-internet.de/uhvorschg/__1.html |
| Einleitung „nichts gespeichert“ / „SoLo speichert nichts“: Übernommene Werte stehen danach im Check (und werden mit ihm gespeichert). „Handy“ passt nicht im Browser | niedrig | „Der Kontoauszug wird nicht gesendet und nicht gespeichert“; „Gerät“ | – |
| Text Heizung: stimmt mit dem Check überein (Feld „Miete im Monat (mit Nebenkosten und Heizung)“ = Warmmiete, „Davon Heizkosten“; Regeln: Heizkosten nur gültig, wenn kleiner als die Miete). Unsicher bleibt, ob die Überweisung an den Vermieter die Heizung schon enthält | niedrig | Hinweis ergänzt: im Check prüfen, ob die Heizung genau einmal enthalten ist | `src/rules.js` (`wgMiete`, `heizkosten`); § 9 Abs. 2 Nr. 1 WoGG |
| Text Strom: richtig. Haushaltsstrom gehört beim Wohngeld nicht zur Miete; der Check hat kein Feld dafür | – | keine | § 9 Abs. 2 Nr. 3 WoGG |
| „Bürgergeld“ / „Jobcenter“ → „Grundsicherungsgeld“: Name stimmt mit dem geltenden Gesetzestext überein | – | keine | § 19 Abs. 1 Satz 1 SGB II, gesetze-im-internet.de/sgb_2/__19.html |
| Grundsicherung im Alter → Sozialamt; Agentur für Arbeit, Familienkasse, „Grundsicherung“ ohne Stelle → unklar; Kindergeld nur Haken (nie Einkommen der Person); Kindesunterhalt → Feld der Kinder, Ehegattenunterhalt → Einkommen der Person, „Unterhalt“ allein → unklar | – | keine; Tests ergänzt | – |
| Netto: Übernahme setzt nur `ekNNetto` / `ekNbBetrag`, nie ein Brutto-Feld; Durchschnitt immer mit Hinweis | – | keine; Test ergänzt | `src/app.js` `ekPerson` |
| Datenschutz: kein Speicher, kein Netz, kein `innerHTML` im Modul; IBAN auch klein geschrieben (Texterkennung) maskiert | – | Test erweitert (sessionStorage, WebSocket, innerHTML, Cookie) | Code-Durchsicht |

Offen (nicht in dieser Prüfung geändert):

- „Gefunden in: …“ zeigt den Buchungstext mit Namen anderer Personen (nur auf dem Gerät, nicht gespeichert). Für Beratung am fremden Bildschirm ggf. kürzen.
- App-Foto: ob die Kamera-Funktion des Brief-Scans (`fotoText`) das Bild in der Galerie ablegt, wurde hier nicht geprüft (Gerätetest).
- Rente der DRV für ein Kind (Waisenrente) steht auf dem Auszug oft nur als „Rente“: wird als Rente der erwachsenen Person vorgeschlagen. Nur durch die Person erkennbar.
- Einfache Sprache nutzt gemischt „Prüf/Prüfe“, „Mach“ (wie der Rest der App); nicht vereinheitlicht.

## Prüfvermerk Übersetzungen (03.12.2026)

Unabhängige Prüfung der 12 Dateien `src/lang/kontoauszug/<Sprache>.json` gegen den deutschen Text (Sinngleichheit, Namen, Zahlen, Anrede) und Datenschutz in `src/kontoauszug.js`. Nicht muttersprachlich. Amtliche Quellen abgerufen am 03.12.2026.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| ro: „Grundsicherung“ als „Asigurare de bază“ (= Versicherung). Grundsicherung ist keine Versicherungsleistung | mittel | „Ajutor de bază“ (wie in `src/lang/ro.json`), „asistență socială“ für Sozialhilfe | §§ 19, 41 SGB XII; § 19 SGB II (gesetze-im-internet.de) |
| IBAN: bei klein geschriebener oder umbrochener IBAN blieben Land und Prüfziffer stehen („de89 •••“). Kontonummer war immer verdeckt | niedrig | `maskieren()` verdeckt auch den Rest; Test ergänzt | Zusage im Text `kto.ui.tipp` |
| ps, so: „wahrscheinlich“ als „vielleicht“ übersetzt (`sonder`, `vUnterhalt`) | niedrig | „احتمالاً“ / „Waxay u badan tahay“ | deutscher Text |
| ru, uk: `nichtJeden` in Gegenwart („wird nicht jeden Monat gezahlt“) statt Befund aus dem Auszug | niedrig | Vergangenheit | deutscher Text |
| tr, ru, uk: Fernwärme als „Zentralheizung“, Heizöl als „Brennstoff“ / „Masut“ | niedrig | bölgesel ısıtma, kalorifer yakıtı; централизованное отопление, жидкое топливо; рідке паливо | deutscher Text |
| ar: Kaution nur „التأمين“ (auch „Versicherung“) | niedrig | „مبلغ التأمين (Kaution)“ | deutscher Text |
| fa-AF: „گرمی“, im Feldnamen der App aber „گرمایش“ | niedrig | angeglichen | `src/lang/fa-AF.json` `miete.label` |
| en: „check in the check“ | niedrig | „make sure in the check“ | – |
| Unterhaltsvorschuss-Text in allen 12 Sprachen sinngleich (keinen / zu wenig / gestorben; kein Haken, wenn nicht mehr bezogen); Feldname wie in der App | – | keine | § 1 Abs. 1 Nr. 3 UVG, gesetze-im-internet.de/uhvorschg/__1.html |
| „Grundsicherungsgeld“ und deutsche Stellennamen (Jobcenter, Sozialamt, Familienkasse, Agentur für Arbeit) stehen überall deutsch dabei; Zahlen und Platzhalter gleich; fa, fa-AF, ps durchgehend höflich (شما / تاسو) | – | keine | BMAS, bmas.de/DE/Service/Presse/Pressemitteilungen/2026/umgestaltung-der-grundsicherung-tritt-in-kraft.html; Test |
| Datenschutz: kein Speichern, kein Netzaufruf, kein innerHTML im Modul; Text und Datei werden nach dem Lesen verworfen; Anzeige nur maskiert | – | keine | `src/kontoauszug.js` |

Offen: fr „Revenu de base“ und ro „Venit minim de bază“ für Grundsicherungsgeld weichen vom Namen in der App ab (`n.ggeld`); der deutsche Name steht dabei. „Gefunden in“ zeigt weiter Namen aus dem Buchungstext (nur auf dem Gerät). Muttersprachliche Prüfung steht aus.
