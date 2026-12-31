# Angaben-Abgleich: Passt der Antrag zu dem, was SoLo schon weiß?

Anlass: unabhängige Zweitprüfung vom 28.12.2026. Eine Rentnerin hatte 900 € Rente eingetragen, kreuzte aber „andere Leistung: nein“ an. Eine Mutter hatte Unterhaltsvorschuss beantragt, im Wohngeld stand „nein“. SoLo meldete beides nicht.

**Regel (Code: `src/leistungen-bekannt.js`, Test: `test/test-angaben-abgleich.js`)**

| Lage | Was SoLo tut |
|---|---|
| Frage leer, Angabe steht in einem anderen Antrag | „Schon angegeben bei …“, gilt erst nach dem Antippen |
| Antwort widerspricht einer bekannten Angabe | Die Frage kommt wieder. Bis zur Klärung steht die Antwort in keinem Vordruck, Blatt oder Brief |
| Beides steht in verschiedenen Anträgen | Antwort ändern oder „Meine Antwort hier stimmt“ |
| Beides steht sichtbar im selben Antrag | Nur ändern |
| Danach kommt eine neue Angabe dazu, oder auf der Karte steht jemand anderes | Wieder fragen |
| Eine bestätigte Angabe fällt weg | Nicht noch einmal fragen |
| Liste der Einnahmen (Wohngeld, Wohnberechtigungsschein): „Keine Einnahmen“ oder eine bekannte Einnahme fehlt | Fragen, in allen 16 Ländern |
| Geld für ein Kind unter 15 steht im Hauptantrag beim Elternteil, hier aber richtig beim Kind | Keine Rückfrage. Steht es nirgends, wird gefragt |
| Wer zählt bei „jemand von euch“? | Die Haushaltsregel des Antrags. Nicht verwandte Mitbewohner zählen nie |
| Mensch auf der Karte ungeklärt oder ein anderer | Nichts gilt als bekannt |

**„Bekommt“ und „beantragt“:** Beantragt ist nur, was laut Antwort schon beim Amt liegt, auch der abgeschickte Brief „Heute schon Bescheid geben“. Der Brief zählt höchstens drei Monate. „Abgelehnt“ geht vor „beantragt“, aber nur, wenn die Ablehnung im laufenden Monat angegeben oder bestätigt wurde. Danach kann ein neuer Antrag laufen.

## Eigene Anträge (Fund 28.12.2026, Liefer-Test „widerspruch“)
Grundsicherungsgeld war beantragt, im Wohngeldantrag stand „Geld vom Amt zum Leben: nein“, SoLo kreuzte still „nein“ an. **Ursache:** Der Abgleich kannte „beantragt“ nur aus Antworten in anderen Anträgen und aus dem abgeschickten kurzen Brief. Der Antrag selbst zählte nirgends. Diese Quellen kamen dazu:

| Quelle | Was SoLo daraus schließt | Leere Frage | „Nein“ steht da |
|---|---|---|---|
| „Meine Anträge“: abgeschickt oder Widerspruch, höchstens ein Jahr alt | beantragt | „Ja“ wird vorgeschlagen, mit Herkunft | fragt nach |
| „Meine Anträge“: bewilligt und noch nicht vorbei | bekommt | „Ja“ wird vorgeschlagen, mit Herkunft | fragt nach |
| „Meine Anträge“: Bescheid da, Ergebnis unbekannt | nichts Sicheres | nichts | fragt nach |
| „Meine Anträge“: abgelehnt, Bewilligung vorbei, nur vorgemerkt | nichts | nichts | nichts |
| Formular mit SoLo gespeichert, geteilt oder gedruckt, höchstens drei Monate alt | erstellt, vielleicht schon beim Amt | nichts | fragt nach: „Ist er schon beim Amt?“ |
| Kurzer Brief gedruckt, auch der zum Hauptantrag | erstellt | nichts | fragt nach |
| Check: „bekomme ich schon“ | bekommt, laut Check | nichts | fragt nach |
| Check: Pflegegrad, Behinderung, Erspartes über 0 Euro (28.12.2026, Laien-Test) | da, laut Check, für den ganzen Haushalt | nichts | fragt nach |

- **Reihenfolge egal:** erst beantragt und dann „nein“, oder erst „nein“ und dann beantragt. Bis zur Klärung bleibt die Antwort aus jedem Vordruck, Blatt und Brief. Ein schon erzeugtes Formular gilt als überholt.
- **Bestätigt** („Meine Antwort hier stimmt“) gilt, bis sich der Stand ändert: Wird der erstellte Antrag abgeschickt, fragt SoLo neu.
- **Für wen:** Grundsicherungsgeld und Asylbewerberleistungen gelten für die ganze Familie, also auch bei Partner und Kindern. Sozialhilfe: antragstellende Person, bei den Kindern wird gefragt. Unterhaltsvorschuss und Kindergeld: das Kind, für das der Antrag ist, und die antragstellende Person. BAföG und Berufsausbildungsbeihilfe: die Person in Ausbildung. Sonst die antragstellende Person.
- **Andere Person auf der Karte:** Formulare und Briefe der vorigen Person zählen nicht, der Check auch nicht. „Meine Anträge“ nennt keine Person: Dann fragt SoLo nur und schlägt nichts vor.

Neu erzeugen: `node test/test-angaben-abgleich.js --matrix`. Spalte „beantragt“ gilt für alle Wege: „Meine Anträge“, erzeugtes Formular, gedruckter Brief.

| Frage | beantragt oder erstellt | bewilligt | Check |
|---|---|---|---|
| wohngeld:leistungBY | Kinderzuschlag, Kinderzuschlag Kurzantrag, Unterhaltsvorschuss, BAföG, Berufsausbildungsbeihilfe, Rente | Kinderzuschlag, Kinderzuschlag Kurzantrag, Unterhaltsvorschuss, BAföG, Berufsausbildungsbeihilfe, Rente | Kinderzuschlag |
| wohngeld:transferBY | Grundsicherungsgeld, Weiterbewilligung, Grundsicherung im Alter, Hilfe zum Lebensunterhalt, Asylbewerberleistungen | Grundsicherungsgeld, Weiterbewilligung, Grundsicherung im Alter, Hilfe zum Lebensunterhalt, Asylbewerberleistungen | Grundsicherungsgeld, Sozialhilfe |
| wohngeld:transfer | Grundsicherungsgeld, Weiterbewilligung, Grundsicherung im Alter, Hilfe zum Lebensunterhalt, Asylbewerberleistungen | Grundsicherungsgeld, Weiterbewilligung, Grundsicherung im Alter, Hilfe zum Lebensunterhalt, Asylbewerberleistungen | Grundsicherungsgeld, Sozialhilfe |
| wohngeld:kindergeld | – | Kindergeld | Kindergeld |
| wohngeld:wohngeldVor12 | – | Wohngeld | Wohngeld |
| wbs:beantragt | Grundsicherungsgeld, Weiterbewilligung, Wohngeld, Kinderzuschlag, Kinderzuschlag Kurzantrag, Unterhaltsvorschuss, Grundsicherung im Alter, Hilfe zum Lebensunterhalt, Asylbewerberleistungen, BAföG, Berufsausbildungsbeihilfe, Kindergeld, Elterngeld, Arbeitslosengeld, Rente, Krankengeld, Mutterschaftsgeld, Pflegegrad, Landespflegegeld | – | – |
| sozialhilfe:leistungOffen | Grundsicherungsgeld, Weiterbewilligung, Wohngeld, Kinderzuschlag, Kinderzuschlag Kurzantrag, Unterhaltsvorschuss, Asylbewerberleistungen, BAföG, Berufsausbildungsbeihilfe, Kindergeld, Elterngeld, Arbeitslosengeld, Rente, Krankengeld, Mutterschaftsgeld, Pflegegrad, Landespflegegeld | – | – |
| sozialhilfe:sozialleistungen | – | Grundsicherungsgeld, Weiterbewilligung, Wohngeld, Grundsicherung im Alter, Hilfe zum Lebensunterhalt, Asylbewerberleistungen | Wohngeld, Grundsicherungsgeld, Sozialhilfe |
| sozialhilfe:sgb2oder12 | – | Grundsicherung im Alter, Hilfe zum Lebensunterhalt | Sozialhilfe |
| unterhaltsvorschuss:sozial | – | Grundsicherungsgeld, Weiterbewilligung, Grundsicherung im Alter, Hilfe zum Lebensunterhalt | Grundsicherungsgeld, Sozialhilfe |
| unterhaltsvorschuss:sozialB | Grundsicherungsgeld, Weiterbewilligung, Grundsicherung im Alter, Hilfe zum Lebensunterhalt | – | – |
| unterhaltsvorschuss:kindergeld | – | Kindergeld | – |
| bildung:sgb2 | Grundsicherungsgeld, Weiterbewilligung | Grundsicherungsgeld, Weiterbewilligung | Grundsicherungsgeld |
| bildung:sgb12 | Grundsicherung im Alter, Hilfe zum Lebensunterhalt | Grundsicherung im Alter, Hilfe zum Lebensunterhalt | Sozialhilfe |
| bildung:asylblg | Asylbewerberleistungen | Asylbewerberleistungen | – |
| bildung:wohngeld | Wohngeld | Wohngeld | Wohngeld |
| bildung:kiz | Kinderzuschlag, Kinderzuschlag Kurzantrag | Kinderzuschlag, Kinderzuschlag Kurzantrag | Kinderzuschlag |
| kinderzuschlag:laeuft | – | Kinderzuschlag, Kinderzuschlag Kurzantrag | Kinderzuschlag |
| arbeitslosengeld:leistungen | – | Berufsausbildungsbeihilfe, Krankengeld, Mutterschaftsgeld | – |
| asylbewerberleistungen:antraege | Grundsicherungsgeld, Weiterbewilligung, Wohngeld, Kinderzuschlag, Kinderzuschlag Kurzantrag, Unterhaltsvorschuss, Grundsicherung im Alter, Hilfe zum Lebensunterhalt, BAföG, Berufsausbildungsbeihilfe, Kindergeld, Elterngeld, Arbeitslosengeld, Rente, Krankengeld, Mutterschaftsgeld, Pflegegrad, Landespflegegeld | – | – |
| bafoeg:beantragt | Grundsicherungsgeld, Weiterbewilligung, Wohngeld, Kinderzuschlag, Kinderzuschlag Kurzantrag, Grundsicherung im Alter, Hilfe zum Lebensunterhalt, Asylbewerberleistungen, Elterngeld, Arbeitslosengeld, Rente, Krankengeld, Mutterschaftsgeld, Pflegegrad, Landespflegegeld | – | – |
| wohngeld:brutto | – | BAföG, Berufsausbildungsbeihilfe, Elterngeld, Arbeitslosengeld, Rente, Krankengeld, Mutterschaftsgeld | – |
| wbs:brutto | – | Grundsicherungsgeld, Weiterbewilligung, Grundsicherung im Alter, Hilfe zum Lebensunterhalt, BAföG, Berufsausbildungsbeihilfe, Elterngeld, Arbeitslosengeld, Rente, Krankengeld, Mutterschaftsgeld | Grundsicherungsgeld, Sozialhilfe |
| wbs:einnahmen | – | Grundsicherungsgeld, Weiterbewilligung, Grundsicherung im Alter, Hilfe zum Lebensunterhalt, BAföG, Berufsausbildungsbeihilfe, Elterngeld, Arbeitslosengeld, Rente, Krankengeld, Mutterschaftsgeld | Grundsicherungsgeld, Sozialhilfe |
| weiterbewilligung:einnahmen | – | Wohngeld, Kinderzuschlag, Kinderzuschlag Kurzantrag, Unterhaltsvorschuss, Grundsicherung im Alter, Hilfe zum Lebensunterhalt, BAföG, Berufsausbildungsbeihilfe, Kindergeld, Elterngeld, Arbeitslosengeld, Rente, Krankengeld | Wohngeld, Kinderzuschlag, Kindergeld, Sozialhilfe |
| kinderzuschlag:ein | – | Grundsicherungsgeld, Weiterbewilligung, Unterhaltsvorschuss, Grundsicherung im Alter, Hilfe zum Lebensunterhalt, Asylbewerberleistungen, Elterngeld, Arbeitslosengeld, Rente, Krankengeld | Grundsicherungsgeld, Sozialhilfe |
| sozialhilfe:geld:kinderzuschlag | – | Kinderzuschlag, Kinderzuschlag Kurzantrag | Kinderzuschlag |
| sozialhilfe:geld:uvg | – | Unterhaltsvorschuss | – |
| sozialhilfe:geld:bafoeg | – | BAföG | – |
| sozialhilfe:geld:wohngeld | – | Wohngeld | Wohngeld |
| sozialhilfe:geld:ggeld | – | Grundsicherungsgeld, Weiterbewilligung | Grundsicherungsgeld |
| sozialhilfe:geld:asylblg | – | Asylbewerberleistungen | – |
| sozialhilfe:geld:kindergeld | – | Kindergeld | Kindergeld |
| sozialhilfe:geld:elterngeld | – | Elterngeld | – |
| sozialhilfe:geld:mutterschaft | – | Mutterschaftsgeld | – |
| Hauptantrag Jobcenter: andere Leistung | alle außer Grundsicherungsgeld und Kindergeld | – | Karte „Im Check steht …“ |
| Anlage Unterhalt: Vorschuss beantragt | Unterhaltsvorschuss | Unterhaltsvorschuss | – |
| kinderzuschlag:uhVorschuss | Unterhaltsvorschuss | Unterhaltsvorschuss | – |

**Unterhalt nicht durchgesetzt (Wohngeld Bayern Nr. 18, Bundesmuster Nr. 17):** Ob ein Anspruch besteht, wenn der andere Elternteil nicht zahlen kann, entscheidet SoLo nicht. Es fragt nur nach. Offen für die Rechtsprüfung.

## Matrix
Erste Spalte: Antrag und Frage. Zweite Spalte: bekannte Angabe ← Antrag, aus dem sie kommt. `*` = gemeinsame Angaben der Akte, `°` = beantragt. Neu erzeugen: `node test/test-angaben-abgleich.js --matrix`.

| Frage | Bekannte Angaben |
|---|---|
| wohngeld:leistungBY | rente←*, rente←sozialhilfe, rente←arbeitslosengeld, rente°←ausweis, rente←wohngeld, kiz←*, kiz←kinderzuschlag, kiz°←bildung, kiz←sozialhilfe, uvg←*, uvg←unterhaltsvorschuss, uvg°←kinderzuschlag, uvg°←anlagen, uvg←sozialhilfe, bafoeg←*, bafoeg°←bafoeg, bafoeg←rundfunk, bab←*, bab←arbeitslosengeld, abg←*, uebergang←*, verletzten←arbeitslosengeld |
| wohngeld:transferBY | ggeld←sozialhilfe, ggeld°←bildung, ggeld←unterhaltsvorschuss, ggeld←rundfunk, ggeld←weiterbewilligung, sozialhilfe←*, sozialhilfe°←unterhaltsvorschuss, sozialhilfe←rundfunk, asylblg←*, asylblg←bildung |
| wohngeld:transfer | ggeld←sozialhilfe, ggeld°←bildung, ggeld←unterhaltsvorschuss, ggeld←rundfunk, ggeld←weiterbewilligung, sozialhilfe←*, sozialhilfe°←unterhaltsvorschuss, sozialhilfe←rundfunk, asylblg←*, asylblg←bildung |
| wohngeld:kindergeld | kindergeld←*, kindergeld←kindergeld |
| wohngeld:wohngeldVor12 | wohngeld←*, wohngeld←bildung |
| wohngeld:behinderungPflege | pflege←sozialhilfe, pflege←wbs, pflege←landespflegegeld, pflege←ausweis, behindert←wbs |
| wohngeld:unterhaltOffen | ohneUnterhalt←kinderzuschlag, ohneUnterhalt←unterhaltsvorschuss |
| wbs:beantragt | rente°←ausweis, kiz°←bildung, uvg°←kinderzuschlag, uvg°←anlagen, bafoeg°←bafoeg, ggeld°←bildung, sozialhilfe°←unterhaltsvorschuss, offen°←asylbewerberleistungen, offen°←sozialhilfe |
| wbs:pflege | pflege←sozialhilfe, pflege←landespflegegeld, pflege←ausweis |
| sozialhilfe:leistungOffen | rente°←ausweis, kiz°←bildung, uvg°←kinderzuschlag, uvg°←anlagen, bafoeg°←bafoeg, ggeld°←bildung, sozialhilfe°←unterhaltsvorschuss, offen°←asylbewerberleistungen |
| sozialhilfe:sozialleistungen | ggeld←unterhaltsvorschuss, ggeld←rundfunk, ggeld←weiterbewilligung, sozialhilfe←*, sozialhilfe←rundfunk, asylblg←*, asylblg←bildung, wohngeld←*, wohngeld←bildung |
| sozialhilfe:sgb2oder12 | ggeld←unterhaltsvorschuss, ggeld←rundfunk, ggeld←weiterbewilligung, sozialhilfe←*, sozialhilfe←rundfunk |
| sozialhilfe:pflegegrad | pflege←wbs, pflege←landespflegegeld, pflege←ausweis |
| unterhaltsvorschuss:sozial | ggeld←sozialhilfe, ggeld←rundfunk, ggeld←weiterbewilligung, sozialhilfe←*, sozialhilfe←rundfunk |
| unterhaltsvorschuss:sozialB | ggeld°←bildung |
| unterhaltsvorschuss:kindergeld | kindergeld←*, kindergeld←kindergeld |
| bildung:sgb2 | ggeld←sozialhilfe, ggeld←unterhaltsvorschuss, ggeld←rundfunk, ggeld←weiterbewilligung |
| bildung:sgb12 | sozialhilfe←*, sozialhilfe°←unterhaltsvorschuss, sozialhilfe←rundfunk |
| bildung:asylblg | asylblg←* |
| bildung:wohngeld | wohngeld←* |
| bildung:kiz | kiz←*, kiz←kinderzuschlag, kiz←sozialhilfe |
| kinderzuschlag:laeuft | kiz←*, kiz←sozialhilfe |
| kinderzuschlag:uhVorschuss | uvg←*, uvg←unterhaltsvorschuss, uvg°←anlagen, uvg←sozialhilfe |
| kizkurz:laeuft | kiz←*, kiz←kinderzuschlag, kiz←sozialhilfe |
| arbeitslosengeld:leistungen | bab←*, uebergang←*, krankengeld←* |
| asylbewerberleistungen:antraege | rente°←ausweis, kiz°←bildung, uvg°←kinderzuschlag, uvg°←anlagen, bafoeg°←bafoeg, ggeld°←bildung, sozialhilfe°←unterhaltsvorschuss, offen°←sozialhilfe |
| bafoeg:beantragt | rente°←ausweis, kiz°←bildung, uvg°←kinderzuschlag, uvg°←anlagen, ggeld°←bildung, sozialhilfe°←unterhaltsvorschuss, offen°←asylbewerberleistungen, offen°←sozialhilfe |
| anlagen:UH3_vorschuss | uvg←*, uvg←unterhaltsvorschuss, uvg←sozialhilfe |
| anlagen:UH3_vorschussAntrag | uvg°←kinderzuschlag |
| landespflegegeld:pflegegrad | pflege←sozialhilfe, pflege←wbs, pflege←ausweis |
| pflegegrad:art | pflege←sozialhilfe, pflege←wbs, pflege←landespflegegeld, pflege←ausweis |
| sozialhilfe:pflegebeduerftig | pflege←wbs, pflege←landespflegegeld, pflege←ausweis |
| sozialhilfe:behindert | behindert←wbs, behinderung←* |
| wbs:schwerbehindert | behindert←sozialhilfe |
| wohngeld:vermoegenBY | vermoegen←*, vermoegen←sozialhilfe, vermoegen←asylbewerberleistungen |
| wbs:vermoegenRP | vermoegen←*, vermoegen←sozialhilfe, vermoegen←asylbewerberleistungen |
| asylbewerberleistungen:verDe | vermoegen←*, vermoegen←sozialhilfe |
| sozialhilfe:alle:konten (jede Art Vermögen verneint) | vermoegen←*, vermoegen←asylbewerberleistungen |
| ausweis:pflege | pflege←sozialhilfe, pflege←wbs, pflege←landespflegegeld |
| wohngeld:brutto | rente←*, rente←sozialhilfe, rente←arbeitslosengeld, rente←wohngeld, alg←*, krankengeld←*, elterngeld←*, mutterschaft←arbeitslosengeld, unterhalt←*, uvg←*, uvg←unterhaltsvorschuss, uvg←sozialhilfe, uebergang←*, verletzten←arbeitslosengeld, bafoeg←*, bafoeg←rundfunk, bab←*, bab←arbeitslosengeld, abg←* |
| wbs:brutto | rente←*, rente←sozialhilfe, rente←arbeitslosengeld, rente←wohngeld, alg←*, krankengeld←*, elterngeld←*, mutterschaft←arbeitslosengeld, unterhalt←*, uvg←*, uvg←unterhaltsvorschuss, uvg←sozialhilfe, uebergang←*, verletzten←arbeitslosengeld, bafoeg←*, bafoeg←rundfunk, bab←*, bab←arbeitslosengeld, abg←*, ggeld←sozialhilfe, ggeld←unterhaltsvorschuss, ggeld←rundfunk, ggeld←weiterbewilligung, sozialhilfe←*, sozialhilfe←rundfunk |
| wbs:einnahmen | rente←*, rente←sozialhilfe, rente←arbeitslosengeld, rente←wohngeld, alg←*, krankengeld←*, elterngeld←*, mutterschaft←arbeitslosengeld, unterhalt←*, uvg←*, uvg←unterhaltsvorschuss, uvg←sozialhilfe, uebergang←*, verletzten←arbeitslosengeld, bafoeg←*, bafoeg←rundfunk, bab←*, bab←arbeitslosengeld, abg←*, ggeld←sozialhilfe, ggeld←unterhaltsvorschuss, ggeld←rundfunk, ggeld←weiterbewilligung, sozialhilfe←*, sozialhilfe←rundfunk |
| weiterbewilligung:einnahmen | rente←*, rente←sozialhilfe, rente←arbeitslosengeld, rente←wohngeld, kiz←*, kiz←kinderzuschlag, kiz←sozialhilfe, uvg←*, uvg←unterhaltsvorschuss, uvg←sozialhilfe, bafoeg←*, bafoeg←rundfunk, bab←*, bab←arbeitslosengeld, wohngeld←*, wohngeld←bildung, sozialhilfe←*, sozialhilfe←rundfunk, kindergeld←*, kindergeld←kindergeld, alg←*, krankengeld←*, elterngeld←*, unterhalt←* |
| kinderzuschlag:ein | ggeld←sozialhilfe, ggeld←unterhaltsvorschuss, ggeld←rundfunk, ggeld←weiterbewilligung, sozialhilfe←*, sozialhilfe←rundfunk, asylblg←*, asylblg←bildung, alg←*, krankengeld←*, rente←*, rente←sozialhilfe, rente←arbeitslosengeld, rente←wohngeld, elterngeld←*, unterhalt←*, uvg←*, uvg←unterhaltsvorschuss, uvg←sozialhilfe |
| beratungshilfe:ein | kindergeld←*, kindergeld←kindergeld, kiz←*, kiz←kinderzuschlag, kiz←sozialhilfe, wohngeld←*, wohngeld←bildung, unterhalt←*, rente←*, rente←sozialhilfe, rente←arbeitslosengeld, rente←wohngeld, alg←*, ggeld←sozialhilfe, ggeld←unterhaltsvorschuss, ggeld←rundfunk, ggeld←weiterbewilligung, krankengeld←*, elterngeld←* |
| prozesskostenhilfe:ein | kindergeld←*, kindergeld←kindergeld, kiz←*, kiz←kinderzuschlag, kiz←sozialhilfe, wohngeld←*, wohngeld←bildung, unterhalt←*, rente←*, rente←sozialhilfe, rente←arbeitslosengeld, rente←wohngeld, alg←*, ggeld←sozialhilfe, ggeld←unterhaltsvorschuss, ggeld←rundfunk, ggeld←weiterbewilligung, krankengeld←*, elterngeld←* |
| sozialhilfe:geld:kinderzuschlag | kiz←*, kiz←kinderzuschlag |
| sozialhilfe:geld:uvg | uvg←*, uvg←unterhaltsvorschuss |
| sozialhilfe:geld:bafoeg | bafoeg←*, bafoeg←rundfunk |
| sozialhilfe:geld:uebergangsgeld | uebergang←* |
| sozialhilfe:geld:wohngeld | wohngeld←*, wohngeld←bildung |
| sozialhilfe:geld:ggeld | ggeld←unterhaltsvorschuss, ggeld←rundfunk, ggeld←weiterbewilligung |
| sozialhilfe:geld:asylblg | asylblg←*, asylblg←bildung |
| sozialhilfe:geld:kindergeld | kindergeld←*, kindergeld←kindergeld |
| sozialhilfe:geld:elterngeld | elterngeld←* |
| sozialhilfe:geld:mutterschaft | mutterschaft←arbeitslosengeld |
| sozialhilfe:geld:unterhalt | unterhalt←* |
| Hauptantrag Jobcenter: Einnahmen, Kindergeld, Asylbewerberleistungen, letzte 3 Jahre, andere Leistung | alle Angaben aus den anderen Anträgen |

## Bewusst nicht dabei
| Frage | Grund |
|---|---|
| Rundfunkbeitrag: welcher Bescheid | Die Person wählt den Bescheid, den sie beilegt. Kein „nein“ möglich |
| Elterngeld: Leistungen im Lebensmonat | Meint einen anderen Zeitraum als „jetzt“ |
| Änderung beim Jobcenter | Fragt nur nach dem, was sich ändert |
| Hauptantrag: Angaben aus dem Check | Dafür gibt es schon die Karte „Im Check steht …“ (`src/akte-check.js`) |
| Hauptantrag: Leistung, die erst beantragt werden soll | Der Vordruck fragt auch nach der Absicht. SoLo schlägt nur vor, was beim Amt liegt |
| Bundesmuster Wohngeld: Pflegegrad als Wert | Bleibt von Hand; nur Bayern Nr. 19 hat dafür eigene Spalten |
| Elterngeld, Kindergeld, Rundfunkbeitrag, Ausweis: Rückfrage zu eigenen Anträgen | Diese Anträge haben keine Ja/Nein-Frage nach anderen laufenden Leistungen |
| Kindergeld im Check, mehrere Kinder | Der Check sagt nicht, für welches Kind |
| BAföG eines studierenden Kindes und Anträge der Mutter | Die Frage meint die Person in Ausbildung |
