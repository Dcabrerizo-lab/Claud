# Somali und Dari: Entwurf zur Prüfung durch Muttersprachler (Stand 02.12.2026)

**Neue Entscheidung David (02.12.2026, ausdrücklich als Ausnahme):** Somali, Paschtu und Dari sind **komplett in der Start-Version** –
ohne muttersprachliche Prüfung, Prüfung vorgesehen (siehe `docs/UMFANG-START.md`). Die App zeigt bei diesen drei Sprachen den Hinweis
„Diese Übersetzung wurde noch nicht von Muttersprachlern geprüft. Im Zweifel gilt die deutsche Fassung.“ Die Änderungen unten hat Claude nach der
Sprachprüfung vom 02.12.2026 (`05-sprachen`) gemacht – **ohne Muttersprachler**. Bitte jeden Punkt bestätigen oder korrigieren.

## Somali (`so`)

| Begriff | vorher | jetzt (Entwurf) | Wo | Bitte prüfen |
|---|---|---|---|---|
| Unterhalt | „nafaqo“ (= Ernährung) | „masruuf“ (masruufka, Masruufku) | 26 Texte, u. a. Check-Fragen `sf.q.unterhalt`, `sf.q.uzBetrag`, `sf.q.betrag.unt`, `sf.q.uzAn`, Hilfen `sf.h.*`, Pfändung `pf.*`, Haushalt `hb.uh` | Ist „masruuf“ für Unterhalt (Kindes- und Ehegattenunterhalt) richtig und verständlich? |
| Unterhaltsvorschuss | „horumarinta nafaqada“, „nafaqada horudhaca ah“, „horumarinta masruufka“ | „masruufka ilmaha oo horay loo bixiyo“ (wie Leistungsname `n.uvg`) | `sf.h.uvgWechsel`, `sf.h.uvgPartner`, `unterh.kurz`, `t.kiz.knappKindEink`, `t.kiz.kindEinkNein`, Store-Beschreibung | – |
| Widerspruch / Einspruch (Rechtsbehelf) | „diidmo“ (heißt auch Ablehnung) | „racfaan“ (racfaanka, Racfaanku; männlich, Verben angepasst) | 34 Texte, u. a. `el.ks.*`, `fri.art.wid*`, `ant.*wid*`, `bp.*`, Mahnbescheid-Texte | Verbformen nach dem Wechsel weiblich → männlich (z. B. `fri.art.wid.t` „waa inuu … gaaraa“) |
| Ablehnung / Absage | „diidmo“ | bleibt „diidmo“ | `el.ks.tun.belege`, `wgmax.d.drueber`, `sux.briefe.kk.t`, `t.rundfunk.mehr` („go'aan diidmo ah“ = ablehnender Bescheid) | – |
| Einwände (Nebenkosten) | „12 bilood oo diidmo ah“ | „12 bilood oo aad ku soo gudbin karto cabasho (Einwände)“ | `az.p.nebenkosten.t` | Satz natürlich? |
| Frist | „waqti“ (= Zeit), „waqtiyada kama dambaysta ah“, gemischt mit „muddo“ | einheitlich „muddo“ (muddada, muddadu, Muddadan; Mehrzahl „muddooyinka“), Verben weiblich | 61 Texte, u. a. `fri.*`, `kb.*`, `kw.*`, `l.einsKurz`, Start-Name „Muddooyinka iyo codsiyada“ (`start/so.json` `nav.ordner`), Store-Beschreibung | Ist „muddooyinka“ als Name des Bereichs „Fristen & Anträge“ gut? „waqti dheeraad ah“ (mehr Zeit) in `fri.art.mit.t` bewusst „waqti“ |

Suchwörter (`src/lang/suche/woerter/so.json`) bleiben mit „nafaqo“ und „diidmo“, damit alte Wörter weiter gefunden werden.

## Dari (`fa-AF`)

| Begriff | vorher (Iran-Persisch) | jetzt (Entwurf) | Anzahl | Bitte prüfen |
|---|---|---|---|---|
| Rente | مستمری | معاش تقاعد (Altersrente), معاش یتیمی (Waisenrente), معاش بیوه‌گی (Witwenrente), معاش ازکارافتادگی (EM-Rente), تقاعد شرکتی (Betriebsrente), sonst تقاعد | ca. 30 | „معاش“ heißt in Dari auch Lohn – sind معاش یتیمی / بیوه‌گی / ازکارافتادگی eindeutig? |
| Kind | کودک / کودکان | طفل / اطفال (کودکستان bleibt) | 4 | – |
| Kita | مهدکودک | کودکستان | 2 | – |
| Auto | خودرو | موتر | 5 | – |
| Beratung | مشاوره | مشوره | 11 | – |
| Arbeitslosengeld | بیمه بیکاری | پول بیکاری (wie 7× schon) – nur wo das Geld gemeint ist (`pf.lohn.t`, `pf.netto.hint`, `sl.u.1`, `ra.so.3*`) | 6 | „بیمه بیکاری“ bleibt, wo die Versicherung gemeint ist (`t.alg1.minijob`, `t.alg1.selbst`, `sen.ang.alv*`) |
| Kindergeld / Kinderzuschlag | gemischt (فرزند / طفل / پول کودک) | einheitlich کمک‌هزینه طفل (Kindergeld), مکمل طفل (Kinderzuschlag) | 14 + Store | – |

**Festgelegt (02.12.2026, Entwurf):**

| Begriff | vorher | jetzt | Wo | Bitte prüfen |
|---|---|---|---|---|
| Bescheid (vom Amt) | gemischt: „فیصله“, „فیصله‌نامه“, „حکم“, „تصمیم‌نامه“, „تصمیم رسمی“ | einheitlich **„تصمیم رسمی (Bescheid)“** (wie schon in ca. 35 Texten, z. B. `foot.1`, `u.bescheide`); Rentenbescheid „تصمیم رسمی تقاعد (Rentenbescheid)“ | 13 Texte geändert: `eb.hinweis`, `ek.brutto.hint.rente`, `egArt.hint`, `briefe.familienkasse.t`, `ek.renteGeschaetzt`, `t.pausch.hilflos`, `sp.essen.4`, `sf.h.egArt`, `sf.h.brutto`, `sf.brauchst.1`, `bp.sa.zwischen`, `s.hlu.u1`, `t.rundfunk.hlu`; nach dem Merge von #226/#229 zusätzlich `el.art.kg`, `el.art.pflege`, `bp.mf.leer`, `bp.mf.t`, `bp.ua.sa.aufhebung`, `bp.ua.wg.aufhebung`, `sf.tipp.brutto.rente`, `sf.tipp.brutto.selbst`, `hilfe.faq.falsch.a` | Ist „تصمیم رسمی“ verständlich, oder ist „فیصله“ in Afghanistan üblicher? Dann überall „فیصله“ |
| Bescheid vom Gericht (Mahnbescheid, Vollstreckungsbescheid), Urteil | „حکم“ | bleibt **„حکم“** („حکم پرداخت“, „حکم اجرا“); Beschluss des Gerichts „فیصله محکمه“ | `bp.mb.*`, `sl.*`, `fri.art.mb*`, `cb.uzTitel` | – |
| Gericht | „دادگاه“ (Iran) und „محکمه“ gemischt | einheitlich **„محکمه“** | 35 Stellen (u. a. `schulden`, `fristen`, `antraege`, `schritte`) | – |
| Lohnabrechnung | „فیش حقوقی“ (Iran) | **„ورقهٔ معاش“** (wie schon `sf.h.brutto`) | 7 Stellen | – |
| Kinder (erwachsene, Unterhalt im Heim) | „فرزند“ | „اولاد“ (`pfl.pi.heim.2`) | 1 | – |

Pflege (`src/lang/pflege/fa-AF.json`, 421 Texte): vollständig, Dari-Formen (داکتر, شفاخانه, زینه, کتاره, چوکی, پتلون, بوت, لیلیه, تقاعد), höfliche Anrede;
gegen Iran-Persisch geprüft (keine مستمری, کودک, خودرو, مشاوره, بیمارستان). Etwa ein Drittel der Pflege-Texte (268 von 417) und etwa die Hälfte der übrigen
Dari-Texte sind wortgleich mit Farsi – bitte stichprobenartig prüfen, ob sie für Leser aus Afghanistan natürlich klingen. Weitere Kandidaten
(nicht geändert, Prüfer entscheiden): „درآمد“ (49×) neben „عاید“ (192×), „صورت‌حساب“ (Rechnung/Kontoauszug).

## Paschtu (`ps`)

- `home.brief`: „ما یو لیک ترلاسه کړی“ → „ما یو لیک ترلاسه کړی دی“ (Hilfsverb ergänzt).
- Store-Kurzbeschreibung: „د ادارو لیکونه پوه شئ“ → „د ادارو په لیکونو پوه شئ“ (پوهېدل braucht „په“).

## Pflege in Somali und Paschtu (02.12.2026, neu in der App)

Grundlage: Entwürfe `docs/entwuerfe/sprachen/pflege-wartet/so.json` und `ps.json` (404 Texte, übersetzt und unabhängig geprüft am 21.11.2026),
dazu 17 neue Texte (Pflege im Heim `pfl.pu.heim.*`, `pfl.pi.heim.*`, `pfl.pi.z.heim*`; „beide Arme und beide Beine“ `pfl.ui.bk.*`; Sonderregel Pflegegrad 5 `pfl.ui.erg.besonders*`; Dauer `pfl.ui.dauer`). Jetzt in
`src/lang/pflege/so.json` und `ps.json` (nur SoLo; SoLo Pflege & Rente zeigt Pflege auf so/ps weiter Deutsch). Alle 421 Texte von Claude per
Rückübersetzung ins Deutsche geprüft (Beträge, Fristen, Verneinungen, „wahrscheinlich/möglich“); Zahlen und Platzhalter automatisch gegen Deutsch geprüft.

| Sprache | Anrede | Begriffe | Korrekturen bei der Rückübersetzung |
|---|---|---|---|
| Somali | seriöses Du (`aad`) | Pflegegrad = „heerka daryeelka (Pflegegrad)“, Pflegekasse = „sanduuqa caymiska daryeelka (Pflegekasse)“, Pflegeheim = „xarunta daryeelka (Pflegeheim)“ (wie `t.hzp.heim`), brutto „oo aan la jarin“; kein „nafaqo“/„diidmo“/„waqti“ für Unterhalt/Widerspruch/Frist (kommen in Pflege nicht vor) | `pfl.ui.sogehts.3` „suurtagal“ (möglich) → „u badan tahay“ (wahrscheinlich); `pfl.text.2.6.1` Befehlsform → Nomen; `pfl.pu.geld.m0`, `pfl.pi.geld.1` Satz ohne Verb ergänzt; `pfl.pu.entl.pg1` „damit“ ergänzt; „Xisaabta“ → „Akoonka bangiga“ (einheitlich Konto) |
| Paschtu | höflich (تاسو/ستاسو, وکړئ) | Pflegegrad = „د پاملرنې درجه (Pflegegrad)“, Pflegekasse = „د پاملرنې بیمې صندوق (Pflegekasse)“, Pflegeheim = „د پاملرنې کور (Pflegeheim)“ (wie `t.hzp.heim`), Eigenanteil = „شخصي ونډه (Eigenanteil)“ | `pfl.pu.notruf.x` „können“ fehlte („باید وکولی شي“); `pfl.ui.erg.niedriger`, `pfl.pu.rente.m0` „ازموینه“ (Examen) → „کتنه/ګوري“ |

Bitte prüfen: Somali „curyaannimo sare oo laf-dhabarta ah“ (hohe Querschnittslähmung) und „miyir-beel joogto ah“ (Wachkoma); Paschtu „د ملا د تیر په لوړه برخه کې فلج“
und „دوامداره بې‌هوښي“; Somali „tuubo“ für Sonde; Paschtu „د نشتوالي پاملرنه“ für Verhinderungspflege.

## Prüfvermerk (02.12.2026, unabhängige Prüfung durch Claude Fable)

**Umfang:** Rückübersetzung ins Deutsche gegen `src/lang/pflege/de.json`: alle 421 Pflege-Texte Somali und alle 421 Paschtu (nicht nur Stichprobe);
`lang.ungeprueft` in allen 13 Sprachen; Dari-Begriffe (Bescheid, Gericht, Lohnabrechnung) in allen `fa-AF.json` gegen die deutschen Texte.
Zahlen und Platzhalter: automatisch gegen Deutsch (`test/test-sprachen-zahlen.js`); die deutschen Beträge selbst waren nicht Gegenstand.
**Diese Prüfung ersetzt keine muttersprachliche Prüfung.** Sie wurde ohne Muttersprachler gemacht.

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| ps `pfl.pu.dienst.m1`: „bis 40 %“ bezog sich auf den nicht genutzten Rest statt auf den Betrag | hoch (Betrag) | „د مبلغ تر 40 % پورې“ (40 % des Betrags) | `pflege/de.json` |
| ps `pfl.pi.dienst.h`: „ګډون“ heißt Teilnahme, nicht Kombination | mittel | „ګډ ډول (Kombination)“, dazu „(Sachleistung)“ | `pflege/de.json` |
| so `pfl.pi.heim.2`: „Carruurtu“ (Kinder, klingt nach Minderjährigen), „müssen“ fehlte | mittel | „Ubadka (carruurta qaangaarka ah) waa inay …“ (erwachsene Kinder müssen) | `pflege/de.json`, wie Dari „اولاد“ |
| so `pfl.text.6.4.1`: „xusuusinta“ = jemanden erinnern, gemeint ist „im Kopf behalten“ | mittel | „maskaxda ku haynta“ | `pflege/de.json` |
| so `pfl.ui.erg.tipp`: „intee le'eg“ = wie viel, gemeint „wie lange“ | gering | „muddo intee le'eg“ | `pflege/de.json` |
| so `pfl.pu.einl0`, `pfl.pu.h`: „mit/bei Pflegegrad“ fehlte (Satz unklar) | gering | „marka heer daryeel la haysto“ | `pflege/de.json` |
| so/ps `pfl.pu.geld.m0`: „das“ ohne Bezug (lesbar als „Pflegegeld jedes Vierteljahr“) | mittel | „die Beratung“ ausdrücklich genannt | `pflege/de.json` (`pfl.pu.geld.w`) |
| so/ps `pfl.ui.aktion.zurueck.titel`: „Leistungs-Check“ anders als in der übrigen App | gering | so „hubinta gargaarka“, ps „د مرستو ازموینه“ | `so.json`, `ps.json` |
| ps `pfl.text.3.3.0` (verhindern, dass …), `pfl.text.2.11.0` (Grammatik) | gering | „د دې مخه ونیسي چې“, „خبرې“ | `pflege/de.json` |
| ps `pf.weiter` (nicht Pflege): „وروسته“ = später statt „Weiter“ | mittel | „مخته“ (wie `el.vs.weiter`) | `ps.json` |
| Dari: „Bescheid“ nicht einheitlich: 5 Texte noch „تصمیم‌نامه“ | gering | „تصمیم رسمی (Bescheid)“ (`el.ks.keinWs`, `pu.pg.hint`, `hb.hw.mb.ae`, `hb.hw.mb.ae.d`, `sf.brauchst.4`), `sl.u.1` „تصمیم‌های رسمی (Bescheide)“ | Begriffsliste oben |
| Dari: Lohnabrechnung noch 7× „ورق معاش“ | gering | „ورقهٔ معاش“ / „ورقه‌های معاش“ | Begriffsliste oben |
| Dari: Mahnbescheid 2× „امر پرداخت“ statt „حکم پرداخت“; Urteil 2× „فیصله“ statt „حکم“ (`t.uvg.wechsel`, `gs.d.mahn.frist`) | mittel | vereinheitlicht nach Begriffsliste | Begriffsliste oben |
| Dari `bp.ua.sa.aufhebung`: „این حکم“ (= diese Regel) verwechselbar mit Gerichtsbescheid | gering | „این قاعده“ | – |

**Ohne Befund:** `lang.ungeprueft` (13 Sprachen, Sinn stimmt überall); Beträge, Fristen, Pflegegrad-Stufen und Punktgrenzen in so/ps;
„wahrscheinlich“ (so „u badan tahay“, ps „احتمالاً“) gegen „möglich“ (so „suurtagal“, ps „ممکن/کېدای شي“); Verneinungen; Anrede (so Du, ps höflich);
neue Texte `pfl.ui.bk.*`, `pfl.pu.heim.*`, `pfl.pi.heim.*` (bis auf oben), `pfl.pi.z.heim*`, `pfl.ui.dauer`, `pfl.ui.erg.besonders*`; محکمه (kein „دادگاه“ mehr).

**Offen (Muttersprachler entscheiden):**
- Dari: In etwa 40 Texten steht für „Bescheid“ nur „تصمیم“ oder „تصمیم (Bescheid)“ ohne „رسمی“ (vor allem `bp.*`, `ant.*`, `fri.*`). Kein Sinnfehler, aber nicht „einheitlich“.
- Dari: „دادستانی“ (Staatsanwaltschaft, 3×) ist Iran-Persisch; in Afghanistan üblich „څارنوالی / سارنوالی“. „رأی‌ها“ (Urteile, `sl.u.5`) neben „حکم“.
- Paschtu: „ژر مرسته“ für Frühförderung, „بل ←“ für „Weiter“, drei verschiedene Wörter für „Leistungs-Check“ (ازموینه, چک, کتنه) in `ps.json`.
- Die schon genannten Begriffe (Querschnittslähmung, Wachkoma, Sonde, Verhinderungspflege).

### Nachtrag zum Prüfvermerk (02.12.2026)

| Befund | Schwere | Korrektur | Quelle |
|---|---|---|---|
| `pfl.pu.geld.m0`: „geht das … jedes Vierteljahr“ ohne Bezug (lesbar als Pflegegeld) | mittel | Deutsch: „Bei Pflegegrad 4 und 5 kommt die Beratung auf Wunsch auch jedes Vierteljahr.“; Einfache Sprache und ar, en, fa, fa-AF, fr, pl, ro, ru, tr, uk angeglichen (so/ps schon in #233) | § 37 Abs. 3 SGB XI, gesetze-im-internet.de, Abruf 02.12.2026 (halbjährlich Pflicht ab Pflegegrad 2; Pflegegrad 4 und 5 können vierteljährlich) |
| Paschtu: „Leistungs-Check“ mit drei Wörtern (ازموینه, چک, کتنه) | gering | einheitlich „د مرستو چک“ (9 Texte) | `ps.json` (häufigste Form) |
| Dari: „Bescheid“ in 35 Texten nur „تصمیم“ | gering | „تصمیم رسمی“; Bußgeldbescheide „تصمیم‌های رسمی“, Beschlüsse über Geldstrafen „فیصله محکمه“ | Begriffsliste oben |
| Dari: „دادستانی“ (Iran-Persisch), 3× | gering | „څارنوالی (Staatsanwaltschaft)“ – bitte von Muttersprachlern bestätigen (auch „سارنوالی“ üblich) | – |

Bleibt „تصمیم“: wo die Entscheidung über den Widerspruch oder allgemein „Entscheidung“ gemeint ist; „حکم“ für Vollstreckungsbescheid.
