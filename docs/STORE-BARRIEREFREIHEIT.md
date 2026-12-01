# Barrierefreiheit im Store (App Store und Google Play)

Stand: 01.12.2026 (Benchmark-Umsetzung, Paket „vorlesen“). Zum Eintragen durch David; nichts davon ist schon eingetragen.
Grundsatz: Nur angeben, was geprüft ist. Apple: Eine Funktion darf nur angekreuzt werden, wenn **alle üblichen Aufgaben** der App damit gehen (erster Start, Leistungs-Check, Ergebnis, Brief prüfen, Mein Ordner, Einstellungen).

## A) App Store: „Barrierefreiheits-Angaben“ (Accessibility Nutrition Labels)

Wo: App Store Connect → App → „App Accessibility“ → „Get Started“ → Gerät (iPhone, ggf. iPad) → „Yes“ → Funktionen ankreuzen → „Publish“. Geht erst, wenn die Version im Store live ist. Angaben je Gerät; der Anbieter haftet für Richtigkeit (App-Review-Richtlinie 2.3).

| Funktion (Apple) | Empfehlung | Beleg in SoLo | Vorher noch prüfen |
|---|---|---|---|
| **Dark Interface** (Dunkelmodus) | **Ja** | folgt dem System, dazu Wahl Hell/Dunkel in Einstellungen → Anzeige und Sprache; axe-core ohne Verstoß in Hell und Dunkel (`test/a11y.js`) | – |
| **Sufficient Contrast** (ausreichender Kontrast) | **Ja** | `tools/kontrast-pruefen.js` prüft die ganze Palette in Hell und Dunkel (Text ≥ 4,5:1, Symbole und Ränder ≥ 3:1), läuft in jedem Testlauf; axe „color-contrast“ 0 Verstöße | – |
| **Differentiate Without Color Alone** (nicht nur über Farbe) | **Ja** | Einstufung immer mit Zeichen und Wort (✓ wahrscheinlich, ~ möglich, ✕ unwahrscheinlich); Schalter zeigen „An/Aus“ als Text; Pflichtangaben und Fehler mit Text | – |
| **Reduced Motion** (weniger Bewegung) | **Ja** | kaum Bewegung; bei „Bewegung reduzieren“ keine Übergänge an Schaltern und Auswahlfeldern, kein weiches Scrollen (auch beim Vorlesen) | – |
| **Larger Text** (größere Schrift) | **Ja, nach Gerätetest** | iPhone übernimmt die Systemschrift (Dynamic Type, `-apple-system-body`); zusätzlich „Große Schrift“ in der App. Geprüft im Browser mit 200 % Systemschrift auf 320 px in allen 13 Sprachen (`test/e2e-klein.js`) | iPhone: Einstellungen → Bedienungshilfen → Anzeige & Textgröße → Größerer Text, größte Stufe; Start, Leistungs-Check, Ergebnis, Brief prüfen, Mein Ordner, Einstellungen durchgehen. Nichts überlappt, nichts abgeschnitten → ankreuzen |
| **VoiceOver** | **Noch nicht ankreuzen** | technisch gute Grundlage (Beschriftungen, Rollen, Überschriften, Statusmeldungen; axe 0 Verstöße), aber kein dokumentierter Test mit VoiceOver am Gerät | Gerätetest: alle üblichen Aufgaben nur mit VoiceOver (Wischen, Doppeltippen). Erst wenn alles geht, ankreuzen |
| **Voice Control** (Sprachsteuerung) | **Noch nicht ankreuzen** | Knöpfe sind beschriftet; der Lautsprecher-Knopf heißt „Text dieser Seite vorlesen“ bzw. „Diese Karte vorlesen“ | Gerätetest mit Sprachsteuerung („Tippe auf …“, Nummern einblenden) |
| **Captions** (Untertitel) | nicht ankreuzen | SoLo hat keine Videos | – |
| **Audio Descriptions** (Audiodeskription) | nicht ankreuzen | SoLo hat keine Videos | – |

Hinweis: Das neue **Vorlesen** in SoLo ist keine eigene Apple-Kategorie. Es steht in der Beschreibung (`docs/STORE-SPRACHEN.md`), immer mit dem Zusatz „wenn das Gerät eine Stimme für die Sprache hat“.

Quellen (abgerufen am 01.12.2026): Apple, „Overview of Accessibility Nutrition Labels“ (developer.apple.com/help/app-store-connect/manage-app-accessibility/overview-of-accessibility-nutrition-labels); „Manage Accessibility Nutrition Labels“ (…/manage-accessibility-nutrition-labels); „Larger Text evaluation criteria“ (…/larger-text-evaluation-criteria: mindestens 200 % oder die größte Systemstufe, eigene Schriftgrößen-Einstellung zulässig, Zoom zählt nicht); „Sufficient Contrast evaluation criteria“ (…/sufficient-contrast-evaluation-criteria: 4,5:1 Text, 3:1 Bedienelemente, Hell und Dunkel prüfen).

## B) Google Play

Google Play hat (Stand 01.12.2026) **kein eigenes Formular** für Barrierefreiheit im Store-Eintrag; die Play-Console-Hilfe nennt Barrierefreiheit nur bei der AccessibilityService-Schnittstelle, die SoLo nicht nutzt (keine Erklärung nötig). Deshalb:

| Wo | Was |
|---|---|
| Beschreibung | Absatz „Für alle gemacht“ (in allen 13 Sprachen in `docs/STORE-SPRACHEN.md`): Große Schrift, Hell- und Dunkelmodus, starke Kontraste, Vorlesen mit Gerätestimme, Einfache Sprache |
| Bildschirmfotos | optional ein Bild mit großer Schrift oder Dunkelmodus (`tools/store-bilder.js`), ohne Behördenlogos |
| Datensicherheit | unverändert: Vorlesen nutzt die Sprachausgabe des Geräts (Android TextToSpeech, iOS AVSpeechSynthesizer) über `@capacitor-community/text-to-speech`; SoLo sendet dabei nichts. Ob die eingestellte Sprach-Engine des Geräts (z. B. Google) selbst online Stimmen lädt, entscheidet das Gerät, nicht SoLo |

Quellen (abgerufen am 01.12.2026): Play-Console-Hilfe „Use of the AccessibilityService API“ (support.google.com/googleplay/android-developer/answer/10964491); Richtlinien-Übersicht vom 30.10.2025 (…/answer/16550159).

## C) Was SoLo selbst prüft (Grundlage für die Angaben)

| Prüfung | Datei | Läuft |
|---|---|---|
| axe-core, WCAG 2.2 AA + Best Practice, Hell und Dunkel, Tippflächen ≥ 44 px | `test/a11y.js` | CI (e2e) |
| 320 px, 13 Sprachen, „Große Schrift“, 200 % Systemschrift, RTL | `test/e2e-klein.js` | schwere Tests |
| Farbpalette Kontrast | `tools/kontrast-pruefen.js` | jeder Lauf |
| Vorlesen (Knopf, nur Sichtbares, Sprache, Tempo, Stopp, fehlende Stimme, SoLo-Einbau) | `test/test-vorlesen.js` | jeder Lauf |
