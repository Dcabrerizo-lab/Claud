# Form des Antrags je Leistung (Belege, Stand 25.12.2026)

Grundlage für `src/antrag-fertig.js` (Entscheidung David 25.12.2026): Wo SoLo kein amtliches Formular ausfüllt, werden Brief, „Angaben zum Antrag“ und Unterlagenliste zu einem Antrag zum Abgeben. Wer hier eine Stufe ändert, ändert sie auch dort (Test `test/test-antrag-fertig.js`).

Zweck: Grundlage für „fertiger Antrag aus Brief + Datenblatt“. Liste der Leistungen: docs/VORDRUCKE-LAENDER.md (origin/claude/vordrucke-mitliefern).
Methode: WebFetch am 25.12.2026 (Zusammenfassungen mit Kurzzitaten, teils Zwischenspeicher-Kopien ab 21.10.2026). gii = gesetze-im-internet.de. „nicht amtlicher Ort“ = amtlicher Text, aber fremde Seite.

**A** fertiger Antrag reicht in der Regel · **B** Antrag sichert den Anfang oder den Eingang, Formular kommt möglicherweise nach · **C** nicht als Antrag anbieten

## Allgemein
| Frage | Beleg |
|---|---|
| Formfrei? | Ja, soweit keine besondere Vorschrift eine Form verlangt: § 9 SGB X (gii) |
| Darf das Amt sein Formular verlangen? | „Vordrucke … sollen … benutzt werden“, Online-Formulare vorrangig: § 60 Abs. 2 SGB I (gii). „Soll“ heißt: Es darf darum bitten. Für die Wirksamkeit des Antrags ist das Formular danach nicht nötig |
| Darf das Amt den Antrag zurückweisen? | Die Annahme verweigern darf es nicht: § 20 Abs. 3 SGB X (gii). Es muss auf klare Anträge hinwirken und Fehlendes ergänzen lassen: § 16 Abs. 3 SGB I (gii) |
| Falsche Stelle? | Weiterleiten; es zählt der erste Eingang: § 16 Abs. 2 SGB I (gii) |
| Formular nicht nachgereicht? | Leistung kann versagt werden, aber nur, wenn die Aufklärung dadurch erheblich erschwert ist, und erst nach schriftlichem Hinweis und Frist: § 66 Abs. 1, 3 SGB I (gii) |
| „Schriftlich“ | Einfache E-Mail genügt dafür in der Regel nicht: § 36a Abs. 2 SGB I (gii). Deshalb immer ausdrucken und unterschreiben |
| Grenze | SGB I und X gelten nicht überall: AsylbLG nur mit Verweisen (§ 9 AsylbLG), Kindergeld nach Steuerrecht, Rundfunkbeitrag nach Staatsvertrag |

## Tabelle
| Leistung | 1. Form | 2. Sichert der formlose Antrag den Anfang? | 3. Eigenes Formular | Stufe |
|---|---|---|---|---|
| Grundsicherungsgeld | formlos: § 37 Abs. 1 SGB II; BA-Weisung § 37, Rz. 37.1 (15.05.2023) | ja, wirkt auf den Monatsersten: § 37 Abs. 2 | Jobcenter schickt den Antragsvordruck nach (Rz. 37.9) | B |
| Wohngeld (Miete, Lasten) | § 22 WoGG nennt keine Form. Formlos zur Fristwahrung zulässig, Unterschrift nicht zwingend: Schreiben an die Länder 14.07.2023, W I 4 – 72307/2#35, zu Nr. 22.12 WoGVwV (nicht amtlicher Ort: FragDenStaat) | ja, ab dem Ersten des Antragsmonats: § 25 Abs. 2 WoGG | ja; Bayern: eigene Vordrucke, BayMBl. 2022 Nr. 166 (richtet sich an die Behörden, gilt bis 28.02.2027) | B |
| Grundsicherung im Alter | Antrag nötig, § 44 Abs. 1 SGB XII nennt keine Form; BMAS-FAQ empfiehlt schriftlich | ja, wirkt auf den Monatsersten: § 44 Abs. 2 | meist Formular der Stadt oder des Kreises | B |
| Hilfe zum Lebensunterhalt | kein Antrag nötig; Kenntnis genügt: § 18 Abs. 1 SGB XII; BMAS-FAQ empfiehlt schriftlich | ja, ab Kenntnis (nicht ab Monatsersten) | wie oben | B |
| Asylbewerberleistungen | §§ 3, 4, 6: ab Kenntnis, § 18 SGB XII gilt entsprechend: § 6b AsylbLG. Eine Form fand ich nicht | ja, ab Kenntnis | örtliche Formulare; § 60 Abs. 2 SGB I gilt über § 9 Abs. 3 AsylbLG | B |
| Kindergeld (EStG) | elektronisch nach amtlichem Datensatz; Familienkasse kann verzichten, wenn schriftlich und eigenhändig unterschrieben: § 67 EStG. Vordruck nicht nötig, wenn alle Angaben wie im KG 1 und in der Anlage Kind da sind; Fax ja, einfache E-Mail und Scan nein: DA-KG 2025, V 5.1, V 5.2 (nicht amtlicher Ort: tacheles) | ja, Eingang zählt; Nachzahlung höchstens 6 Monate: § 70 Abs. 1 EStG | „kann verzichten“ = Ermessen, die Dienstanweisung lässt schriftliche Anträge zu | A, nur mit allen Angaben und Unterschrift |
| Kinderzuschlag | schriftlich: § 9 Abs. 1 BKGG | ja, ab Antragsmonat: § 6a Abs. 7 BKGG; Weisung 20.02.2026, E.1.2 | ja, Benutzen der Vordrucke ist Teil der Mitwirkung: Weisung E.4 Abs. 4 | B |
| Bildung und Teilhabe, Jobcenter | im Antrag auf Grundsicherungsgeld enthalten; nur Lernförderung gesondert: § 37 Abs. 1 SGB II | ja, wirkt auf den Monatsersten | Nachweise und örtliche Vordrucke | B |
| Bildung und Teilhabe, Wohngeld/Kinderzuschlag | § 9 Abs. 3 BKGG verlangt Antrag, dort ohne eigene Form | Monatsregel nicht gefunden; Verjährung 12 Monate: § 6b Abs. 2a BKGG | örtliche Formulare | B |
| Elterngeld | schriftlich, Monate angeben, Unterschrift auch der anderen berechtigten Person (Ausnahmen): § 7 BEEG; Richtlinien 07/2026, 7.1 bis 7.3 | ja, wenn unterschrieben im Original eingegangen; rückwirkend höchstens 3 Lebensmonate; nur benannte Monate werden bewilligt (7.1.2, 7.3) | Länder haben eigene Vordrucke; ob ein eigener Antrag ohne Vordruck genügt, steht dort nicht | B, nur mit Monaten und Unterschriften |
| Unterhaltsvorschuss | schriftlich: § 9 Abs. 1 UhVorschG; eigenhändig unterschrieben: Richtlinien (Stand 12.12.2025) 9.2 (nicht amtlicher Ort: tacheles) | ja, ab Monatsersten des Eingangs; bis zu 1 Monat zurück: § 4 UhVorschG, Richtlinien 9.1 | Vordruck „grundsätzlich“ benutzen: Richtlinien 9.2 | B |
| BAföG | schriftlich oder elektronisch: § 46 Abs. 1 BAföG; Name am Ende, auch per E-Mail: VwV 46.1.1a (nicht amtlicher Ort: bafoeg-rechner.de) | ja, frühestens ab Antragsmonat: § 15 Abs. 1 | **Pflicht für die Angaben:** „auf den Formblättern anzugeben“: § 46 Abs. 2 Satz 2 | B, aber nur der kurze Brief; das Datenblatt ersetzt die Formblätter nicht |
| Berufsausbildungsbeihilfe, Ausbildungsgeld | auf Antrag: § 323 Abs. 1 SGB III, keine Form gefunden; BA nennt den Online-Antrag | ja, vom Beginn des Antragsmonats: § 325 Abs. 1; auch nachträglich: § 324 Abs. 2 | ja | B |
| Arbeitslosengeld | gilt mit der Arbeitslosmeldung als beantragt: § 323 Abs. 1 SGB III. Meldung nur online im Fachportal oder persönlich: § 141 Abs. 1 | **nein, ein Brief ersetzt die Meldung nicht**; nicht rückwirkend: § 325 Abs. 2 | – | **C** |
| Schwerbehinderung | auf Antrag, § 152 Abs. 1 SGB IX nennt keine Form | GdB wird zum Zeitpunkt der Antragstellung festgestellt; Berlin: Verfahren beginnt mit Eingang | ja; Berlin: „Bitte nutzen Sie das Formular“ (service.berlin.de) | B |
| Wohnberechtigungsschein | auf Antrag: § 27 WoFG bzw. Landesrecht; Form je Land | keine Zahlung, daher kein Leistungsbeginn. Der Schein gilt nicht rückwirkend (Schluss, nicht belegt) | Brandenburg: amtlicher Vordruck „zu verwenden“ (Erlass WBS 2020); NRW: Muster, Abweichungen erlaubt (WNB); Bayern: Art. 14 BayWoFG nennt keine Form | B; **Brandenburg C** (Vordruck vorgeschrieben, ein Brief bringt keinen Vorteil; dass er unwirksam wäre, steht dort nicht) |
| Pflegegrad | formlos, auch mündlich: gesund.bund.de (Kopie 21.10.2026) | ja, ab Beginn des Antragsmonats: § 33 Abs. 1 SGB XI | Kasse schickt danach ihr Formular | B |
| Rundfunkbeitrag, Befreiung mit Bescheid | schriftlich mit Kopie des Bescheids; volljährige Mitbewohner nennen: § 4 Abs. 7 RBeitrStV | ja, bis 3 Jahre zurück: § 4 Abs. 4 | Beitragsservice verweist auf Online-Formular zum Ausdrucken und Unterschreiben; Papierformular bei der Gemeinde | B |
| Rundfunkbeitrag, Härtefall | „gesonderter Antrag“: § 4 Abs. 6; schriftlich: Abs. 7 | ja | kein Formular für zwei Fälle (docs/VORDRUCKE-LAENDER.md) | B (SoLo sagt nicht „fertig“: Dass der Beitragsservice ohne Formular entscheidet, ist nicht belegt) |

## Was SoLo dann sagt
- **A:** „Dein Antrag ist fertig. Unterschreib ihn und gib ihn ab. Die Familienkasse kann noch Unterlagen verlangen oder dich bitten, den Antrag online oder auf ihrem Formular zu stellen.“
- **B:** „Unterschreib diesen Antrag und gib ihn gleich ab. Dann zählt der Tag, an dem er ankommt. Möglicherweise schickt dir das Amt noch sein eigenes Formular. Füll es dann schnell aus, deine Angaben hast du hier schon. Heb einen Nachweis über die Abgabe auf.“
- **B, Wohnberechtigungsschein und Schwerbehinderung:** ersten Satz lassen, zweiten weglassen.
- **B, BAföG:** „Unterschreib diesen Brief und gib ihn noch in diesem Monat ab. BAföG gibt es frühestens ab dem Monat, in dem er beim Amt ankommt. Die Formblätter musst du noch abgeben.“ (§ 15 Abs. 1, § 46 BAföG, § 16 Abs. 2 SGB I)
- **C, Arbeitslosengeld:** „Hier hilft kein Brief. Melde dich online oder persönlich bei der Agentur für Arbeit arbeitslos, spätestens am ersten Tag ohne Arbeit.“
- **C, Wohnberechtigungsschein Brandenburg:** „Dafür gibt es ein festes Formular. Das Amt verlangt es.“ (SoLo füllt es aus.)
- **Satz im Antrag selbst (alle B):** „Brauchen Sie die Angaben auf Ihrem Formular, schicken Sie es mir bitte zu. Bitte bestätigen Sie mir den Eingang dieses Antrags.“

## Muss in jeden fertigen Antrag
Klarer Satz „Hiermit beantrage ich …“, Name, Geburtsdatum, Anschrift, Datum, eigenhändige Unterschrift (Unterhaltsvorschuss, Kindergeld, Elterngeld zwingend), das Datenblatt als Anlage genannt („Anlage: Angaben zum Antrag, … Seiten“), Liste der Nachweise. Offene Felder als „wird nachgereicht“ kennzeichnen, nie „nein“. Auf dem Datenblatt nicht mehr „zum Abschreiben“. Unterschrift unter das ganze Paket, nicht nur unter den Brief.
Kurzer Brief schon weg: „Meinen Antrag auf {Leistung} für {Kinder vom Druck} vom {Datum} halte ich aufrecht; er wird durch dieses Schreiben nicht ersetzt, und sein Eingangsdatum gilt weiter. Hier reiche ich die Angaben nach. Nur vorsorglich beantrage ich hiermit {Leistung} für {dieselben Kinder} ab dem frühestmöglichen Zeitpunkt.“ Neue Kinder bekommen einen eigenen Satz: „Für {neues Kind} beantrage ich hiermit {Leistung} ab dem frühestmöglichen Zeitpunkt.“ Namen stehen im ersten Satz nur, wenn der Brief eindeutig ist und für alle Kinder daraus noch beantragt wird. Sonst nennt er keine Namen, und der vorsorgliche Antrag gilt für alle Kinder. Die Antwort gilt je Leistung und Person, höchstens drei Monate; bei einem neuen Kind fragt SoLo neu. Nicht bei BAföG, dort ist der Antrag selbst der Brief.
Was SoLo über gedruckte kurze Briefe merkt (`vorab`), bleibt auf dem Gerät. Es geht nie mit der Weitergabe mit und löst dort keinen Hinweis „weggelassen“ aus (`src/akte-auszug.js`).
Wohnort geheim oder noch nicht beantwortet, nur beim Unterhaltsvorschuss (Entscheidung David 26.12.2026): keine Anschrift, Stelle ohne Ort, nur „Datum“ (Regel `src/ort-geheim.js`). Alle anderen Anträge nennen die Anschrift immer und fragen nicht danach.
Wohngeld im eigenen Haus heißt „Lastenzuschuss“.
Nicht hinein: Einwilligungen, Schweigepflicht-Entbindung, Steuer-ID beim Schwerbehinderten-Antrag. Sie stehen nur im Formular des Amts.

## Für die Fable-Rechtsprüfung
- Satz „Meinen Antrag … vom … halte ich aufrecht; er wird durch dieses Schreiben nicht ersetzt, und sein Eingangsdatum gilt weiter. … Nur vorsorglich beantrage ich hiermit …“ und eigener Satz für neue Kinder (seit 26.12.2026): Bleibt der frühere Antragstag damit sicher erhalten? Kann das Amt den vorsorglichen Antrag als Rücknahme oder als neuen Antrag mit späterem Beginn verstehen? Gilt je Leistung, besonders Unterhaltsvorschuss, Kinderzuschlag, Wohngeld, Leistungen nach dem SGB XII. Noch nicht rechtlich geprüft.

## Offen
- **Bewusst offen: Hauptantrag auf Grundsicherungsgeld ohne Formular.** SoLo füllt die bundesweiten Vordrucke der Bundesagentur aus; ohne Formular gibt es den kurzen Brief „Heute schon Bescheid geben“. Ein ganzes Angabenblatt wäre ein eigenes Paket: Der Antrag läuft nicht über die Fragen-Tabellen, und Namen und Reihenfolge der Angaben samt Anlagen je Person fehlen (Stand 26.12.2026).
- Wohngeld-Verwaltungsvorschrift Nr. 22.12 selbst nicht gelesen, nur das Schreiben dazu.
- Ob einzelne Ämter ein fremdes Datenblatt ohne Nachfrage annehmen: für keine Leistung außer Kindergeld belegt. Deshalb fast überall B.
- Bundesfinanzhof III R 38/21 (12.10.2023) ließ E-Mail ohne Unterschrift genügen, aber nur für Anträge bis 09.12.2020.
- Wohnberechtigungsschein: nur Brandenburg, NRW und Bayern gelesen, NRW-Fassung von 2010.
- Schwerbehinderung: keine amtliche Aussage zu formlosen Anträgen gefunden; Schluss aus § 9 SGB X und § 152 SGB IX.
- § 4 RBeitrStV in der Fassung ab 07.11.2020 gelesen.
- BA-Weisung zu § 37 SGB II trägt den Stand 15.05.2023, also vor der Umstellung auf Grundsicherungsgeld.
