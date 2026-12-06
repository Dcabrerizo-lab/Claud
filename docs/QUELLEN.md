# Quellenverzeichnis – SoLo Sozialleistungslotse (Prüfstand 5.11.2026)

Jede Zahl und Regel der riskantesten Teile wurde von vier unabhängigen Prüfläufen gegen amtliche Quellen (gesetze-im-internet.de, Bundesagentur für Arbeit, BMG, ZBFS, Bayerische Staatsregierung) gelesen. Die vollständigen Tabellen mit Paragraph, URL, Wortzitat und Status stehen in `quellen/`:

| Bereich | Datei |
|---|---|
| Wohngeld (Tabellen, Freibeträge, Ausschlüsse) | quellen/wohngeld.md |
| Grundsicherung, Studierende/Azubis, BAföG-Werte | quellen/grundsicherung.md |
| Kindergeld bei Behinderung, Pauschbeträge, Pflege, EM-Rente, Blindengeld, Zuzahlung, Budget für Arbeit | quellen/kindergeld-behinderung.md |
| WBS Bayern, Rundfunkbeitrag | quellen/wbs-rundfunk.md |
| Geld und Schulden: Geldstrafe, Inkasso (§ 13a RDG), P-Konto-Bescheinigung (§ 903 ZPO), Schuldnerberatung | quellen/geld-schulden.md |

Status je Aussage: BELEGT (amtlicher Wortlaut gelesen) · NUR SEKUNDÄRQUELLE · NICHT BELEGBAR · ABWEICHUNG (korrigiert).

## Wegen der Prüfung korrigiert
- Wohngeld: Freibetrag nur nach § 17 WoGG (GdB 100, oder GdB ≥ 50 mit Pflegegrad); Ausschluss bei BAföG/BAB-Berechtigung (§ 20 Abs. 2 WoGG); Miete 0 → kein Wohngeld.
- WBS Bayern: Grenzen nach Art. 4 BayWoBindG (17.500 / 27.500 / +5.000 / +1.300 €); höhere Werte (Art. 11 BayWoFG) nur als „vielleicht, nur in Gebieten mit erhöhtem Wohnungsbedarf".
- Grundsicherung: Werkstatt-Beschäftigte gelten als voll erwerbsgemindert → Sozialamt (BA-Weisung § 8 SGB II Rz. 8.8–8.10a); Ausbildungstext auf die belegten Ausnahmen verengt.
- Blindengeld: Kürzung bei Pflegegrad 2 für Sehbehinderte 159,62 € (83,08 € ist der Restbetrag); Pflegegrad 3 bis 5 einheitlich 33 % des Pflegegeldes von Pflegegrad 3 = 197,67 € (Art. 4 Abs. 1 Satz 2 BayBlindG, ZBFS-Infoblatt 7/2026: 611,33 €; Abruf 21.11.2026).
- Rundfunkbeitrag, WBS: Hinweise auf weitere Befreiungsgründe, Härtefall-Voraussetzung, Pauschalabzüge.

## Bekannt offen (nicht oder nur sekundär belegt)
- Regelsatz Kinder pauschal 390 €; amtlich 357 € (0–5), 390 € (6–13), 471 € (14–17). Ergebnisse sind Näherungen.
- Wohngeld-Vermögensgrenze (Regelvermutung) und Mindestanteil-Heuristik; Brutto→Einkommen-Näherung.
- Altersgrenze 40 beim Studierenden-Ausschluss: Heuristik, im Gesetz nicht belegt.
- Betriebliche Azubis im Wohnheim/Internat (§ 7 Abs. 5 S. 2 SGB II): nur sekundär belegt, nicht modelliert.
- Verhinderungspflege „ab Pflegegrad 2": Wortlaut nicht abrufbar.
- Zuzahlung: Pflegegrad 3–5 als Chroniker-Kriterium nicht modelliert.
- Grundfreibetrag 12.348 € (Kindergeld bei Behinderung), Deckel Budget für Arbeit: nur sekundär.
- Wohngeldreform 1.1.2027 und Pflegereform (nur Entwürfe), Regelsatzanpassung 2027: noch nicht enthalten.
- Maschinelle Übersetzungen brauchen Prüfung durch Muttersprachler; keine Rechtsberatung.

## SoLo Pflege & Rente: Rechtstexte, Zweckbestimmung, Store (05.12.2026)

Alle Quellen abgerufen am 05.12.2026. Verwendet in `datenschutz-pflege*.html`, `src/variante/pflege.html` (Impressum und Kurzfassung), `docs/ZWECKBESTIMMUNG-PFLEGE.md`, `docs/STORE-PFLEGE.md`.

| Aussage | Quelle |
|---|---|
| Medizinprodukt nur bei medizinischem Zweck nach den Angaben des Herstellers; Zweckbestimmung auch aus Werbe- und Verkaufsmaterial | Verordnung (EU) 2017/745, Art. 2 Nr. 1 und Nr. 12, konsolidierte Fassung 10.01.2025, https://eur-lex.europa.eu/legal-content/DE/TXT/HTML/?uri=CELEX:02017R0745-20250110 |
| Software nur für nicht-medizinische Zwecke ist keine Medizinprodukte-Software; Anbindung an die Sozialversicherung zur Erstattung als Beispiel | MDCG 2019-11 rev. 1 (Juni 2025), Abschnitte 3.1 und 7, https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en?filename=mdcg_2019_11_en.pdf (Meldung der Kommission vom 17.06.2025) |
| Angaben im App-Store zählen zur Zweckbestimmung; „kein Medizinprodukt“ als Satz hilft nicht | BfArM, Orientierungshilfe „Medical Apps“, https://www.bfarm.de/EN/Medical-devices/_FAQ/Differentiation/MedicalApps/liste.html (Seite ohne Standdatum) |
| Entscheidung über den Status eines Produkts auf Antrag | § 6 Abs. 2 MPDG, https://www.gesetze-im-internet.de/mpdg/__6.html |
| Digitale Pflegeanwendung | § 40a SGB XI, https://www.gesetze-im-internet.de/sgb_11/__40a.html |
| Verbraucherzentralen und Wohlfahrtsverbände dürfen Rechtsdienstleistungen erbringen | § 8 Abs. 1 Nr. 4 und 5 RDG, https://www.gesetze-im-internet.de/rdg/__8.html |
| Android: Sprachausgabe unter Bedienungshilfen → Text-in-Sprache-Ausgabe, Sprachdaten installieren, Engine je nach Gerät | Google, Android-Hilfe „Sprachausgabe“, https://support.google.com/accessibility/android/answer/6006983?hl=de |
| Android: Eine Stimme kann eine Netzverbindung brauchen (`isNetworkConnectionRequired`) – darum „möglich“ | Android-Entwicklerdokumentation, `android.speech.tts.Voice`, https://developer.android.com/reference/android/speech/tts/Voice |
| Schriften lädt der Schriftanbieter der Google Play-Dienste und teilt sie zwischen Apps | https://developer.android.com/develop/ui/views/text-and-emoji/downloadable-fonts; Messung bei SoLo: `docs/PLAY-DATENSICHERHEIT.md` (Issue #275). Für die Pflege-App nicht eigens gemessen. |
| ML Kit: Diagnose- und Nutzungsdaten, keine Bilder, kein erkannter Text | Google, „ML Kit – Android data disclosure“, Stand 15.07.2026, https://developers.google.com/ml-kit/android-data-disclosure |
| GitHub hält das EU-US Data Privacy Framework ein | GitHub General Privacy Statement, Fassung vom 27.04.2026, https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement |
| Apple 4.3(a) (mehrere Bundle-IDs derselben App), 1.4.1, 5.1.1(ix) | Apple, App Review Guidelines, „Last Updated: October 16, 2026“, https://developer.apple.com/app-store/review/guidelines/ |
| Google Play: „Repetitive Content“; Kategorien; Erklärung zu Gesundheits-Apps | https://support.google.com/googleplay/android-developer/answer/9899034 · …/answer/9859673?hl=de · …/answer/14738291 |

Nicht belegt und darum nur „möglich“: ob und was eine Online-Stimme an ihren Anbieter sendet (je Gerät verschieden); ob iPhone-Stimmen immer auf dem Gerät arbeiten (keine Quelle abgerufen, darum keine Aussage); ob Apple und Google die App als Gesundheits-App einordnen.
