# SoLo Pflege & Rente – Vereinfachung 30.11.2026: gekürzte und verschobene Texte (zur Prüfung durch Fable)

Anlass: David (30.11.2026): „Die App ist viel zu ausführlich und unübersichtlich. Sie soll für 60-Jährige einfach zu bedienen sein.“
Grundsatz: Geprüfte Rechtsaussagen wurden nur **gekürzt oder verschoben** (zum Aufklappen), nie inhaltlich geändert. Branch `claude/sen-einfach`.

## 1. Gekürzte Texte mit Rechtsbezug (alt → neu)

| Schlüssel | alt | neu | Wo die Einschränkung jetzt steht |
|---|---|---|---|
| sux.g.grundrente | Es gibt mindestens 33 Jahre Rentenzeiten aus Arbeit, Kindererziehung oder Pflege (Zeiten mit Arbeitslosengeld und freiwillige Beiträge zählen nicht mit) | Mindestens 33 Jahre Rentenzeiten aus Arbeit, Kindererziehung oder Pflege (ohne Zeiten mit Arbeitslosengeld) | sichtbar: Arbeitslosengeld; freiwillige Beiträge im Hilfetext der Frage `sux.h.geld` (auf Tippen „Warum fragt die App das?“): „Für die Grundrente zählen Zeiten mit Arbeitslosengeld und freiwillige Beiträge nicht mit.“ |
| sux.g.pass | Ich habe keine deutsche Staatsangehörigkeit (keinen deutschen Pass oder Ausweis) | Keine deutsche Staatsangehörigkeit | – (Klammer war Erläuterung) |
| sux.g.mitbew | Bei mir wohnen noch andere Erwachsene (nicht mein Partner oder meine Partnerin) | Weitere Erwachsene wohnen mit (nicht Partner oder Partnerin) | – |
| sux.g.warmwasser | Mein Warmwasser kommt aus einem Boiler oder Durchlauferhitzer in der Wohnung | Warmwasser aus Boiler oder Durchlauferhitzer in der Wohnung | – |
| sux.g.ernaehrung | Jemand braucht wegen einer Krankheit eine teure Ernährung | Teure Ernährung wegen einer Krankheit | – |
| sux.g.zweitEk | Es gibt noch ein zweites Einkommen, zum Beispiel eine Witwenrente oder einen Minijob | Ein zweites Einkommen, zum Beispiel Witwenrente oder Minijob | – |
| sux.g.zusatz | Ein Teil der Rente ist Betriebsrente, Riester-Rente oder private Rente | Betriebsrente, Riester-Rente oder private Rente | – |
| sux.g.unterhalt | Ich zahle Unterhalt an jemanden, der nicht bei mir wohnt | Ich zahle Unterhalt an jemanden, der woanders wohnt | – |
| sux.g.kEink | Ein Kind hat eigenes Einkommen, zum Beispiel aus einer Ausbildung oder einem Minijob | Ein Kind hat eigenes Einkommen | – |
| sux.g.eigentum | Ich wohne im eigenen Haus oder in der eigenen Wohnung | Eigenes Haus oder eigene Wohnung | – |
| sux.sprechen.t (Telefon-Karte) | ganzer Absatz sichtbar (Pflegeberatung kostenlos, wenn Leistungen bezogen oder beantragt; Hausbesuch; Nummer; privat Versicherte) | sichtbar nur `sux.sprechen.kurz`: „Fragen zur Pflegeversicherung? Das Bürgertelefon hilft weiter.“ | unverändert unter „Mehr erfahren“ in derselben Karte |

## 2. Verschoben (Text unverändert, nur zugeklappt oder an anderer Stelle)

- **Pflegegrad beantragen**: 7 Karten → 5 Schritte mit Kurztitel (`sux.antrag.k1`–`k5`: Anrufen, Beratung, Begutachtung, Bescheid, Widerspruch) und der bisherigen Kurzzeile (`sen.antrag.sX.kurz`, ohne den Teil vor dem Doppelpunkt). Alle Langtexte (`sen.antrag.s1`–`s7`, Liste, `s1.wer`) stehen unverändert zum Aufklappen; „Am Termin“ (s4) unter Begutachtung, „Höherer Pflegegrad“ (s7) unter Widerspruch.
- **Ergebnis**: „Entweder oder“-Erklärung (`wegLageSatz`, `weg.nichtZaehlen`) unter „Mehr zu den zwei Wegen“; sichtbar nur `sux.erg.weg` („Sie können nur eines davon bekommen: {a} oder {b}.“) und `sux.erg.wegVor` (bei Lage aVor/bUeblich, „Voraussichtlich ist {x} Ihr Weg.“) bzw. `sux.erg.wegBeide`. „Gut zu wissen“, Beratungsstelle und „Wahrscheinlich nicht passend“ unter „Mehr Hinweise“. Ausgeblendet: Zählzeile, „Stand … nach amtlichen Quellen“, Legende „Beträge sind geschätzt. Genau rechnet das Amt.“ (der Satz „Erste Einschätzung, keine Rechtsberatung. Es entscheidet das Amt …“ bleibt am Ende).
- **„Quellen und Stand“** auf den Senioren-Seiten ausgeblendet (Daten unverändert in src/senioren.js und docs/entwuerfe/senioren-quellen.md).
- **Angehörige (Hilfen)**: Einleitung `sen.ang.lead` in der App ausgeblendet; „Die 3 wichtigsten Schritte“ bleiben oben.

## 3. Neue kurze Texte (keine Rechtsaussagen) – bitte kurz gegenlesen

`sux.erg.ja` „Ihnen steht wahrscheinlich etwas zu:“ (nur wenn mindestens eine Leistung „wahrscheinlich“ ist), `sux.erg.vl` „Das könnte Ihnen zustehen:“, `sux.was.start` „Jetzt prüfen (etwa 5 Minuten)“ (Zeitangabe geschätzt: kurzer Fragepfad, 15 Fragen), `sux.k.schaetzen.t` „In etwa 10 Minuten“ (wie bisher `sv.k.schaetzenA.t`), `sux.k.antrag.t` „In 5 Schritten“.

## 4. Schlüssel für die Übersetzung

- **Neu, schon in allen 12 Sprachen übersetzt (eigene Rückübersetzung, Fable-Prüfung offen):** sux.k.was, sux.k.was.t, sux.k.pg, sux.k.pg.t, sux.k.brief, sux.k.brief.t, sux.k.briefA.t, sux.k.hilfen.t, sux.k.checkA, sux.k.checkA.t, sux.k.schaetzen, sux.k.schaetzen.t, sux.k.antrag.t, sux.k.kasse, sux.k.kasse.t, sux.was.start, sux.was.themen, sux.grp.pflege.t, sux.grp.geld.t, sux.grp.ausweis.t, sux.grp.kosten.t, sux.antrag.k1–k5, sux.sprechen.kurz, sux.mehrErfahren, sux.erg.h, sux.erg.ja, sux.erg.vl, sux.erg.weg, sux.erg.wegVor, sux.erg.wegBeide, sux.erg.mehr.
- **Im Deutschen gekürzt, Fremdsprachen noch mit der alten, längeren (inhaltlich richtigen) Fassung:** sux.g.pass, sux.g.eigentum, sux.g.mitbew, sux.g.warmwasser, sux.g.ernaehrung, sux.g.zweitEk, sux.g.zusatz, sux.g.grundrente, sux.g.unterhalt, sux.g.kEink, sux.h.geld (de: Satz zur Grundrente ergänzt), sv.selbst.t, sv.angeh.t (src/lang/sen-ui).

## Prüfvermerk (30.11.2026)

Unabhängige Prüfung (Fable). Amtliche Quellen abgerufen am 30.11.2026. Korrekturen stehen im selben Commit.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| `sux.g.grundrente`: Ausschluss „Zeiten mit Arbeitslosengeld“ stand nur noch im zugeklappten Hilfetext („Warum fragt die App das?“). Der Haken schaltet den Freibetrag frei und kann das Ergebnis auf „wahrscheinlich“ heben. | mittel | Sichtbar ergänzt: „(ohne Zeiten mit Arbeitslosengeld)“. Freiwillige Beiträge bleiben im Hilfetext. | § 76g Abs. 1, 2 SGB VI, gesetze-im-internet.de/sgb_6/__76g.html |
| Ergebnis, Lage „wahl“: Der Satz mit „Wichtig: … Antrag auf Grundsicherungsgeld …“ wäre zugeklappt worden, sichtbar stand „Lassen Sie beides prüfen“. In der Pflege-Variante heute nicht erreichbar (kein Kinderzuschlag in VAR_KARTEN), aber als Falle im Code. | niedrig (vorsorglich) | `varErgebnis`: bei Lage „wahl“ bleibt der Satz sichtbar, „Lassen Sie beides prüfen“ entfällt. | Code src/app.js (wegLageSatz, wegeHtml) |
| `sux.erg.ja` nur bei mindestens einer Karte „wahrscheinlich“: im Code richtig (`n.ja ? … : …`), sonst „Das könnte Ihnen zustehen“. Beträge auf den Karten tragen weiter „ca.“; „Erste Einschätzung, keine Rechtsberatung“ bleibt. | ok | keine | Code src/app.js (varErgebnis, kopfErgebnis) |
| `sux.g.unterhalt` „(an jemanden außer Haus)“ ist missverständlich. `sux.g.zweitEk` mit „z. B.“ (Abkürzung, schlecht beim Vorlesen). | niedrig | „… an jemanden, der woanders wohnt“; „zum Beispiel“ ausgeschrieben. | – |
| `sux.was.start` „ca. 3 Minuten“ für 15 Fragen mit Beträgen ist für die Zielgruppe zu knapp (Zusage). | niedrig | „etwa 5 Minuten“ in allen 13 Sprachen. Bleibt eine Schätzung ohne Messung. | – |
| Pflegegrad-Schritte: Kurzzeilen stimmen (Leistung ab Antragsmonat, Beratung 2 Wochen, Bescheid spätestens 25 Arbeitstage, 70 € je begonnene Woche, Widerspruch 1 Monat bleibt sichtbar). Langtexte unverändert zum Aufklappen. | ok | keine | § 18c Abs. 1, 5 SGB XI, gesetze-im-internet.de/sgb_11/__18c.html |
| Telefon-Karte: Nummer 030 340 60 66-02 ist das Bürgertelefon zur Pflegeversicherung. Es gibt allgemeine Auskunft, keine Prüfung des Einzelfalls; „hilft weiter“ ist vertretbar. Der Langtext zur Pflegeberatung steht unter „Mehr erfahren“. | ok | keine | bundesgesundheitsministerium.de/service/buergertelefon |
| Übersetzung, Bedeutung: fa, fa-AF, ps `sux.erg.wegBeide` hieß „Prüfen Sie beides“ statt „Lassen Sie beides prüfen“. ps, so `sux.erg.ja`/`wegVor` mit „vielleicht“ statt „wahrscheinlich“. tr `sux.k.was` ungrammatisch. ar `sux.k.kasse` falsches Genus. ps `sux.k.checkA` Wort unvollständig. | mittel | korrigiert | Deutsch als Vorlage |
| Übersetzung, Anrede: pl `sux.was.start` „Sprawdź“ (Du-Form), pl `sux.tel.bmg` „Zadzwoń“ (Du-Form, älterer Schlüssel). | mittel | unpersönlich bzw. „Proszę …“ | – |
| Übersetzung, Fachbegriffe uneinheitlich zu den vorhandenen Dateien: Grundsicherung (en „Basic income“, fr „Revenu de base“), Pflegegrad (fr „niveau“ statt „degré“), Wohngeld (tr, ro, uk, ps, so), Pflegegeld (fr, pl, ar, fa, uk), Schwerbehindertenausweis (fr, tr, pl, ro, so), Rundfunkbeitrag (ro, ru, uk, fa, so), Auszeit („Urlaub“ statt „Pause“ in 10 Sprachen), Bescheid/Widerspruch ohne deutsches Wort (ar, fa, fa-AF, ps), Pflegekasse (ro, ru, ar, ps), Bürgertelefon (ru, uk). | niedrig | angeglichen | src/lang/*.json, src/lang/senioren/, src/lang/sen-ux/ |
| Farbregel: `.sen-nr` mit festen Farbwerten (`#2f5288`, `#fff`). | niedrig | `var(--c-pflege)` und `var(--on-c)` | docs/FARBEN.md |
| Sicherheit: neues `innerHTML` nur mit festen Texten; Schalter „Langsam vorlesen“ speichert nur die Anzeige-Einstellung (wie src/vorlesen.js), keine persönlichen Daten. Keine neue Startkachel. | ok | keine | Code |

Offen (nicht in dieser Prüfung geändert):
- Die 13 im Deutschen gekürzten Schlüssel (Abschnitt 4, zweiter Punkt) sind in den Fremdsprachen noch lang. Inhaltlich richtig, aber nicht „einfach“.
- `eo.tipp` in fa, fa-AF und ps (Hauptdateien) sagt ebenfalls „prüfen Sie beides“ statt „lassen Sie beides prüfen“.
- ps und so haben gewollt keine Datei in src/lang/senioren/ (Fallback Deutsch): Die Langtexte von „Pflegegrad beantragen“ erscheinen dort auf Deutsch, nur die fünf Kurztitel sind übersetzt.
- Muttersprachliche Gegenlesung für ar, fa, fa-AF, ps und so steht aus.
