# Start-Checkliste für David (was du vor dem Verkaufsstart selbst tun musst)

Stand: 03.12.2026. Für die Start-Version 1.11.0. Einfache Sprache, Schritt für Schritt. Keine Rechts- oder Steuerberatung: Wo „Anwalt“ oder
„Steuerberatung“ steht, bitte dort klären (Fragen in `docs/PRUEFUNG-ANWALT.md`).
Alle Links sind amtliche Seiten oder Hilfeseiten der Stores, mit Abrufdatum.

## Überblick

| Nr. | Aufgabe | Wann | Dauer | erledigt |
|---|---|---|---|---|
| 1 | Gewerbe anmelden (Markt Eckental) | spätestens **mit** dem Start, besser kurz davor | 30 Min. | ☐ |
| 2 | Fragebogen zur steuerlichen Erfassung (ELSTER) | spätestens 1 Monat nach Start | 1 Std. | ☐ |
| 3 | Nebentätigkeit beim Arbeitgeber anzeigen oder genehmigen lassen | **vor** dem Start | 15 Min. | ☐ |
| 4 | Händler-Angaben (EU-Gesetz über digitale Dienste, DSA) in beiden Stores | Google: bis **01.02.2027**; Apple: vor dem Start | je 20 Min. | ☐ |
| 5 | Ein Verkäufer für beide Stores klären (Apple-Konto von Natascha) | **vor** dem Start (Weichenstellung) | – | ☐ |
| 6 | GitHub: `main` schützen und Auto-Merge einschalten | sofort | 10 Min. | ☐ |
| 7 | GitHub: Repo öffentlich lassen, mit LICENSE, oder privat? | vor dem Start | 5 Min. | ☐ |
| 8 | Anwaltsprüfung (Nutzungsbedingungen, Brief-Funktion, Marke) | vor dem Store-Upload | 2–4 Std. Anwalt | ☐ |
| 9 | Play: Datensicherheit umstellen, Netzmitschnitt | nach Build 154 | 20 Min. | ☐ |

---

## 1. Gewerbe anmelden

Wer Apps dauerhaft gegen Geld verkauft, betreibt in der Regel ein Gewerbe. Die Anmeldung muss **spätestens mit Beginn** der Tätigkeit erfolgen (Gesetz: „gleichzeitig“; das BayernPortal sagt: vor Beginn). Am sichersten: kurz vor dem ersten Verkauf.

| Was | Angabe |
|---|---|
| Zuständig | Die Gemeinde, in der du die Tätigkeit ausübst: **Markt Eckental** (Gewerbeamt im Rathaus). Anschrift und Online-Weg zeigt das BayernPortal nach Eingabe deiner Postleitzahl. |
| Amtliche Seite | BayernPortal „Gewerbeanzeige; Gewerbeanmeldung“: https://www.bayernportal.de/dokumente/leistung/5777574439 (Stand der Seite 21.09.2026, abgerufen 03.12.2026) |
| Frist | BayernPortal: „Die Anzeige ist vor Beginn der gewerblichen Tätigkeit vorzunehmen.“ Gesetz (§ 14 Abs. 1 Gewerbeordnung): wer ein Gewerbe „anfängt, muss dies der zuständigen Behörde gleichzeitig anzeigen“. |
| Kosten | 25 bis 100 € (BayernPortal: Kostenverzeichnis zum Kostengesetz, Tarif-Nr. 5.III.5/2.) |
| Formular | „Gewerbeanmeldung nach § 14 GewO“ (PDF oder Ausfüllassistent auf der BayernPortal-Seite). Elektronisch ohne Unterschrift einreichbar (BayernPortal) oder auf Papier. |
| Rechtsgrundlage | § 14 GewO: https://www.gesetze-im-internet.de/gewo/__14.html |

**Vorlage für das Formular (Feld „Angemeldete Tätigkeit“):**

> Entwicklung und Vertrieb von Software (Apps) über App-Stores, Nebenerwerb.

Weitere Felder: Beginn (Datum), Nebenerwerb „Ja“, Zahl der Beschäftigten 0, Betriebsstätte = Wohnanschrift.
Die Gemeinde meldet die Anmeldung an das Finanzamt weiter. Trotzdem musst du Schritt 2 selbst machen.

*Unsicher:* Ob reines App-Entwickeln freiberuflich sein könnte (dann kein Gewerbe), beurteilen Gewerbeamt (Gewerberecht) und Finanzamt (Steuer) im Einzelfall. Beim Verkauf über Stores ist
die Gewerbeanmeldung der sichere Weg. Im Zweifel beim Gewerbeamt nachfragen.

## 2. Steuerliche Erfassung (ELSTER)

| Was | Angabe |
|---|---|
| Was | „Fragebogen zur steuerlichen Erfassung – Aufnahme einer gewerblichen, selbständigen (freiberuflichen) oder land- und forstwirtschaftlichen Tätigkeit (Einzelunternehmen)“ |
| Wo | Mein ELSTER: https://www.elster.de → Anmelden → „Formulare & Leistungen“ → „Alle Formulare“ → „Unternehmensgründung“ → „Fragebogen zur steuerlichen Erfassung“ → „Aufnahme einer gewerblichen … Tätigkeit (Einzelunternehmen)“ |
| Frist | **innerhalb eines Monats** nach Aufnahme der Tätigkeit, ohne Aufforderung (§ 138 Abs. 1b und Abs. 4 AO; Verwaltungsportal Bund/Bayern „Unternehmen oder selbstständige Tätigkeit; Anmeldung zur Steuer“, https://verwaltung.bund.de/leistungsverzeichnis/DE/leistung/99102019120000/herausgeber/BY-27325/region/090000000000, abgerufen 03.12.2026; § 138 AO: https://www.gesetze-im-internet.de/ao_1977/__138.html, abgerufen 03.12.2026) |
| Pflicht | elektronisch über ELSTER (Papier nur auf Antrag bei unbilliger Härte, § 138 Abs. 1b AO) |
| Ergebnis | eigene Steuernummer für das Gewerbe; die brauchen die Stores ggf. für die Steuerangaben |

**Wichtige Felder:**

| Feld | Vorschlag / Hinweis |
|---|---|
| Art der Tätigkeit | „Entwicklung und Vertrieb von Apps über App-Stores (Nebenerwerb)“ |
| Voraussichtlicher Umsatz / Gewinn | ehrliche Schätzung für das erste und zweite Jahr (von David einzutragen) |
| Kleinunternehmerregelung (§ 19 UStG) | möglich, wenn der Gesamtumsatz im Vorjahr 25.000 € nicht überschritten hat und im laufenden Jahr 100.000 € nicht überschreitet (§ 19 Abs. 1 UStG, Fassung seit 01.01.2025: https://www.gesetze-im-internet.de/ustg_1980/__19.html, abgerufen 03.12.2026). Es zählt der tatsächliche Umsatz, keine Schätzung mehr: Ab dem Umsatz, der die Grenze überschreitet, fällt Umsatzsteuer an. **Im Jahr der Gründung** gilt nach Auffassung der Finanzverwaltung die Grenze von 25.000 € schon für das laufende Jahr, ohne Hochrechnung (IHK Berlin „Kleinunternehmerregelung“ mit Verweis auf das Schreiben des Bundesfinanzministeriums vom 18.03.2025, https://www.ihk.de/berlin/Service-und-Beratung/recht_und_steuern/Steuern_und_Finanzen/kleinunternehmerregelung/, abgerufen 03.12.2026; die Seite des Ministeriums war nicht abrufbar). Welche Store-Umsätze zum Gesamtumsatz zählen: **mit Steuerberatung klären.** |
| Umsatzsteuer bei Store-Verkäufen | **Steuerberatung fragen.** Bei Google Play und App Store verkauft in vielen Ländern der Store selbst an die Kunden und führt dort die Umsatzsteuer ab; du rechnest mit Google bzw. Apple ab (oft mit Sitz in Irland). Wie das in deiner Erklärung erscheint (z. B. Umsatzsteuer-Identifikationsnummer, Zusammenfassende Meldung), bitte klären. |

## 3. Nebentätigkeit beim Arbeitgeber anzeigen

Viele Arbeitsverträge und Tarifverträge verlangen, dass du eine bezahlte Nebentätigkeit **vorher schriftlich anzeigst**.
Beispiel Tarifvertrag öffentlicher Dienst der Länder: „Nebentätigkeiten gegen Entgelt haben die Beschäftigten ihrem Arbeitgeber rechtzeitig vorher
schriftlich anzuzeigen“ (§ 3 Abs. 4 TV-L, amtlich veröffentlicht in Bayern: https://www.gesetze-bayern.de/Content/Document/TV_L-3, abgerufen 03.12.2026).
**Achtung, je nach Arbeitgeber gilt etwas anderes.** Der TV-L gilt nur, wenn dein Arbeitsvertrag auf ihn verweist (z. B. beim Freistaat). Bei kirchlichen und diakonischen Trägern gelten meist eigene Arbeitsvertragsrichtlinien, und die können strenger sein:
Nach den Arbeitsvertragsrichtlinien des Diakonischen Werkes Bayern (AVR-Bayern, § 5 Abs. 2) „bedarf“ eine bezahlte Nebenbeschäftigung „der schriftlichen Genehmigung durch den Dienstgeber“; eine Ablehnung muss schriftlich begründet werden
(Internetausgabe Stand 17.07.2026 auf diakonie-bayern.de, abgerufen 03.12.2026; die Datei ist seit 12/2026 dort nicht mehr abrufbar, geprüft 10.12.2026 – aktuelle Fassung beim Dienstgeber oder auf diakonie-bayern.de erfragen).
Dann reicht eine Anzeige nicht: **erst die schriftliche Genehmigung abwarten, dann starten.**
Welche Regel für dich gilt, steht im Arbeitsvertrag (dort ist der Tarifvertrag oder die Richtlinie genannt). Im Zweifel die Personalabteilung oder die Mitarbeitervertretung fragen.
**Bei mehreren Arbeitgebern: jedem einzeln anzeigen.**

**Mustervorlage (anpassen, ausdrucken, unterschreiben, Kopie behalten):**

> [Vorname Name]
> [Anschrift]
>
> An [Arbeitgeber, Personalabteilung]
> [Anschrift]
>
> [Ort], [Datum]
>
> **Anzeige einer Nebentätigkeit** [oder, wenn eine Genehmigung nötig ist: **Antrag auf Genehmigung einer Nebentätigkeit**]
>
> Sehr geehrte Damen und Herren,
>
> hiermit zeige ich gemäß [§ … meines Arbeitsvertrags / § 3 Abs. 4 TV-L] an, dass ich ab dem [Datum] folgende Nebentätigkeit gegen Entgelt ausübe:
> [oder: hiermit beantrage ich gemäß [§ 5 Abs. 2 AVR-Bayern / § … meines Arbeitsvertrags] die schriftliche Genehmigung, ab dem [Datum] folgende
> Nebentätigkeit gegen Entgelt auszuüben:]
>
> - Art: Entwicklung und Verkauf einer App („SoLo – Sozialleistungslotse“) über Google Play und den App Store, selbstständig im Nebenerwerb
> - Zeitlicher Umfang: durchschnittlich etwa [x] Stunden pro Woche, ausschließlich außerhalb meiner Arbeitszeit
> - Ort: zu Hause, mit eigenen Geräten
>
> Die Tätigkeit beeinträchtigt meine dienstlichen Pflichten nicht. Sie steht nicht im Wettbewerb zu meinem Arbeitgeber. Ich nutze dafür keine
> Arbeitsmittel, Daten oder Kenntnisse aus Einzelfällen meiner Arbeit. Die gesetzlichen Höchstarbeitszeiten halte ich ein.
>
> Ich bitte um eine kurze schriftliche Bestätigung des Eingangs [oder: um die schriftliche Genehmigung].
>
> Mit freundlichen Grüßen
> [Unterschrift]

## 4. Händler-Angaben nach dem EU-Gesetz über digitale Dienste (DSA)

Wer Apps gegen Geld verkauft, ist in der Regel „Händler“ (englisch „trader“). Dann zeigen beide Stores deine Kontaktdaten **öffentlich** in der EU.
Grundlage ist Artikel 30 der EU-Verordnung 2022/2065 („Nachverfolgbarkeit von Unternehmern“; Amtsblatt: https://eur-lex.europa.eu/eli/reg/2022/2065/oj?locale=de – am 03.12.2026 nicht automatisch abrufbar, Wortlaut dort bitte selbst oder durch den Anwalt ansehen, Frage C11).
Die Fristen unten sind Fristen von Google und Apple, keine gesetzlichen Fristen.

| | Google Play | Apple App Store |
|---|---|---|
| Wo eintragen | Play Console → Erklärung zum Händlerstatus („Trader status declaration“) | App Store Connect → **Business** → Reiter **Agreements** → Abschnitt **Compliance** → **Digital Services Act** → „Complete Compliance Requirements“ → „This is a trader account“ |
| Frist | bestehende Konten **bis 01.02.2027**, neue Konten sofort | vor der Veröffentlichung in der EU. Apple (Mitteilung vom 16.01.2025): Seit 17.02.2025 werden Apps ohne Händlerstatus aus dem App Store in der EU entfernt, bis der Status angegeben und geprüft ist (https://developer.apple.com/news/?id=einwn76m, abgerufen 03.12.2026) |
| Was öffentlich wird | bei persönlichen Konten: **Telefonnummer und Anschrift** („Be aware that your address will also be publicly displayed.“), Anzeige ab **01.03.2027** | **Anschrift oder Postfach, Telefonnummer, E-Mail** |
| Geschäftliche Anschrift statt Wohnanschrift? | Die Hilfeseite sagt dazu nichts. | Ja: „Address or P.O. Box“; für eine andere Anschrift (z. B. Postfach) einen Nachweis hochladen (Rechnung o. Ä.) |
| Prüfung | Google kann den Status prüfen; falsche Angaben → Sperre möglich. Frist versäumt → Updates können gesperrt und Apps weltweit entfernt werden | Telefon und E-Mail per Code; Dokument zu Name und Anschrift |
| Quelle (abgerufen 03.12.2026) | https://support.google.com/googleplay/android-developer/answer/17594752 | https://developer.apple.com/help/app-store-connect/manage-compliance-information/manage-european-union-digital-services-act-compliance-information |

**Optionen, damit nicht deine Privatnummer und Wohnanschrift im Store stehen:**

| Option | Kosten | Hinweis |
|---|---|---|
| Eigene Telefonnummer fürs Gewerbe (zweite SIM, eSIM oder Internet-Telefonnummer) | gering | sinnvoll für beide Stores |
| Postfach (Deutsche Post) | gering | Apple: erlaubt mit Nachweis. Google: unklar. **Impressum** braucht eine ladungsfähige Anschrift, ein Postfach reicht dort nach herrschender Meinung nicht (Anwalt, Frage C9) |
| Geschäftsadresse bei einem Anbieter („virtuelles Büro“) | mittel | muss tatsächlich erreichbar sein und Post annehmen; vorher Anwalt fragen |
| Nichts ändern | – | Wohnanschrift steht ohnehin schon im Impressum der App und der Website |

**Von David einzutragen:** Telefonnummer und E-Mail für die Stores (nicht ins Repo schreiben).

## 5. Ein Verkäufer für beide Stores (Apple-Konto von Natascha)

Heute: Google Play verkauft **David**, den App Store das Konto von **Natascha** (sie steht im iPhone-Impressum). Die Rechte am Code liegen bei David.
Apple verlangt, dass der Verkäufer die Rechte an der App hat (Richtlinie 5.2.1). Zwei Verkäufer heißt auch: zwei Gewerbe, zwei Steuererfassungen,
zwei Händler-Angaben, zwei Impressen.

| Option | Was passiert | Vorteil | Nachteil |
|---|---|---|---|
| **A. Natascha bleibt Verkäuferin bei Apple** + schriftliche Rechteeinräumung | Vertrag David → Natascha (Muster unten) | schnell, nichts umbauen | Natascha braucht selbst Gewerbe, Steuer, Händler-Angaben; zwei Verkäufer, Haftung und Gewährleistung getrennt |
| **B. David eröffnet ein eigenes Apple-Entwicklerkonto** und legt die App dort neu an | Neues Konto (Jahresgebühr Apple), neuer Eintrag in App Store Connect, neue Schlüssel für den Workflow „iOS zu TestFlight“ (`APPSTORE_*` in GitHub) | ein Verkäufer für alles, sauberste Lösung | 1–2 Wochen (Konto-Prüfung); die Bundle-ID `com.Sozialleistungslotse` ist evtl. im Konto von Natascha gebunden → evtl. neue ID nötig (Apple-Support fragen) |
| **C. Erst bei Natascha veröffentlichen, später an David übertragen** | App-Übertragung in App Store Connect | Bewertungen und Käufer bleiben | Apple: „The app must have at least one version that was released to the App Store.“ Bis dahin gilt A (Vertrag nötig). Quelle: https://developer.apple.com/help/app-store-connect/transfer-an-app/app-transfer-criteria (abgerufen 03.12.2026) |
| **D. GbR David + Natascha** als Verkäuferin in beiden Stores | Gesellschaftsvertrag, Organisationskonten mit D-U-N-S-Nummer | ein Verkäufer, beide beteiligt | viel Aufwand, Steuer und Haftung neu; Anwalt und Steuerberatung |

**Empfehlung zur Prüfung:** Ist die App bei Apple noch nie veröffentlicht worden, ist **B** am saubersten. Sonst **A** sofort (Vertrag), später **C**.
Das ist eine Weichenstellung: bitte entscheiden.

**Mustertext Rechteeinräumung (Option A; Entwurf, vom Anwalt prüfen lassen):**

*Vor der Unterschrift klären (Anwalt, Frage C10):* Der Code ist zu großen Teilen mit KI-Hilfe entstanden. Ob und wie weit daran Urheberrecht besteht,
ist rechtlich offen (das Gesetz schützt nur „persönliche geistige Schöpfungen“, § 2 Abs. 2 UrhG: https://www.gesetze-im-internet.de/urhg/__2.html).
Deshalb steht unten nicht „alle Rechte“, sondern „die daran bestehenden Rechte“. Auch wer intern für Mängel und Erstattungen einsteht, fehlt noch.

> **Vereinbarung über die Einräumung von Nutzungsrechten an der App „SoLo – Sozialleistungslotse“**
>
> zwischen David Cabrerizo, [Anschrift] („Rechteinhaber“) und Natascha Cabrerizo y Polo, [Anschrift] („Vertreiberin“)
>
> 1. Der Rechteinhaber hat die App „SoLo – Sozialleistungslotse“ einschließlich Programmcode, Texten und Grafiken (die „App“) entwickelt und ist
>    Inhaber der daran bestehenden Rechte. Ausgenommen sind Bestandteile Dritter (Bibliotheken, Schriften, amtliche Texte und Daten); für sie
>    gelten deren Lizenzen.
> 2. Er räumt der Vertreiberin das einfache, nicht übertragbare Recht ein, die App für iPhone und iPad unter ihrem Apple-Entwicklerkonto im App
>    Store anzubieten, zu verkaufen, zu aktualisieren und dafür die nötigen Vervielfältigungen vorzunehmen. Sie darf Apple und den Käufern die
>    Rechte weitergeben, die für den Vertrieb über den App Store und für die Nutzung der App nötig sind. Das Recht ist räumlich unbeschränkt und
>    gilt für die Dauer dieser Vereinbarung. Andere Rechte, insbesondere zur Bearbeitung oder zum Vertrieb über andere Kanäle, erhält sie nicht.
> 3. Der Rechteinhaber liefert die App und Aktualisierungen, auch die nach § 327f BGB erforderlichen. Er versichert, dass die App keine Rechte
>    Dritter verletzt, soweit ihm bekannt; fremde Bibliotheken sind mit ihren Lizenzen in der App genannt.
> 4. Einnahmen: [z. B. Die Vertreiberin zahlt die Erlöse aus dem App Store nach Abzug der Gebühren von Apple und der Steuern an den Rechteinhaber /
>    die Einnahmen stehen der Vertreiberin zu].
> 5. Die Vertreiberin nennt sich im Impressum und gegenüber Apple als Anbieterin; Kundenanfragen leitet sie an den Rechteinhaber weiter.
> 6. Die Vereinbarung kann von beiden mit einer Frist von [einem Monat] zum Monatsende schriftlich gekündigt werden. Nach dem Ende nimmt die
>    Vertreiberin die App aus dem Verkauf oder überträgt sie auf Wunsch des Rechteinhabers auf dessen Konto, sobald Apple das erlaubt.
> 7. Änderungen bedürfen der Schriftform.
>
> [Ort, Datum] – Unterschrift Rechteinhaber – Unterschrift Vertreiberin

## 6. GitHub: `main` schützen und Auto-Merge einschalten

Heute (geprüft 03.12.2026): `main` ist **nicht geschützt**, Auto-Merge ist **aus**. Die Regel in `CLAUDE.md` („nur PRs mit grünem Pflicht-Check“) braucht beides.

| Schritt | Klick |
|---|---|
| 1 | github.com → Repo **Dcabrerizo-lab/claud** → oben **Settings** (Zahnrad) |
| 2 | Links **General** → nach unten zu „Pull Requests“ → Haken bei **Allow auto-merge** (speichert sofort) |
| 3 | Links **Branches** → **Add classic branch protection rule** (oder „Add rule“) |
| 4 | „Branch name pattern“: `main` |
| 5 | Haken **Require a pull request before merging**. Darunter „Require approvals“ **aus** lassen (du arbeitest allein; sonst bleibt jeder PR hängen) |
| 6 | Haken **Require status checks to pass before merging** → ins Suchfeld `Tests` tippen → **Tests (Regeln, Oberfläche, Browser, App)** auswählen. Das ist der Pflicht-Check aus `.github/workflows/ci.yml` (Workflow „CI“, Job `test`). Er läuft bei jedem PR und meldet auch bei reinen Text-Änderungen „bestanden“. |
| 7 | „Require branches to be up to date before merging“ **aus** lassen (mehrere Sitzungen arbeiten parallel; sonst muss jeder PR neu laufen) |
| 8 | Haken **Do not allow force pushes** bleibt Standard (Force-Push verboten), **Allow deletions** aus |
| 9 | Unten **Create** bzw. **Save changes** |

Nicht als Pflicht auswählen: „iOS (Simulator-Build)“, „iOS Kompilierprüfung“ und „Schwere Tests“ (laufen nicht bei jedem PR; der PR bliebe sonst hängen).
Der Check-Name erscheint in der Suche erst, wenn er in den letzten Tagen einmal gelaufen ist (das ist der Fall).

## 7. Repo öffentlich, mit LICENSE oder privat?

Heute (geprüft 03.12.2026): Repo **öffentlich**, **keine** LICENSE-Datei. Die Website mit Datenschutzerklärung, Impressum und Nutzungsbedingungen
(`https://dcabrerizo-lab.github.io/Claud/…`) kommt aus diesem Repo (GitHub Pages, Ordner `docs/`). Diese Adressen stehen in der App und in beiden Stores.

| Option | Was gilt | Folgen |
|---|---|---|
| **A. Öffentlich, ohne LICENSE** (heute) | Ohne Lizenz darf niemand den Code nutzen, kopieren oder verkaufen („alle Rechte vorbehalten“); ansehen und auf GitHub „forken“ erlauben die GitHub-Bedingungen | Website läuft kostenlos weiter; Schutz von `main` kostenlos; Tests auf GitHub kostenlos. Aber: jeder kann Code, Regeln und Texte lesen; Nachbauten sind leichter (verboten, aber schwer zu verfolgen) |
| **B. Öffentlich, mit LICENSE „Alle Rechte vorbehalten“** | wie A, nur ausdrücklich | wie A; klarere Lage für Dritte. Empfohlener kleiner Schritt (Text siehe unten) |
| **C. Öffentlich mit freier Lizenz** (z. B. MIT) | jeder darf die App nachbauen und **verkaufen** | passt nicht zu einer Bezahl-App – nicht empfohlen |
| **D. Privat mit kostenlosem Konto (GitHub Free)** | Code nicht mehr sichtbar | **Die Website fällt weg**: GitHub Free bietet Pages nur für öffentliche Repos → Datenschutz-Links in App und Stores wären tot (vorher umziehen, z. B. eigenes kleines öffentliches Repo nur für die Website). **Schutz von `main` fällt weg** (bei Free nur für öffentliche Repos). Tests kosten Guthaben: Free enthält Rechenzeit im Wert von 12 US-$ im Monat, macOS-Minuten (iOS-Bau) sind etwa zehnmal so teuer wie Linux; öffentliche Repos sind mit Standard-Rechnern frei |
| **E. Privat mit GitHub Pro** | Code nicht sichtbar | Pages und Schutz von `main` gehen weiter; Rechenzeit im Wert von 18 US-$ im Monat enthalten; monatliche Gebühr. Die vielen Tests (CI, schwere Tests sonntags) würden das Guthaben voraussichtlich übersteigen → zusätzliche Kosten |

Quellen (abgerufen 03.12.2026): GitHub Docs „GitHub's plans“ (https://docs.github.com/en/get-started/learning-about-github/githubs-plans: Free = „GitHub Pages in public repositories“, „Protected branches“ für private Repos erst ab Pro/Team);
GitHub Docs „GitHub Actions billing“ (https://docs.github.com/en/billing/concepts/product-billing/github-actions: Free 12 US-$, Pro 18 US-$, Linux 0,006 US-$/Min., macOS 0,062 US-$/Min., Standard-Rechner in öffentlichen Repos frei).

**Vorschlag:** jetzt **B** (öffentlich mit „Alle Rechte vorbehalten“), später bei Bedarf Website in ein eigenes Repo umziehen und dann privat stellen.
Prüfung vorab: Im Repo liegen keine Schlüssel (`upload.jks`, Lizenz-Privatschlüssel) – das bleibt so.

**Text für eine Datei `LICENSE` (Option B; Entwurf):**

> Copyright (c) [Jahr des Beginns]–2026 David Cabrerizo. Alle Rechte vorbehalten.
>
> Dieser Quellcode ist nur zur Ansicht öffentlich. Ohne schriftliche Erlaubnis des Rechteinhabers ist es nicht gestattet, ihn ganz oder teilweise
> zu kopieren, zu verändern, zu verbreiten, zu veröffentlichen oder in eigene Produkte zu übernehmen. Unberührt bleiben die Rechte, die das Gesetz
> oder die Nutzungsbedingungen von GitHub jedem einräumen (Ansehen und „Fork“ auf GitHub). Ausgenommen sind die in der App unter
> „Impressum, Datenschutz, Lizenzen“ genannten Bibliotheken und Schriften Dritter sowie fremde Inhalte in diesem Repo (zum Beispiel gespeicherte
> amtliche Texte und Seiten von Behörden); für sie gelten ihre eigenen Lizenzen und Rechte.

(Claude legt die Datei an, sobald du „B“ sagst. Das Jahr des Beginns bitte prüfen. Die LICENSE schafft kein Recht, sie stellt nur klar: Wie weit
KI-erzeugter Code geschützt ist, ist offen – siehe Hinweis in Abschnitt 5, Anwalt fragen.)

## 8. Anwaltsprüfung

Unterlage: `docs/PRUEFUNG-ANWALT.md` (Fragen A1 … am Anfang, Dateiliste am Ende). Vor dem Store-Upload nötig, weil die App die
Nutzungsbedingungen schon verlinkt (Einstellungen → Über die App). Nach der Prüfung: Entwurfs-Kommentar in `docs/nutzungsbedingungen.html`
entfernen, Nutzungsbedingungen auf der Startseite und im Store verlinken.

## 9. Play: Datensicherheit und Netzmitschnitt

Anleitung: `docs/PLAY-DATENSICHERHEIT.md` (was ankreuzen, wann umstellen, Netzmitschnitt mit PCAPdroid in 8 Schritten).

---

## Was David noch eintragen oder entscheiden muss

| Was | Wo |
|---|---|
| Datum des Starts, geschätzter Umsatz/Gewinn | Gewerbeanmeldung, ELSTER-Fragebogen |
| Kleinunternehmer ja/nein | ELSTER-Fragebogen (ggf. Steuerberatung) |
| Name des Arbeitgebers, Vertragsparagraf, Stunden pro Woche | Nebentätigkeitsanzeige (Abschnitt 3) |
| Telefonnummer und E-Mail für die Händler-Angaben, ggf. Postfach | Play Console, App Store Connect (nicht ins Repo) |
| Verkäufer-Option A/B/C/D | Abschnitt 5 (Weichenstellung) |
| Anschriften und Erlösregel im Vertrag (Option A) | Mustertext Abschnitt 5 |
| Repo-Option A–E | Abschnitt 7 |
| Klicks in GitHub (Schutz, Auto-Merge) | Abschnitt 6 |
| Preis der App | Play Console, App Store Connect (`docs/STORE.md`) |
| Tester und Ansprechpartner der Lebenshilfe | `docs/TESTPHASE.md` |

---

## Prüfvermerk (03.12.2026)

Unabhängige Prüfung von Abschnitt 1–5 und 7 dieser Datei, von Abschnitt 4 der Nutzungsbedingungen (`docs/` und `site/nutzungsbedingungen.html`)
und des neuen Store-Satzes zur jährlichen Aktualisierung (`docs/STORE-START.md`, `docs/STORE-START-SPRACHEN.md`). Alle Quellen abgerufen am 03.12.2026.
Nicht geprüft: Abschnitt 6 (GitHub-Klicks) und die GitHub-Preise in Abschnitt 7.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| Nebentätigkeit: Nur der TV-L war genannt (Anzeige genügt). Bei diakonischen Trägern in Bayern ist eine **schriftliche Genehmigung** nötig; Anzeige allein reicht dort nicht. | hoch | Abschnitt 3 ergänzt (AVR-Bayern § 5 Abs. 2), Muster mit Variante „Antrag auf Genehmigung“, Überblick Zeile 3 | AVR-Bayern, Internetausgabe 17.07.2026, diakonie-bayern.de (Link in Abschnitt 3) |
| § 3 Abs. 4 TV-L (Wortlaut) | offen | Zitat nicht selbst bestätigt: gesetze-bayern.de war in dieser Prüfung nicht abrufbar (Abruf nicht freigegeben). Unverändert gelassen. | https://www.gesetze-bayern.de/Content/Document/TV_L-3 |
| Kleinunternehmer: „voraussichtlich 100.000 €“ ist altes Recht. Seit 2025 zählt der tatsächliche Umsatz; im Gründungsjahr gilt 25.000 € schon für das laufende Jahr. | hoch | Zeile neu gefasst, „mit Steuerberatung klären“ | § 19 Abs. 1 UStG (gesetze-im-internet.de); Gründungsjahr nur über IHK Berlin belegt, bundesfinanzministerium.de (Schreiben 18.03.2025) nicht abrufbar → mit Steuerberatung klären |
| Gewerbe: „vor Beginn“ stand als Gesetz da. § 14 GewO sagt „gleichzeitig“; „vor Beginn“ sagt das BayernPortal. | gering | Abschnitt 1 und Überblick getrennt dargestellt | § 14 Abs. 1 GewO; BayernPortal (Stand 21.09.2026) |
| Gewerbe: Gebühr 25 bis 100 €, Tarif-Nr. 5.III.5/2.; elektronisch ohne Unterschrift | bestätigt | „ohne Unterschrift“ nur auf den elektronischen Weg bezogen | BayernPortal (Stand 21.09.2026) |
| Steuerliche Erfassung: Frist 1 Monat, elektronisch, Papier nur bei unbilliger Härte | bestätigt | Absätze ergänzt (§ 138 Abs. 1b, Abs. 4 AO) | § 138 AO (gesetze-im-internet.de) |
| Google: Frist 01.02.2027, Anzeige ab 01.03.2027, Telefon und Anschrift bei persönlichen Konten, kein Hinweis zu anderer Anschrift | bestätigt | Folge bei Fristversäumnis ergänzt | Play-Console-Hilfe „Trader status declaration“ (Link in Abschnitt 4) |
| Apple: „2025 aus dem EU-Store genommen“ stand nicht auf der genannten Seite | mittel | Eigene Apple-Quelle mit Datum 17.02.2025 eingesetzt; Klickweg und Pflichtangaben bestätigt | developer.apple.com/news/?id=einwn76m; Apple-Hilfeseite (Link in Abschnitt 4) |
| DSA: Rechtsgrundlage fehlte | gering | Art. 30 Verordnung (EU) 2022/2065 genannt; Hinweis, dass die Fristen Store-Fristen sind | Wortlaut **nicht** selbst bestätigt (eur-lex.europa.eu nicht automatisch abrufbar) → offen, Anwalt C11 |
| Mustertext Rechteeinräumung: „Inhaber aller Rechte“ ist als Zusicherung zu stark (Bestandteile Dritter; Schutz von KI-erzeugtem Code offen). Weitergabe der Rechte an Apple und Käufer fehlte. | hoch | Ziffer 1 und 2 geändert, Hinweis vor dem Muster | § 2 Abs. 2 UrhG (gesetze-im-internet.de); Anwalt C10 |
| LICENSE-Vorschlag: Kopierverbot widersprach den GitHub-Bedingungen (Fork); fremde Inhalte im Repo (gespeicherte Behördenseiten unter `content/quellen/roh/`) waren nicht ausgenommen | mittel | Text ergänzt | GitHub-Bedingungen heute nicht abgerufen → Anwalt |
| Nutzungsbedingungen Abschnitt 4: Kern stimmt mit § 327f BGB überein. Abs. 2 Nr. 2 (fehlerhafte Installationsanleitung) fehlte; „sobald … veröffentlicht“ versprach sofortige Updates; Information über Updates (Abs. 1 Satz 1) fehlte | mittel | drei Sätze angepasst, in `docs/` und `site/` gleich | § 327f BGB (gesetze-im-internet.de) |
| Nutzungsbedingungen: „mindestens solange SoLo im Store angeboten wird“ und die jährliche Regelprüfung gehen über das gesetzliche Mindestmaß hinaus (freiwillige Zusage, gewollt) | Hinweis | belassen; Anwalt B6 soll Dauer und Umfang bestätigen | § 327f Abs. 1 Satz 3 Nr. 2 BGB |
| Store-Satz „… geprüft und per Update aktualisiert“: fa, fa-AF, ps, so sinngleich (Rückübersetzung: „Die Regeln werden jedes Jahr am Anfang des [Kalender-]Jahres geprüft und per App-Update erneuert“). Der Satz verspricht jedes Jahr ein Update; die Nutzungsbedingungen sagen „bei Bedarf“. | gering | Somali: Schreibweise „sannadka“ vereinheitlicht, Zeichenzahl angepasst. Unterschied zu „bei Bedarf“ belassen (Anwalt B6) | eigene Rückübersetzung, keine Muttersprachler-Prüfung |
