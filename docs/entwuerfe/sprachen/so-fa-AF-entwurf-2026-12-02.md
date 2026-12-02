# Somali und Dari: Entwurf zur Prüfung durch Muttersprachler (Stand 02.12.2026)

Beide Sprachen sind in der **Start-Version ausgeblendet** (`UMFAENGE.start.sprachenAus` in `scripts/build.js`, siehe `docs/UMFANG-START.md`),
bis Muttersprachler geprüft haben. Die volle Fassung und SoLo Pflege & Rente zeigen sie weiter. Die Änderungen unten hat Claude nach der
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

**Offen (nur mit Dari-Prüfer festlegen):** ein Wort für „Bescheid“ (`eb.hinweis` „فیصله“ ↔ `foot.1` „تصمیم رسمی“). Etwa die Hälfte der Dari-Texte
ist wortgleich mit Farsi – bitte stichprobenartig prüfen, ob sie für Leser aus Afghanistan natürlich klingen.

## Paschtu (`ps`, ebenfalls ausgeblendet)

- `home.brief`: „ما یو لیک ترلاسه کړی“ → „ما یو لیک ترلاسه کړی دی“ (Hilfsverb ergänzt).
- Store-Kurzbeschreibung: „د ادارو لیکونه پوه شئ“ → „د ادارو په لیکونو پوه شئ“ (پوهېدل braucht „په“).
- Weiter offen: 417 Pflege-Texte fehlen (Bereich Pflege auf Deutsch) – vor dem Freischalten übersetzen und prüfen lassen.
