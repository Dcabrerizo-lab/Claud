// Brief einlesen: erkennt aus dem Text eines Briefs (Foto mit Texterkennung, PDF oder eingefügt), von wem er ist und was er ist,
// und liest die Beträge für die Prüfung aus. Nichts davon ist sicher: die App markiert jeden erkannten Wert zum Vergleichen.
// Ergebnis von lies(): { art, titel, sicher, datum, felder: { <Feld-ID der Prüfung>: Wert }, posten: [...], text }
const BriefLesen = (function () {
  'use strict';

  // Heutiger Tag nach der Uhr des Geräts (toISOString nähme die Weltzeit: nachts zwischen 0 und 1 bzw. 2 Uhr wäre es der Vortag). Test [p4-datum]
  const heuteOrt = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  // Arten mit Stichwörtern (Gewicht). Gewinner = höchste Summe; unter 3 Punkten gilt die Art als unbekannt.
  const MIT_PARA = /§§?\s*6[06](?:\s*Abs\.?\s*\d)?(?:\s*(?:,|und|u\.)\s*(?:§\s*)?6[06](?:\s*Abs\.?\s*\d)?)?\s*(?:SGB\s*[I1l](?![IVXl1])|Erste[sn]?\s+Buch)/i;
  const ARTEN = {
    pk: { titel: 'Pflegegutachten oder Bescheid der Pflegekasse', w: [[/Gutachten zur Feststellung der Pflegebedürftigkeit/i, 6], [/Med[il1]zinische[rn]? Dienst/i, 3], [/Leistungen der Pflegeversicherung/i, 2], [/Pflegegrad/i, 2], [/Modul\s*[1-6]|Selbstversorgung|Mobilität/i, 2], [/Pflegekasse/i, 2], [/SGB XI\b/i, 2]] },
    vm: { titel: 'Nebenkostenabrechnung', w: [[/Betriebskostenabrechnung|Nebenkostenabrechnung|Heiz- und Betriebskosten/i, 6], [/Abrechnungszeitraum/i, 2], [/Vorauszahlung/i, 2], [/Umlageschlüssel|Verteilerschlüssel|Wohnfläche/i, 2], [/Grundsteuer|Müllabfuhr|Hausmeister/i, 2]] },
    jc: { titel: 'Bescheid vom Jobcenter (Grundsicherungsgeld)', w: [[/Jobcenter/i, 4], [/Grundsicherungsgeld|Bürgergeld/i, 4], [/SGB II\b|Zweite[sn]? Buch/i, 3], [/Bedarfsgemeinschaft/i, 3], [/Regelbedarf/i, 1]] },
    sa: { titel: 'Bescheid vom Sozialamt (Grundsicherung im Alter)', w: [[/Grundsicherung im Alter/i, 6], [/Sozialamt|Amt für Soziales|Sozialhilfe/i, 3], [/SGB XII\b|Zwölfte[sn]? Buch/i, 3], [/Erwerbsminderung/i, 2]] },
    wg: { titel: 'Wohngeldbescheid', w: [[/Wohngeldbescheid|Bewilligung von Wohngeld|Wohngeld in Höhe/i, 6], [/Wohngeldbehörde|Wohngeldstelle/i, 4], [/WoGG|Wohngeldgesetz/i, 3], [/Wohngeld/i, 1]] },
    fk: { titel: 'Bescheid der Familienkasse (Kinderzuschlag)', w: [[/Kinderzuschlag/i, 5], [/Familienkasse/i, 3], [/BKGG|Bundeskindergeldgesetz/i, 3]] },
    // Kindergeld (Prüfung Schulden 24.11.2026): Steuerrecht, Rechtsbehelf Einspruch (§§ 347, 355 AO), kein Kinderzuschlag-Prüfer
    kg: { titel: 'Bescheid der Familienkasse (Kindergeld)', w: [[/Kindergeld/i, 3], [/§\s*(?:62|63|66|67|68|70)\b[^\n]{0,20}EStG\b|Einkommensteuergesetz/i, 2], [/Einspruch/i, 3], [/Familienkasse/i, 1]] },
    anh: { titel: 'Anhörung', w: [[/Anh[öôõóò]rung/i, 5], [/[§şŞ]\s*24\s*(?:SGB X\b|Zehnte[sn]? Buch)/i, 4], [/Gelegenheit, sich (?:zu|dazu|bis[^.\n]{0,70}) zu äußern|Gelegenheit, sich bis\b|Stellungnahme/i, 2],
      // Überschrift nicht gelesen (Schatten, Generator-Testsatz 07.12.2026): Absicht einer belastenden Entscheidung und „Äußern Sie sich nicht …“
      [/beabsichtigt\b[^.]{0,140}\b(?:aufzuheben|zurückzufordern|zu erstatten|zu versagen|zu entziehen|zurückzunehmen)\b/i, 3], [/Äußern Sie sich nicht|Wenn Sie sich nicht äußern/i, 2]] },
    // §§ 60, 66 SGB I in allen üblichen Schreibweisen („§§ 60, 66 SGB I“, „§ 60 Erstes Buch“, Lesefehler „SGB l“); nie „SGB II“ (Prüfung Brief 02.12.2026, R1)
    // Erinnerung an den Weiterbewilligungsantrag („Ihr Bewilligungsbescheid läuft aus“) ist keine Entscheidung, sondern eine Aufforderung (Prüfung PR #305):
    // zählt zur Mitwirkung (ohne Bescheid-Merkmal kein „Widerspruch bis …“; mit Rechtsbehelfsbelehrung oder Bescheid-Überschrift bleibt der Bescheid vorn)
    // „reichen Sie … ein“: bis 120 Zeichen Abstand, kein Satzende dazwischen (Punkte in Datumsangaben zählen nicht; Prüfung PR #305)
    mit: { titel: 'Aufforderung, Unterlagen nachzureichen', w: [[/Mitwirkung/i, 4], [MIT_PARA, 4], [/Weiterbewilligungsantrag|Antrag auf Weiterbewilligung|^\s*Erinnerung\b[^\n]*(?:Bewilligung|Antrag|Unterlagen)|Bewilligungs(?:bescheid|zeitraum)\b[^.\n]{0,40}\b(?:läuft|endet)\b/im, 3], [/reichen Sie (?:[^.!?\n]|\.(?=\d)){0,120}?\b(ein|nach)\b|legen Sie (?:[^.!?\n]|\.(?=\d)){0,120}?\bvor\b|fehlende Unterlagen|fehlen (noch )?(folgende |die folgenden )?Unterlagen|(noch )?Unterlagen (werden )?(noch )?benötigt|benötige(?:n)? (?:ich|wir) (?:noch )?(?:folgende |die folgenden )?Unterlagen/i, 3]] },
    // Einladung zu einem Termin (Meldetermin § 59 SGB II i. V. m. § 309 SGB III): kein Bescheid, die Frist ist der Termin selbst
    termin: { titel: 'Einladung zu einem Termin', w: [[/Einladung/i, 4], [/(?:§|\b8)\s*59\s*(?:SGB\s*(?:II|Il|lI|ll|I1)\b|Zweite)|(?:§|\b8)\s*309\s*(?:SGB\s*(?:III|Ill|lll|II1)\b|Dritte)/i, 4], [/Meldetermin|Bitte (kommen|erscheinen) Sie/i, 3], [/\bum\s*\d{1,2}[:.]\d{2}\s*Uhr/i, 2]] },
    // Nur echte Formularmerkmale (Prüfung Musterbriefe 03.12.2026): Ankreuzfelder, „Bitte ausfüllen/ankreuzen“, „Antrag auf …“ als Überschrift,
    // Unterschriftsfeld der antragstellenden Person, mehrere leere Felder („______“). Telefon, IBAN, Geburtsdatum im Briefkopf/Fuß zählen nicht allein.
    af: { titel: 'Antragsformular', w: [[/[☐□▢]/, 3], [/Bitte (ankreuzen|ausfüllen)|Zutreffendes ankreuzen/i, 3], [/Unterschrift (des|der) Antragsteller(?:s|in)?\b/i, 3], [/^\s*Antrag auf\b[^.\n]{0,80}$/im, 2], [/Angaben zur Person/i, 2]] }
  };
  // Ein Bescheid schlägt die allgemeinen Arten: „Anhörung“ oder Formular-Merkmale stehen manchmal auch in Bescheiden
  const VORRANG = ['pk', 'vm', 'jc', 'sa', 'wg', 'fk', 'kg', 'anh', 'mit', 'termin', 'af'];
  // Briefe ohne Entscheidung (kein Bescheid, keine Widerspruchsfrist): Anhörung, Aufforderung zur Mitwirkung, Einladung
  const OHNE_BESCHEID = ['anh', 'mit', 'termin'];
  const BESCHEID_ARTEN = ['pk', 'vm', 'jc', 'sa', 'wg', 'fk', 'kg'];
  // Trennstriche am Zeilenende der Texterkennung zusammenziehen („Mit-“ / „wirkung“ → „Mitwirkung“), nur für die Erkennung
  function verbinde(t) { return String(t || '').replace(/([A-Za-zÄÖÜäöüß])-[ \t]*\r?\n[ \t]*([a-zäöüß])/g, '$1$2'); }
  // Merkmale eines Bescheids (Prüfung Brief 02.12.2026, R1): Nur dann zeigt SoLo eine Widerspruchsfrist.
  // Rechtsbehelfsbelehrung (auch mit Lesefehler), „Widerspruch erheben/einlegen“ (nicht „keinen Widerspruch …“), „Einspruch“ gegen den Bescheid,
  // oder „Bescheid“ im Betreff (Kopfbereich bis zur Anrede, mindestens die ersten 12 Zeilen; nicht „Bescheid vom …“ als Verweis, nicht Mahn-/Vollstreckungsbescheid).
  const RBB = /Rechts(?:behe[l1I]fs|mitte[l1I])\s*-?\s*be[l1I]ehrung/i;
  // nurKopf: nur Zeilen, die wie eine Überschrift aussehen (kurz, kein ganzer Satz)
  const kopfZeile = (z) => z.length <= 90 && !/[.!?]$/.test(z) && !/[.!?]\s+\S/.test(z);
  function bescheidKopf(t, nurKopf) {
    return kopfBereich(t, 12).some((z) => /bescheid\b/i.test(z) && (!nurKopf || kopfZeile(z)) && !/Mahn\s?bescheid|Vollstreckungsbescheid/i.test(z) &&
      !/Anh[öôõóò]rung\b.*bescheid|beabsichtig|geplant|Bescheid\s+(?:wird\s+)?erst\b/i.test(z) && // „Anhörung zum (beabsichtigten) Aufhebungsbescheid“ ist keine Entscheidung (§ 24 SGB X)
      !/^\s*[•·*]|\(\s*Bescheid\b|\b(?:mein|unser|Ihr|den|dem|des|der|diese)\w*\s+(?:\w+\s+)?\w*Bescheid|Bescheid(?:es)?\s+vom\b|einen Bescheid|ein(?:en)? Bescheid/i.test(z));
  }
  function bescheidMerkmale(text) {
    const t = verbinde(text);
    if (RBB.test(t)) return true;
    // Familienkasse: Überschrift nur „Kinderzuschlag nach § 6a …“, das Wort „Bescheid“ fehlt auf Seite 1 (Bescheid von 2025, Test [r9-kizbrief])
    if (/bewilligen wir Ihnen Kinderzuschlag für/i.test(t)) return true;
    const re = /(Widerspruch|Einspruch)\s+(?:erheben|einlegen|erhoben|eingelegt|einzulegen|zulässig)|mit dem Einspruch angefochten/gi; let m;
    while ((m = re.exec(t))) { if (!/kein(?:en)?\s*$|nicht\s*$/i.test(t.slice(Math.max(0, m.index - 12), m.index))) return true; }
    return bescheidKopf(t);
  }
  // Bescheid ohne Rechtsbehelfsbelehrung: Dann gilt meist ein Jahr statt eines Monats (§ 66 Abs. 2 SGG, § 58 Abs. 2 VwGO, § 356 Abs. 2 AO;
  // gesetze-im-internet.de/sgg/__66.html, vwgo/__58.html, ao_1977/__356.html, Abruf 06.12.2026). Nur „sicher“, wenn der Brief erkennbar
  // vollständig ist – sonst fehlt die Belehrung vielleicht nur, weil eine Seite nicht fotografiert wurde:
  //  - Überschrift „… Bescheid …“ oben (kein Widerspruchsbescheid, keine Einspruchsentscheidung),
  //  - im ganzen Text kein Wort zu einem Rechtsbehelf (Belehrung, Widerspruch, Einspruch, Klage, Gericht) und kein Verweis auf Rückseite,
  //    Anlage, Merkblatt oder weitere Seiten,
  //  - eine Grußformel, danach höchstens 4 kurze Zeilen (Unterschrift, Stelle),
  //  - steht eine Seitenzahl da, ist die letzte Seite dabei („Seite 2 von 2“).
  // Sonst false (dann bleibt alles wie bisher).
  function ohneBelehrung(text) {
    const t = verbinde(text);
    if (!t.trim() || !bescheidKopf(t, true) || RBB.test(t)) return false;
    if (/Rechtsbehelf|Rechtsmittel|Belehrung|Widerspruch|Einspruch|\bKlage|Gericht|Rückseite|bitte wenden|\bb\.\s?w\.|\bAnlage|beigefügt|beiliegend|Merkblatt|Hinweise?\s+(?:auf|zu)\s+(?:der|den)\s+(?:folgenden|nächsten)|nächste[nr]? Seite|folgende[nr]? Seite/i.test(t)) return false;
    // keine Entscheidung oder Hinweis auf weitere Teile (unabhängige Prüfung PR #305): Anhörung (§ 24 SGB X), Absicht, Antrag oder Erinnerung im
    // Betreff, „umseitig“, „Erläuterungen“, „Seite N“ ohne „von“, „Bescheid erst nach Vorlage“, „läuft aus“
    if (/Anh[öôõóò]rung|[§şŞ]\s*24\s*(?:SGB X\b|Zehnte)|Gelegenheit[^.\n]{0,80}äußern|beabsichtig|geplant|umseitig|Erläuterung|\bSeite\s+\d+\b(?!\s*(?:von|\/)\s*\d)|erst nach Vorlage|läuft\s+(?:\S+\s+){0,3}aus\b|auslaufen/i.test(t)) return false;
    if (kopfBereich(t, 12).some((x) => /Erinnerung/i.test(x) || (/antrag/i.test(x) && !/bescheid\b.*antrag/i.test(x)))) return false; // „Bescheid über Ihren Antrag“ bleibt
    const z = zeilen(t);
    let gi = -1;
    z.forEach((x, i) => { if (/^(?:Mit freundlichen Grüßen|Freundliche Grüße|Mit freundlichem Gruß|Hochachtungsvoll)\b/i.test(x)) gi = i; });
    if (gi < 0) return false;
    const rest = z.slice(gi + 1);
    if (rest.length > 4 || rest.some((x) => x.length > 60)) return false;
    const seiten = [...t.matchAll(/Seite\s+(\d+)\s*(?:von|\/)\s*(\d+)/gi)];
    if (seiten.length && !seiten.some((m) => m[1] === m[2])) return false;
    return true;
  }
  // Aufforderung zur Mitwirkung, die „Widerspruch einlegen“ nur erwähnt („Gegen einen späteren Bescheid können Sie Widerspruch einlegen“):
  // kein Bescheid, wenn die Mitwirkung klar überwiegt – „Mitwirkung“ im Betreff (erste Zeilen) oder „Mitwirkung“ zusammen mit §§ 60, 66 SGB I –
  // und weder eine Rechtsbehelfsbelehrung noch „Bescheid“ im Betreff steht (unabhängige Prüfung 02.12.2026, Punkt e).
  // Ein Versagungsbescheid nach § 66 SGB I hat beides und bleibt ein Bescheid.
  function mitwirkungKlar(t) {
    if (RBB.test(t) || bescheidKopf(t, true)) return false;
    const kopf = zeilen(t).slice(0, 15).some((z) => /Mitwirkung/i.test(z) && kopfZeile(z));
    return kopf || (/Mitwirkung/i.test(t) && MIT_PARA.test(t));
  }

  // Kopfbereich bis zur Anrede: Ohne Layout (pdftotext ohne Spalten, Texterkennung) steht der Infoblock als lange Liste vor dem Betreff,
  // der Betreff rutscht dann hinter Zeile 15 (Prüfung Musterbriefe 03.12.2026). Bis zur Anrede „Sehr geehrte…“, höchstens 45 Zeilen;
  // ohne Anrede die ersten 15 (bzw. min) Zeilen.
  function kopfBereich(t, min) {
    const z = zeilen(t), a = z.slice(0, 45).findIndex((x) => /^Sehr geehrte|^Guten Tag\b|^Hallo\b/i.test(x));
    return z.slice(0, Math.max(min || 15, a + 1));
  }
  // Kindergeld-Bescheid: „Bescheid … Kindergeld…“ als Überschrift (nicht Kinderzuschlag)
  function kgKopf(t) { return kopfBereich(t).some((z) => /bescheid/i.test(z) && /Kindergeld/i.test(z) && !/Kinderzuschlag/i.test(z) && kopfZeile(z)); }

  // „Einladung“ als Überschrift im Kopfbereich (nicht „Ihrer Einladung vom … sind Sie nicht gefolgt“ in einem Minderungsbescheid)
  // und keine Bescheid-Überschrift davor
  function einladungKopf(t) {
    // Logo-Rest der Texterkennung vor dem Betreff („ES Einladung zu einem Gespräch …“, Fototest 03.12.2026): bis 3 Zeichen davor erlaubt
    const z = kopfBereich(t), i = z.findIndex((x) => /^(?:[^A-Za-zÄÖÜäöüß\s]{0,3}[A-Za-zÄÖÜ]{0,3}\s+)?(?:Ihre\s+)?Einladung\b(?!\s+vom\b)[^.]{0,60}$/i.test(x));
    return i >= 0 && !z.slice(0, i + 1).some((x) => /bescheid\b/i.test(x) && !/Bescheid(?:es)?\s+vom\b/i.test(x));
  }

  function erkenne(text) {
    const t = verbinde(text);
    let best = null, bestP = 0; const punkte = {};
    // Formular: typische Eingabefelder zählen (je Feld 2 Punkte, höchstens 8), aber nur, wenn ein echtes Formularmerkmal da ist
    // (ARTEN.af oder mehrere leere Felder). Briefköpfe, Bankverbindung im Fuß, „Ort, Datum / Unterschrift“ auf einem Widerspruchsvordruck
    // und „ohne Unterschrift gültig“ machen aus Bescheid, Mahnbescheid oder Inkasso-Brief kein Formular (Prüfung Musterbriefe 03.12.2026).
    const formFelder = [/Name,? Vorname|Familienname/i, /Geburtsdatum/i, /\bIBAN\b/i, /Steuer-?ID|Steueridentifikationsnummer/i, /Ort,? Datum/i, /Unterschrift(?! gültig)/i, /Telefon/i, /Staatsangehörigkeit/i, /Familienstand/i]
      .filter((re) => re.test(t)).length;
    const leer = zeilen(t).filter((z) => /_{5,}|\.{8,}|…{3,}/.test(z)).length;
    const afKern = ARTEN.af.w.reduce((s, [re, g]) => s + (re.test(t) ? g : 0), 0) + (leer >= 3 ? 3 : 0);
    for (const art of VORRANG) {
      let p = ARTEN[art].w.reduce((s, [re, g]) => s + (re.test(t) ? g : 0), 0);
      if (art === 'af') p = afKern ? afKern + Math.min(8, formFelder * 2) : 0;
      // Kindergeld nur als Bescheid mit Rechtsbehelf oder mit „Bescheid … Kindergeld“ als Überschrift (Einspruch steht oft erst auf Seite 2), sonst Anhörung o. Ä.
      if (art === 'kg' && !/Einspruch|Rechtsbehelfsbelehrung/i.test(t) && !kgKopf(t)) p = 0;
      // Steuerbescheid des Finanzamts (Einspruch, § 347 AO) ist kein Kindergeld-Bescheid, auch wenn er Kindergeld erwähnt (Günstigerprüfung):
      // Kindergeld nur mit „Kindergeld“ im Text und nicht vom Finanzamt ohne Familienkasse (Rechtsbehelf-Matrix 05.12.2026)
      // Familienkasse mit Einspruch/Einspruchsentscheidung ist Kindergeld nach der AO, auch ohne das Wort „Kindergeld“ (der Kinderzuschlag kennt nur
      // den Widerspruch, § 15 BKGG; Nachprüfung Fable PR #377, Test [fri-wort])
      if (art === 'kg' && ((!/Kindergeld/i.test(t) && !(/Familienkasse/i.test(t) && /Einspruch/i.test(t))) || (/Finanzamt/i.test(t) && !/Familienkasse/i.test(t)))) p = 0;
      punkte[art] = p;
      if (p > bestP) { best = art; bestP = p; }
    }
    const bescheid = bescheidMerkmale(t);
    // Einladung des Jobcenters (Meldeaufforderung): Sie ist rechtlich ein Verwaltungsakt und trägt deshalb meist selbst eine Rechtsbehelfsbelehrung
    // (BA, Fachliche Weisungen § 59 SGB II Rz. 59.1, Stand 01.07.2023, arbeitsagentur.de, abgerufen 02.12.2026). Ein Widerspruch ändert am Termin
    // nichts (§ 39 Nr. 3 SGB II). Für den Nutzer zählt der Termin, nicht eine Widerspruchsfrist: Steht „Einladung“ als Überschrift oben und
    // nennt der Brief § 59 SGB II/§ 309 SGB III oder einen Meldetermin, bleibt es eine Einladung (unabhängige Prüfung 02.12.2026).
    if (bescheid && punkte.mit >= 7 && mitwirkungKlar(t)) return { art: 'mit', titel: ARTEN.mit.titel, sicher: punkte.mit, bescheid: false };
    if (bescheid && punkte.termin >= 7 && einladungKopf(t)) return { art: 'termin', titel: ARTEN.termin.titel, sicher: punkte.termin, bescheid: false };
    // Kein Bescheid-Merkmal im Text, aber Anhörung, Mitwirkung oder Einladung: dann ist es kein Bescheid, auch wenn „Jobcenter“,
    // „Grundsicherungsgeld“ und „SGB II“ mehr Punkte bringen (Prüfung Brief 02.12.2026, R1: sonst falsche Widerspruchsfrist statt der echten Frist)
    if (!bescheid && (!best || BESCHEID_ARTEN.indexOf(best) >= 0)) {
      let nb = null, nbP = 0;
      for (const art of OHNE_BESCHEID) { const p = punkte[art]; if (p >= 3 && p > nbP) { nb = art; nbP = p; } }
      if (nb) return { art: nb, titel: ARTEN[nb].titel, sicher: nbP, bescheid };
    }
    // Umgekehrt: Bescheid-Merkmal im Text (Rechtsbehelfsbelehrung), aber „Anhörung“ o. Ä. bringt mehr Punkte („Nach Ihrer Anhörung … aufgehoben“):
    // Es ist eine Entscheidung. Dann zählt die beste Bescheid-Art; ohne erkannte Stelle bleibt die Art offen (vorschlag(): Bescheid einer anderen Stelle).
    if (bescheid && OHNE_BESCHEID.indexOf(best) >= 0) {
      let b2 = null, p2 = 0;
      for (const art of BESCHEID_ARTEN) if (punkte[art] >= 3 && punkte[art] > p2) { b2 = art; p2 = punkte[art]; }
      if (!b2) return { art: null, titel: 'Nicht erkannt', sicher: 0, bescheid };
      best = b2; bestP = p2;
    }
    // Bescheid mit Formularteil (Vordruck für den Widerspruch, Rückmeldebogen): Der Bescheid geht vor. Ohne erkannte Stelle bleibt die Art offen.
    // Mahnbescheid oder Inkasso-Brief mit Vordruck: kein Antragsformular (vorschlag() erkennt Mahnbescheid/Inkasso selbst)
    if (best === 'af' && afKern < 6 && kopfBereich(t).some((z) => /Mahn\s?bescheid|Vollstreckungsbescheid|Inkasso/i.test(z))) return { art: null, titel: 'Nicht erkannt', sicher: 0, bescheid };
    if (best === 'af' && bescheid && afKern < 6) {
      let b2 = null, p2 = 0;
      for (const art of BESCHEID_ARTEN) if (punkte[art] >= 3 && punkte[art] > p2) { b2 = art; p2 = punkte[art]; }
      if (!b2) return { art: null, titel: 'Nicht erkannt', sicher: 0, bescheid };
      best = b2; bestP = p2;
    }
    if (bestP < 3) return { art: null, titel: 'Nicht erkannt', sicher: 0, bescheid };
    // Jobcenter-Bescheid, der Grundsicherung im Alter nur erwähnt: Jobcenter bleibt
    return { art: best, titel: ARTEN[best].titel, sicher: bestP, bescheid };
  }

  // ---------- Zahlen und Daten ----------
  // Beträge: 1.234,56 oder 1234,56 (mit oder ohne €); auch 1 234,56 aus der Texterkennung.
  // Ganze Euro nur mit Währung dahinter („1.570 Euro“, „214 €“), sonst wären Jahreszahlen, Paragrafen oder Hausnummern Beträge.
  const BETRAG = /(\d{1,3}(?:[.\s]\d{3})+|\d+),(\d{2})(?!\d|[.,]\d)|(\d{1,3}(?:\.\d{3})+|\d+)(?=\s?(?:€|EUR\b|Euro\b))(?![.,]\d)/g;
  // Typische Fehler der Texterkennung in Zahlen ausgleichen (nur in Zahlenteilen, Wörter bleiben unverändert):
  // O/o statt 0, l/I/| statt 1 („l.25O,OO“), Leerzeichen nach dem Komma („755, 00“), Punkt statt Komma („1.501.33“, „95.71 €“)
  // Ohne Lookbehind (Rückwärts-Bedingung in regulären Ausdrücken): Safari kennt es erst ab 16.4, die App läuft ab iOS 15 (Issue #356, 14.12.2026;
  // test/test-alt-webview.js [alt-webview]). Gleiches Verhalten über Gruppen und diese Hilfen.
  // teileAn: wie split mit Lookbehind. re mit g-Flag; Gruppe 1 (falls getroffen) ist das Zeichen vor der Trennstelle und bleibt im linken Teil.
  function teileAn(text, re) {
    const out = []; let ab = 0, m; re.lastIndex = 0;
    while ((m = re.exec(text))) { out.push(text.slice(ab, m.index + (m[1] != null ? m[1].length : 0))); ab = m.index + m[0].length; if (!m[0].length) re.lastIndex++; }
    out.push(text.slice(ab)); return out;
  }
  function zahlNorm(zeile) {
    return String(zeile)
      // Tabellenstrich der Texterkennung („| 372,00 |“) ist keine 1 (Fototest 03.12.2026: „Kinderzuschlag | 372,00“ wurde 1.372,00)
      // Strich vor Leerraum/Ende oder nach Anfang/Leerraum (dann nicht vor Ziffer, Punkt, Komma); früher eine Regex mit Lookbehind
      .replace(/\|/g, (x, i, t) => { const n = t.charAt(i + 1); return (i + 1 === t.length || /\s/.test(n)) || ((i === 0 || /\s/.test(t.charAt(i - 1))) && !/[\d.,]/.test(n)) ? ' ' : x; })
      .replace(/(^|[\s(:=+-])([\dOolI|]{1,3}(?:[.\s][\dOolI|]{3})*[,.][\dOolI]{2})(?=$|[\s€)*]|EUR|Euro)/g, (x, v, z) => (/\d/.test(z) || /^[0O]+,[0O]{2}$/.test(z) ? v + z.replace(/[Oo]/g, '0').replace(/[lI|]/g, '1') : x))
      .replace(/(\d),[ \t](\d{2})(?![\d.,])/g, '$1,$2')
      .replace(/(\d{1,3}(?:\.\d{3})+)\.(\d{2})(?![\d.])/g, '$1,$2')
      .replace(/(^|[^\d.,])(\d+)\.(\d{2})(?=\s?(?:€|EUR\b|Euro\b))/g, '$1$2,$3')
      // Tabellenzeile „Heizkosten 65.00“ (Fototest 03.12.2026): Bezeichnung und genau eine Zahl am Zeilenende, Punkt statt Komma
      .replace(/^([A-Za-zÄÖÜäöüß][^\d§]*\s)(\d{1,4})\.(\d{2})\s*$/, '$1$2,$3');
  }
  function betraege(zeile) {
    const out = []; let m; BETRAG.lastIndex = 0;
    const z = zahlNorm(zeile);
    while ((m = BETRAG.exec(z))) {
      // Ziffernfolge mit führender Null („0000087200 EUR“, „00EUR“): Lesefehler, kein Betrag (Fototest 03.12.2026)
      // „1.52400 €“ (Komma verloren, Generator-Testsatz 07.12.2026): ganze Euro direkt hinter Punkt, Komma oder Ziffer sind ein Rest, kein Betrag
      if (m[3] != null) { if (!/^0\d/.test(m[3]) && !/[\d.,OolI|]$/.test(z.slice(0, m.index))) out.push(+m[3].replace(/\./g, '')); continue; }
      let g = m[1];
      if (/^0\d{2,}/.test(g)) continue;
      // „DE06 8605 … 1214 12 674,92“: Ziffern davor gehören zu IBAN, Kundennummer o. Ä., Leerzeichen-Tausender dann nicht
      if (/\s/.test(g) && /\d\s*$/.test(z.slice(0, m.index))) g = g.split(/\s/).pop();
      out.push(+(g.replace(/[.\s]/g, '') + '.' + m[2]));
    }
    return out;
  }
  const DATUM = /\b(\d{1,2})\.(\d{1,2})\.(20\d{2})\b/;
  function iso(m) { return `${m[3]}-${('0' + m[2]).slice(-2)}-${('0' + m[1]).slice(-2)}`; }
  // Nur gültige Kalenderdaten: die Texterkennung liest „08.02.2023“ auch als „98.02.2023“; ein solches Datum bleibt leer
  // ---------- Bewilligungszeitraum ----------
  // Fund 28.12.2026 (Prüfung zu kiz-2027, A1): „Bemessungszeitraum“, „Einkommen im Zeitraum“, „Nachzahlung für die Zeit“, „Bisher haben Sie … erhalten“, „Sie erhalten Wohngeld für die Zeit“ galten als Bewilligungszeitraum;
  // ein Bescheid „ab Januar 2027 594 €“ hieß dann „passt“. Jede Zeitangabe wird deshalb nach ihrem Satz eingeordnet: sicher (Bewilligung dieser Leistung), fremd (etwas anderes) oder unklar. Nie raten:
  // Beim Kinderzuschlag entscheidet der Zeitraum über einen Betrag. Dort macht schon eine unklare, zweite oder widersprechende Angabe das Ergebnis unbekannt. Test [kiz-zeitraum]
  const ZR_MON = 'Januar|Februar|März|Maerz|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember';
  const ZR_VOLL = '\\d{1,2}\\.\\s?\\d{1,2}\\.\\s?20\\d{2}|\\d{1,2}\\.\\s?(?:' + ZR_MON + ')\\s+20\\d{2}|(?:' + ZR_MON + ')\\s+20\\d{2}|(?:0?[1-9]|1[0-2])\\s?[/.]\\s?20\\d{2}', ZR_KURZ = '\\d{1,2}\\.\\s?\\d{1,2}\\.|\\d{1,2}\\.\\s?(?:' + ZR_MON + ')|(?:' + ZR_MON + ')';
  const ZR_SPANNE = new RegExp('(' + ZR_VOLL + '|' + ZR_KURZ + ')\\s*(?:bis(?:\\s+(?:zum|einschließlich|einschl\\.|inklusive|inkl\\.|Ende|längstens))*|-|–|—|‒)\\s*(' + ZR_VOLL + ')(?!\\d)', 'gi');
  const ZR_AB = new RegExp('\\b(?:ab|seit|beginnend\\s+(?:am|ab|mit)|mit\\s+Wirkung\\s+(?:vom|zum|ab)|von)\\s+(?:dem\\s+|Monat\\s+)*(' + ZR_VOLL + ')(?!\\d)', 'gi'), ZR_BIS = new RegExp('\\bbis\\s+(?:zum\\s+|einschließlich\\s+|Ende\\s+)*(' + ZR_VOLL + ')(?!\\d)', 'gi'), ZR_MONAT = new RegExp('(?:(?:' + ZR_MON + ')\\s+20\\d{2}|(?:0?[1-9]|1[0-2])\\s?/\\s?20\\d{2})(?!\\d)', 'gi');
  const ZR_FREMD = /Bemessung|(?:^|[^A-Za-zÄÖÜäöüß])(?!Bewilligungs)[A-ZÄÖÜ][a-zäöüß]+zeitraum|\bend(?:et|ete)\b|beendet|unberührt|\blief\b|läuft aus|Abrechnung|Einkommen|Einkünfte|Einnahmen|Lohn|Gehalt|Verdienst|Durchschnitt|Nach(?:zahl|gezahlt|träglich|berechn)|Rückst[aä]nd|rückwirkend|\bbisher|früher|zuvor|vorherig|vorige|vorangeg|\bletzte|abgelaufen|\balte[nrs]?\b|\b(?:haben|hatten?|hat|wurden?|waren?)\b|Erstatt|Rückforder|überzahlt|zurück|Aufheb|aufgehoben|heben wir|Ablehn|abgelehnt|lehnen wir|\bkeine?[nrms]?\b|\bnicht\b|beantrag|\b(?:wenn|falls|sofern|soweit|kann|können|könnte|müssen|spätestens|danach|anschließend|vor(?:aussichtlich)?)\b|Weiterbewilligung|Folgeantrag|neue[rn]?\s+Antrag|verlänger|(?:^|[^a-zäöü])Unterhalt|(?:^|[^a-zäöü])Kindergeld(?!gesetz|nummer)|Elterngeld|Arbeitslosengeld(?! II)|Krankengeld|Bildung|Miet|Wohnkosten|Nachweis|Unterlagen|Kontoausz|änder|geändert|Darlehen|Beitr[aä]g|Vollmacht|Aufenthalt|Ausbildung|Schul/, ZR_FREMD_I = new RegExp(ZR_FREMD.source.replace(/^Bemessung\|.*?zeitraum\|/, ''), 'i');
  const ZR_LEIST = { fk: /Kinderzuschlag/i, wg: /Wohngeld|Mietzuschuss|Lastenzuschuss/i, jc: /Bürgergeld|Grundsicherungsgeld|Leistung|Lebensunterhalt|Arbeitslosengeld II/i, sa: /Grundsicherung|Sozialhilfe|Leistung|Lebensunterhalt/i }, ZR_ANDERE = { fk: /Wohngeld|Bürgergeld|Grundsicherung|Sozialhilfe/i, wg: /Kinderzuschlag|Bürgergeld|Grundsicherung|Sozialhilfe/i, jc: /Kinderzuschlag|Wohngeld/i, sa: /Kinderzuschlag|Wohngeld/i };
  const ZR_TUN = /bewillig|\berhalten Sie|\bSie erhalten|beträgt|steht Ihnen|zahlen wir|gezahlt|gewähr|festgesetzt/i;
  // → { y, m, tag (0 = nur Monat) }; jahr: für Angaben ohne Jahr („Januar bis Juni 2027“)
  function zrDatum(t, jahr) {
    const w = new RegExp('(' + ZR_MON + ')', 'i').exec(t), j = /20\d{2}/.exec(t), y = j ? +j[0] : jahr; let m, tag = 0;
    if (w) { m = ZR_MON.replace('|Maerz', '').toLowerCase().split('|').indexOf(w[1].toLowerCase().replace('ae', 'ä')) + 1; const d = /^\s*(\d{1,2})\./.exec(t); if (d) tag = +d[1]; } else { const z = t.replace(/20\d{2}/, '').match(/\d{1,2}/g) || []; if (z.length === 2) { tag = +z[0]; m = +z[1]; } else m = +z[0]; }
    return y && m >= 1 && m <= 12 && tag <= 31 ? { y, m, tag } : null;
  }
  function zeitraumLesen(t, art, mehrere, betrag) {
    const fk = art === 'fk', letzter = (d) => new Date(Date.UTC(d.y, d.m, 0)).getUTCDate(), nr = (d) => d.y * 12 + d.m - 1, stellen = [], frei = (x) => !/[\d.]/.test(t.charAt(x.index - 1)), spannen = [...t.matchAll(ZR_SPANNE)].filter(frei); // ohne Rückblick im Muster: ältere iPhones kennen ihn nicht
    // Satzanfang vor i, Satzende nach i: Punkt vor einem Großbuchstaben (nicht nach Abkürzungen und Tageszahlen), Leerzeile, neue Zeile mit „Bezeichnung:“ oder „…zeitraum“
    const ABK = /(?:^|[^A-Za-zÄÖÜäöüß])(?:bzw|inkl|einschl|zzgl|abzgl|ggf|Nr|Abs|Art|gem|lt|ca|vgl|mtl|monatl|z\. ?B|d\. ?h|u\. ?a)\.$/, GRENZE = /(?:(?:[^\d\s]|\d{4})[.!?](?=\s+[A-ZÄÖÜ„(])|\n(?=\s*\n)|(?:Sehr geehrte|Guten Tag)[^\n]*(?=\n)|\n(?=\s*(?:[A-ZÄÖÜ][^\n:]{0,40}:|[A-ZÄÖÜ]\S*zeitraum\b|\d\s?\.\s?\))))/g, grenzen = [...t.matchAll(GRENZE)].map((x) => x.index + x[0].length).filter((g) => !ABK.test(t.slice(Math.max(0, g - 12), g)));
    // Zeile mit „Bezeichnung: …“ steht für sich: Was auf der nächsten Zeile kommt, gehört nicht dazu
    [...t.matchAll(/(?:^|\n)[ \t]*[A-ZÄÖÜ][^\n:.]{0,40}:[^\n]*\d[^\n]*(?=\n)/g)].forEach((x) => grenzen.push(x.index + x[0].length));
    const satz = (von, bis) => { let a = 0, b = t.length; grenzen.forEach((g) => { if (g <= von && g > a) a = g; if (g >= bis && g < b) b = g; }); spannen.forEach((x) => { const e = x.index + x[0].length; if (e <= von && e > a) a = e; }); const nach = t.slice(bis, b), l = nach.search(/[A-ZÄÖÜ]\S*zeitraum\b/); return { vor: t.slice(a, von), nach: l >= 0 ? nach.slice(0, l) : nach }; };
    const einordnen = (von, bis) => {
      const x = satz(von, bis), s1 = (x.vor + ' ' + x.nach).replace(/\bÄnderungen?\b[^.]*\bmitteilen/gi, ''), eigen = ZR_LEIST[art].test(s1), label = /(?:^|[^A-Za-zÄÖÜäöüß])Bewilligungszeitraum\s*:?\s*(?:(?:ist|von|vom|läuft|geht)\s+)*$/i.test(x.vor);
      const fremd = ZR_FREMD.test(s1) || ZR_FREMD_I.test(s1) || ZR_ANDERE[art].test(s1), gut = label || ((fk ? /bewillig(?!ung)|Bewilligung (?:gilt|erfolgt)|\berhalten Sie|\bSie erhalten|beträgt|steht Ihnen|zahlen wir|gezahlt|gewähr|festgesetzt/i : ZR_TUN).test(s1) && (eigen || /bewillig/i.test(s1))); return { art: gut && !fremd ? 'sicher' : fremd && !(gut && eigen) ? 'fremd' : 'unklar', eigen, text: s1 };
    };
    spannen.forEach((x) => { const b = zrDatum(x[2]), a = b && zrDatum(x[1], b.y); if (!a) { stellen.push({ was: 'spanne', art: 'unklar' }); return; } if (nr(a) > nr(b) && !/20\d{2}/.test(x[1])) a.y--; const n = nr(b) - nr(a) + 1; stellen.push(Object.assign({ was: 'spanne', a, b, n, voll: a.tag <= 1 && (!b.tag || b.tag === letzter(b)) && n >= 1 && n <= 24 }, einordnen(x.index, x.index + x[0].length))); });
    // „für die Zeit vom A bis B und (für die Zeit) vom C bis D“: Der zweite Zeitraum gehört zum selben Satz, also gibt es zwei
    spannen.forEach((x, i) => { const v = spannen[i - 1], y = stellen[i]; if (v && y && y.art === 'unklar' && stellen[i - 1].art === 'sicher' && /^\s*(?:,|und|sowie|bzw\.|beziehungsweise)\s+(?:für\s+)?(?:die Zeit|den Zeitraum|vom|von|ab|$)/i.test(t.slice(v.index + v[0].length, x.index))) y.art = 'sicher'; });
    const drin = (i) => spannen.some((x) => i >= x.index && i < x.index + x[0].length);
    [...t.matchAll(ZR_AB)].forEach((x) => { const i = x.index + x[0].length - x[1].length; if (drin(i)) return; const a = zrDatum(x[1]); if (a) stellen.push(Object.assign({ was: 'ab', a, i }, einordnen(x.index, x.index + x[0].length))); });
    const zwei = (d) => ('0' + d).slice(-2), sicher = stellen.filter((x) => x.was === 'spanne' && x.art === 'sicher'), paare = [...new Set(sicher.map((x) => nr(x.a) + '|' + nr(x.b) + '|' + x.voll))], aus = {};
    if (paare.length === 1 && sicher[0].voll) { const { a, b, n } = sicher[0]; aus.zeitraum = { von: a.y + '-' + zwei(a.m) + '-01', bis: b.y + '-' + zwei(b.m) + '-' + zwei(letzter(b)), monate: n }; }
    if (!fk) return aus;
    // Kinderzuschlag: gehört der Zeitraum sicher zu dem einen gelesenen Betrag?
    const w = 2027 * 12, ab = stellen.filter((x) => x.was === 'ab' && !(x.art === 'fremd' && !x.eigen && !/laufend|monatlich/i.test(x.text))), monate = [...t.matchAll(ZR_MONAT), ...[...t.matchAll(ZR_BIS)].map((x) => ({ 0: x[1], index: x.index + x[0].length - x[1].length }))].filter((x) => frei(x) && !drin(x.index) && !stellen.some((y) => y.was === 'ab' && y.i === x.index)).map((x) => ({ d: zrDatum(x[0]), s: einordnen(x.index, x.index + x[0].length) })).filter((x) => x.d && /\d,\d{2}|\d\s?(?:€|EUR|Euro)/i.test(x.s.text) && !(x.s.art === 'fremd' && !x.s.eigen && ZR_ANDERE.fk.test(x.s.text)) && !/Bemessung|Einkommen|Lohn|Gehalt|Kindergeld|Unterhalt|Miet/i.test(x.s.text));
    // Steht in einem Satz mit Monaten ein anderer Betrag zum Kinderzuschlag als der gelesene, gehört der Zeitraum vielleicht zu jenem
    const anders = (x) => /Kinderzuschlag|monatlich|laufend/i.test(x.text || '') && !/(?:je|pro|jedes) Kind|höchst/i.test(x.text) && !(x.art === 'fremd' && ZR_ANDERE.fk.test(x.text)) && (x.text.match(/\d{1,3}(?:\.\d{3})*,\d{2}/g) || []).some((y) => Math.abs(+y.replace(/\./g, '').replace(',', '.') - betrag) > 0.005) && !/Bemessung|Einkommen|Lohn|Gehalt/i.test(x.text);
    if (betrag == null || stellen.some(anders) || monate.some((x) => anders(x.s))) mehrere = true;
    if (mehrere || paare.length > 1 || stellen.some((x) => x.was === 'spanne' && x.art === 'unklar') || (paare.length && !aus.zeitraum)) { delete aus.zeitraum; return aus; }
    if (aus.zeitraum) { const { a, b } = sicher[0], v = nr(a), e = nr(b); if (ab.some((x) => nr(x.a) !== v || x.a.tag > 1) || monate.some((x) => nr(x.d) < v || nr(x.d) > e || (v < w && e >= w))) return aus; aus.monate = v >= w ? '2027' : e < w ? '2026' : 'beide'; return aus; }
    // Nur ein Beginn („bewilligen wir ab Januar 2027 …“): sicher nur ab Januar 2027, sonst bleibt das Ende offen
    if (ab.length && ab.every((x) => x.art === 'sicher' && x.a.tag <= 1 && nr(x.a) >= w && nr(x.a) === nr(ab[0].a)) && !monate.some((x) => nr(x.d) < w)) aus.monate = '2027'; return aus;
  }
  function gueltig(m) { const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])); return d.getUTCDate() === +m[1] && d.getUTCMonth() === +m[2] - 1; }
  // Tabellenrahmen der Texterkennung am Zeilenanfang und -ende („| Nebenkosten 75,00 |“) weg, sonst greifen Stichwörter mit ^ nicht (Fototest 03.12.2026)
  // „Regelbedarfsstufe 1 563,00“: Die Stufe gehört nicht zum Betrag (sonst 1.563,00)
  function zeilen(text) { return String(text || '').split(/\r?\n/).map((z) => z.replace(/\s+/g, ' ').replace(/(stufe [1-6]) (?=\d{1,3}(?:\.\d{3})*,\d{2})/gi, '$1: ').trim().replace(/^[|¦]\s*|\s*[|¦]$/g, '').trim()).filter(Boolean); }
  // Daten in anderer Schreibweise zum Suchen vereinheitlichen (Prüfung Brief 02.12.2026, G4/G7): „1. Dezember 2026“, „01.12.26“, „01. 12. 2026“,
  // „01,12.2026“ und Lesefehler O/o statt 0, l/I/| statt 1 („O1.12.2O26“, „01.l2.2026“) → „01.12.2026“. Angezeigt wird immer die Zeile wie im Brief.
  // Zweistelliges Jahr nur als 20xx; ungültige Kalenderdaten fallen später bei gueltig() heraus.
  function datumNorm(z) {
    const x = (v) => v.replace(/[Oo]/g, '0').replace(/[lI|]/g, '1');
    return mitZahlMonat(String(z)).replace(/\b(20\d{2})-(\d{2})-(\d{2})\b/g, '$3.$2.$1').replace(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/g, '$1.$2.$3').replace(/(^|[^\w.,])([\dOolI|]{1,2})\s?[.,]\s?([\dOolI|]{1,2})\s?\.\s?((?:2[0O]|2O)[\dOolI|]{2}|[\dOolI|]{2})(?![\w.,]|\s?\d)/g, (m, v, d, mo, y) => {
      if ((d + mo + y).replace(/\D/g, '').length < 4) return m; // „O.l.OO“ o. Ä. ist kein Datum
      let j = x(y); if (j.length === 2) j = '20' + j;
      return v + x(d) + '.' + x(mo) + '.' + j;
    });
  }

  // Spalte „Gesamt“ einer Tabellenzeile: steht hinten (Summe der anderen) oder vorn (BA-Berechnungsbogen: „Regelbedarf 1.250,00 451,00 451,00 348,00“)
  // vorn: Im selben Dokument steht die Summe sonst vorn (siehe richtung); dann auch bei Zeilen, deren Einzelwerte falsch gelesen wurden
  const summe = (a) => Math.round(a.reduce((x, y) => x + y, 0) * 100);
  const hinten = (b) => b.length >= 3 && Math.abs(summe(b.slice(0, -1)) - Math.round(b[b.length - 1] * 100)) <= 2;
  const vornS = (b) => b.length >= 3 && Math.abs(summe(b.slice(1)) - Math.round(b[0] * 100)) <= 2;
  function gesamt(b, vorn) {
    if (hinten(b)) return b[b.length - 1];
    if (vornS(b) || (vorn && b.length >= 3)) return b[0];
    return b[b.length - 1];
  }
  // Richtung der Spalte „Gesamt“ im ganzen Dokument: nur vorn, wenn mindestens eine Zeile vorn aufgeht und keine hinten
  function richtung(z) {
    let v = 0, h = 0;
    for (const l of z) { const b = betraege(l); if (b.length < 3 || b.every((x) => x === b[0])) continue; if (hinten(b)) h++; else if (vornS(b)) v++; }
    return v > 0 && h === 0;
  }
  // Erster Betrag nach einem Stichwort: in derselben Zeile die Spalte „Gesamt“, sonst in der nächsten Zeile
  // opt.vor: Muster, die zuerst gesucht werden (z. B. „monatliches Gesamteinkommen“ vor dem Jahreswert „Gesamteinkommen“)
  function nach(z, muster, opt) { const r = nachI(z, muster, opt); return r && r.w != null ? r.w : null; }
  // Wie nach(), aber mit der Zeile (Index), in der das Stichwort steht: { w, i } oder null (für die Plausibilitätsprüfung der Tabellen)
  function nachI(z, muster, opt) {
    opt = opt || {};
    // vor: Muster oder Stufen von Mustern, die der Reihe nach vorgehen
    if (opt.vor) for (const v of Array.isArray(opt.vor[0]) ? opt.vor : [opt.vor]) { const w = nachI(z, v, Object.assign({}, opt, { vor: null })); if (w) return w; }
    for (let i = 0; i < z.length; i++) {
      if (!muster.some((re) => re.test(z[i]))) continue;
      if (opt.ohne && opt.ohne.some((re) => re.test(z[i]))) continue;
      // Nur Beträge ab dem Stichwort („von 912,40 € ergibt sich … ein monatliches Wohngeld von“ / „355,00 €“: nicht 912,40)
      const ab = Math.min(...muster.map((re) => { const x = z[i].match(re); return x ? x.index : Infinity; }));
      // „Vorauszahlungen gesamt (12 x 150,00 €) 1.800,00 €“: Monatsbetrag in der Klammer nicht nehmen; steht nur er da, Faktor × Betrag
      let rest = z[i].slice(ab); let kl = rest.match(/\(\s*(\d{1,2})\s*[x×]\s*([^)]*)\)/i);
      if (kl) rest = rest.replace(kl[0], ' ');
      // Klammer gehört zu einer anderen Bezeichnung in derselben Zeile („Heiz- und Warmwasserkosten … Ihre Vorauszahlungen gesamt (12 x 105,00 €)“,
      // Generator-Testsatz 07.12.2026, quer gelesen): nicht rechnen
      if (kl) { const zw = z[i].slice(ab).slice(0, z[i].slice(ab).indexOf(kl[0])); const t0 = tabWorte(zw); if (t0.length >= 2 || (t0.length === 1 && !muster.some((re) => re.test(zw)))) kl = null; }
      let b = zeilenBetraege(rest);
      // Foto: Zwischen Bezeichnung und Betrag steht Satztext („Bruttokaltmiete laut Mietbescheinigung Höhe von 87,00 EUR monatlich bewilligt.“ – quer
      // fotografiert, fremde Zeilen verbunden; Generator-Testsatz 07.12.2026): Betrag gilt wie aus einer Nachbarzeile (nur mit Prüfung)
      let satz = false;
      if (opt.foto && b.length) {
        const m0 = muster.map((re) => rest.match(re)).find(Boolean), p0 = zahlNorm(rest).search(/\d/);
        if (m0 && p0 > m0[0].length && /\b(?:Höhe|von|bewilligt|monatlich|Sehr|geehrte[rn]?|wird|werden|Ihnen)\b/i.test(rest.slice(m0[0].length, p0))) satz = true;
      }
      if (kl && !b.length) {
        // Komma auch in der Klammer verloren („12 x 22300 €“, Generator-Testsatz 07.12.2026): nicht rechnen, leer und unsicher
        if (opt.cent && /(?:^|[^\d.,])\d{4,}\s?(?:€|EUR\b|Euro\b)/.test(zahlNorm(kl[2]))) return { w: null, i, n: false, kaputt: true };
        const m1 = betraege(kl[2]); if (m1.length === 1) b = [Math.round(+kl[1] * m1[0] * 100) / 100];
      }
      // sonst in der nächsten Zeile, wenn davor kein Wort steht („von 355,00 € monatlich bewilligt.“)
      let roh = rest, n = false;
      if (!b.length && i + 1 < z.length) { const nz = zahlNorm(z[i + 1]), p = nz.search(/\d/); if (p >= 0 && !/[A-Za-zÄÖÜäöü]{4,}/.test(nz.slice(0, p))) { b = zeilenBetraege(z[i + 1]); roh = z[i + 1]; n = b.length > 0 && !ZEITRAUM_ZEILE.test(z[i + 1]); } }
      // Komma verloren („Verbrauch 81240 €“ statt 812,40 €, Fototest 03.12.2026): Schreibt der Brief Beträge sonst mit Cent (opt.cent), ist eine
      // ganze Zahl ab 4 Ziffern ohne Tausenderpunkt vor „€“ ein Lesefehler. Nicht raten (÷ 100), sondern leer lassen und als unsicher melden.
      if (opt.cent && b.length) {
        const kaputt = [...zahlNorm(roh).matchAll(/(?:^|[^\d.,])(\d{4,})(?=\s?(?:€|EUR\b|Euro\b))/g)].map((x) => +x[1]);
        if (kaputt.length) { b = b.filter((x) => kaputt.indexOf(x) < 0); if (!b.length) return { w: null, i, n, kaputt: true }; }
      }
      // Foto, Tabelle mit „Gesamt“ vorn und Personenspalten (opt.spalten Beträge je Zeile): Fehlt ein Betrag der Zeile, ist unklar, welcher
      // fehlt (Generator-Testsatz 07.12.2026: „Nebenkosten 49,50 49,50“ ohne Gesamt 99,00) – leer und unsicher
      if (opt.spalten && opt.vorn && b.length >= 2 && b.length < opt.spalten) return { w: null, i, n, kaputt: true };
      // Foto, Kopfzeile „Gesamt Person 1 Person 2“: Zwei verschiedene Beträge in der Zeile heißen, dass eine Personenspalte fehlt (Knick, Generator-
      // Testsatz 07.12.2026: „Regelbedarf 1.012,00 506,00“). Welcher Betrag die Summe ist, bleibt offen; die Summen gehen auch je Person auf: leer
      if (opt.kopfVorn && !opt.mehrPersonen && b.length === 2 && cent(b[0]) !== cent(b[1])) return { w: null, i, n, kaputt: true };
      // … ebenso ein einzelner Betrag in einer Tabelle mit mehreren Personenspalten: Er kann der Betrag einer Person sein (Generator-Testsatz:
      // „Kindergeld 86,34“, die übrigen Spalten „259,00 86,33 86,33“ eine Zeile tiefer). Nur wenn er mit genau einer Nachbarzeile aus Beträgen
      // eine aufgehende Zeile bildet (größter Betrag = Summe der übrigen), gilt der größte als „Gesamt“; sonst leer
      // Mehrere Personen: Eine vollständige Zeile hat mindestens drei Beträge, die als Summe aufgehen; zwei Beträge („506,00 506,00“) sind unvollständig
      if (opt.mehrPersonen && b.length >= 1 && !opt.erster && !ZEITRAUM_ZEILE.test(roh) && !(b.length >= 3 && (hinten(b) || vornS(b)))) { // nicht „Zeitraum | monatlicher Gesamtbetrag“ (eigene Tabelle)
        const pass = [];
        for (const j of [i - 1, i + 1]) {
          if (j < 0 || j >= z.length || !nurBetraege(z[j])) continue;
          const u = b.concat(zeilenBetraege(z[j])), mx = Math.max(...u);
          if (u.length >= 3 && Math.abs(summe(u) - 2 * Math.round(mx * 100)) <= 2) pass.push(mx);
        }
        if (pass.length === 1) return { w: pass[0], i, n: n || pass[0] !== b[0] };
        return { w: null, i, n, kaputt: true };
      }
      if (b.length) return { w: opt.erster ? b[0] : gesamt(b, opt.vorn), i, n: n || satz || !!(z.zus && z.zus.has(i)) || !!(z.zusA && z.zusA.has(i) && ab >= z.zusA.get(i)) };
    }
    return null;
  }
  // Zahl der Beträge je Zeile einer Tabelle mit „Gesamt“ vorn (häufigste Zahl unter den Zeilen, die vorn aufgehen), sonst 0
  function spaltenZahl(z) {
    const n = {}; for (const l of z) { const b = betraege(l); if (b.length >= 3 && vornS(b) && !b.every((x) => x === b[0])) n[b.length] = (n[b.length] || 0) + 1; }
    const k = Object.keys(n).sort((x, y) => n[y] - n[x])[0]; return k ? +k : 0;
  }
  // Foto quer fotografiert und vom Plugin ohne Lage-Ausgleich gelesen (bis die App Eckpunkte bekommt, Fototest M01 Seite 3, Generator-Testsatz):
  // Die Spalten einer Tabelle stehen dann als Zeilen da – eine Zeile mit drei oder mehr verschiedenen Bezeichnungen („Kindergeld Heizkosten
  // Nebenkosten Grundmiete Regelbedarf“) oder mindestens zwei Zeilen mit drei und mehr Beträgen, die keine Summe bilden. Dann keine Tabellenwerte.
  // ganze Wörter („Regelbedarfsstufe“ ist nicht „Regelbedarf“)
  // Fachwörter einer Tabellen-Kopfzeile; tabWorte(text) liefert die Treffer (Wort ohne das Zeichen davor)
  const TAB_WORT = /(^|[^A-Za-zÄÖÜäöüß])(Regelbedarfe?|Regelsatz|Grundmiete|Nebenkosten|Heizkosten|Gesamtbedarf|Zahlbetrag|Kindergeld|Gesamteinkommen|Jahreseinkommen|Höchstbetrag|Bruttokaltmiete|Wohnkosten|Vorauszahlung(?:en)?|Mehrbedarf|Warmwasser\w*|Grundsteuer|Müllabfuhr|Hausmeister|Gebäudeversicherung|Summe Ihrer)(?![A-Za-zÄÖÜäöüß])/gi;
  const tabWorte = (text) => { const out = []; let m; TAB_WORT.lastIndex = 0; while ((m = TAB_WORT.exec(text))) out.push(m[2]); return out; };
  // Ergebnis: Bereich [von, bis] der Zeilen um die Merkmale (mehrere Fotos stehen hintereinander; nur dieses Foto ist betroffen) oder null.
  // Auch zwei kurze Zeilen (kein Satz) mit je zwei Bezeichnungen („Heiz- und Warmwasserkosten … Ihre Vorauszahlungen“, Generator-Testsatz)
  function verdreht(z) {
    const a = [], b = [], c = [];
    z.forEach((l, i) => {
      const k = new Set(tabWorte(l).map((x) => x.toLowerCase().replace(/e$|en$/, ''))).size;
      if (k >= 3) a.push(i); else if (k === 2 && l.length <= 110 && !/[.!?]$/.test(l)) c.push(i);
      const x = betraege(l); if (x.length >= 3 && !hinten(x) && !vornS(x) && !x.every((y) => y === x[0])) b.push(i);
    });
    const m = a.concat(b.length >= 2 ? b : [], c.length >= 2 ? c : []);
    return m.length ? [Math.min(...m) - 25, Math.max(...m) + 25] : null;
  }
  // Kopfzeile einer Tabelle mit „Gesamt“ vor weiteren Spalten („Gesamt Person 1 Person 2“, „Gesamt Max Erika Kind“), ohne Beträge
  // (auch zerrissen: „Beträge in EUR Gesamt“ / „Person 1 Person 2“ in der nächsten Zeile)
  const PERS = /\bPerson\s*\d+|Antragsteller\w*|Partner\w*|\bKind\b/gi;
  const kopfGesamtVorn = (z) => z.some((l, i) => !betraege(l).length && l.length <= 80 && (/\bGesamt\s+[A-Za-zÄÖÜäöü]/.test(l) || (/\bGesamt\s*$/.test(l) && ((z[i + 1] || '') + ' ' + (z[i - 1] || '')).search(PERS) >= 0)));
  // mehrere Personenspalten: Zeilen mit „Gesamt“ vorn und mindestens zwei Personen, Kopfzeile mit zwei Personen, oder Kopfzeile „Gesamt …“ und
  // eine Zeile mit zwei verschiedenen Beträgen
  const mehrPersonenTab = (z, spalten, kopfVorn) => spalten >= 3 || (kopfVorn && z.some((l, i) => {
    if (!betraege(l).length && /\bGesamt\b/.test(l) && ((l + ' ' + (z[i + 1] || '') + ' ' + (z[i - 1] || '')).match(PERS) || []).length >= 2) return true;
    const b = betraege(l); return b.length === 2 && b[0] !== b[1];
  }));
  // Tabellenzeile „01.12.2026 bis 30.11.2027 1.868,00 EUR“ unter der Kopfzeile „Zeitraum | monatlicher Gesamtbetrag“: gehört sicher zum Stichwort
  const ZEITRAUM_ZEILE = /^(?:\S{0,2}\s*[|¦]\s*|\W{0,3})\d{1,2}\.\d{1,2}\.20\d{2}\s*(?:bis|-|–)\s*\d{1,2}\.\d{1,2}\.20\d{2}[\s|¦]+[\d.,\s€]*(?:EUR|Euro)?[\s|¦]*$/;
  // Schreibt der Brief Beträge mit Cent („1.240,00 €“)? Mindestens drei solche Beträge (für opt.cent in nachI)
  const mitCent = (text) => (zahlNorm(String(text || '')).match(/\d,\d{2}(?!\d)/g) || []).length >= 3;
  // Beträge einer Tabellenzeile. Die Texterkennung verliert in Tabellen oft das Komma („72500 241,67 241,67 241,66“). Ganze Zahlen mit
  // 3–6 Ziffern gelten nur dann als Cent-Beträge (725,00), wenn die Zeile damit als Summe aufgeht (Gesamt vorn oder hinten = Summe der übrigen).
  function zeilenBetraege(zl) {
    const b = betraege(zl);
    if (hinten(b) || vornS(b)) return b;
    const z = zahlNorm(zl), alt = []; let m, roh = 0;
    // Ganze Zahl nicht direkt nach Ziffer, Punkt oder Komma (früher Lookbehind): sonst an der nächsten Stelle weitersuchen, wie die Regex es täte
    const RE = new RegExp(BETRAG.source + '|(\\d{3,6})(?![\\d.,])', 'g');
    while ((m = RE.exec(z))) {
      if (m[4] != null && m.index > 0 && /[\d.,]/.test(z.charAt(m.index - 1))) { RE.lastIndex = m.index + 1; continue; }
      if (m[4] != null) { if (/^0\d/.test(m[4])) continue; alt.push(+m[4] / 100); roh++; continue; }
      const x = betraege(m[0]); if (x.length) alt.push(x[0]);
    }
    return roh && (hinten(alt) || vornS(alt)) ? alt : b;
  }
  // Tabellen aus PDF und Texterkennung: Bezeichnung über zwei Zeilen. Zwei Formen kommen vor:
  //  A) Beträge in der ersten Zeile, Rest der Bezeichnung darunter („Mehrbedarf 24,92 10,37 …“ / „Warmwassererzeugung“; pdftotext)
  //  B) Bezeichnung in ein oder zwei eigenen Zeilen, Beträge allein darunter („Mehrbedarf“ / „Warmwassererzeugung“ / „24,92 10,37 …“; pdf.js)
  // Daraus wird eine Zeile „Bezeichnung Beträge“; die übrigen Zeilen bleiben unverändert.
  const kurzLabel = (n) => !/\d/.test(n) && n.split(' ').length <= 3 && !/[:.!?]$/.test(n) && /^[A-Za-zÄÖÜäöüß]/.test(n);
  const nurBetraege = (n) => betraege(n).length > 0 && !/[A-Za-zÄÖÜäöüß]{2,}/.test(zahlNorm(n).replace(/EUR|Euro/g, ''));
  function zusammen(z) {
    const out = z.slice(); out.zus = new Set(); out.zusA = new Map(); // zus: Zeilen, in die Beträge aus Nachbarzeilen gezogen wurden; zusA: nur Bezeichnung angehängt

    for (let i = 0; i + 1 < z.length; i++) {
      // B
      if (kurzLabel(z[i]) && nurBetraege(z[i + 1])) { out[i] = z[i] + ' ' + z[i + 1]; out.zus.add(i); continue; }
      if (i + 2 < z.length && kurzLabel(z[i]) && kurzLabel(z[i + 1]) && nurBetraege(z[i + 2])) { out[i] = z[i] + ' ' + z[i + 1] + ' ' + z[i + 2]; out.zus.add(i); continue; }
      // A (nicht, wenn die Folgezeile selbst Bezeichnung von Beträgen darunter ist)
      const b = betraege(z[i]), n = z[i + 1];
      if (!b.length || !kurzLabel(n)) continue;
      // „Ihre Vorauszahlungen gesamt (12 x 150,00 €)“ / „Nachzahlung“: Klammer mit Faktor ist kein Tabellenbetrag (Fototest 03.12.2026)
      if (/\(\s*\d{1,2}\s*[x×]/i.test(z[i])) continue;
      if (i + 2 < z.length && (nurBetraege(z[i + 2]) || (kurzLabel(z[i + 2]) && i + 3 < z.length && nurBetraege(z[i + 3])))) continue;
      const p = zahlNorm(z[i]).search(/\d/);
      if (p <= 0) continue;
      // Nur die Bezeichnung wird ergänzt, der Betrag steht in der eigenen Zeile. Aus einer Nachbarzeile stammt er nur, wenn das Stichwort
      // erst im angehängten Teil steht (out.zusA: Beginn des angehängten Teils). Foto (Generator-Testsatz 07.12.2026): Die Zeile danach ist oft
      // eine fremde Bezeichnung („Gesamtbetrag Kinderzuschlag 252,00 EUR“ / „Dienstgebäude Öffnungszeiten“); der Betrag blieb sonst leer.
      const vorn = z[i].slice(0, p).trim();
      out[i] = vorn + ' ' + n + ' ' + z[i].slice(p).trim(); out.zusA.set(i, vorn.length);
    }
    return out;
  }
  // Datum des Bescheids nur aus eindeutigen Mustern: „Datum: 12.03.2026“, „Bescheid vom 12.03.2026“ oder das Datum im Briefkopf
  // („Musterstadt, den 12.03.2026“ oder nur das Datum in einer eigenen Zeile). Ein anderes Datum (Bewilligungszeitraum,
  // „Ihr Antrag vom“, Geburtsdatum) wäre falsch und verschöbe die Widerspruchsfrist; dann bleibt das Feld leer (bitte eintragen).
  function bescheidDatum(z0) {
    const z = z0.map(datumNorm);
    const D = '(\\d{1,2}\\.\\d{1,2}\\.20\\d{2})';
    // Texterkennung (tesseract, ML Kit) setzt oft Satzzeichen zwischen Stichwort und Datum: „Datum ‚08.02.2023“, „Datum. 08.02.2023“, „Datum: _08.02.2023“
    const LZ = '[\\s:.,;_|\'"‚‘’„“”`´-]*';
    // Wochentag vor dem Datum („Dienstag, 1. Dez. 2026“, „Di., 01.12.2026“; Prüfbibliothek [pb-brief-datum] 12.12.2026)
    const WT = '(?:(?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag|Mo|Di|Mi|Do|Fr|Sa|So)\\.?,?\\s+)?';
    const muster = [new RegExp('(?:^|[^\\wäöüß])(?:Datum|Bescheiddatum)' + LZ + WT + D, 'i'), new RegExp('\\bBescheid(?:es)?[\\s‚,\'"„“]*vom' + LZ + D, 'i')];
    const gut = (x) => { const d = x.match(DATUM); return d && gueltig(d) ? iso(d) : null; };
    // „mein Bescheid vom 12.03.2026 wird geändert“: Verweis auf einen früheren Bescheid, nicht das Datum dieses Briefs (Prüfung Schulden
    // 24.11.2026) – sonst wäre die Widerspruchsfrist scheinbar längst vorbei. Dann zählt der Briefkopf.
    const verweis = (zl) => /\b(?:mein(?:en|em|es)?|unser(?:en|em|es)?|Ihr(?:en|em|es)?|den|dem|des|der|diese[nms]?|o\.\s?g\.|genannte[nmr]?)\s+Bescheid(?:es)?\s+vom\b/i.test(zl) ||
      /\bBescheid(?:es)?\s+vom\s*\d{1,2}\.\d{1,2}\.20\d{2}.{0,60}\b(?:geändert|aufgehoben|ersetzt|zurückgenommen|abgeändert)\b/i.test(zl);
    for (const re of muster) for (const zl of z.slice(0, 40)) { if (re === muster[1] && verweis(zl)) continue; const m = zl.match(re); if (m && gut(m[1])) return gut(m[1]); }
    // Briefkopf als Spalten („Unser Zeichen   Datum“, darunter „64.4-412000   Frankfurt am Main,“ / „4125   03.06.2025“): Datum am Zeilenende
    // Auch „DATUM“ in Großbuchstaben (Vordruck-Kästchen, Mahnbescheid). Texterkennung liest den Infoblock zweispaltig: erst alle Bezeichnungen,
    // dann alle Werte; das Datum steht dann bis zu 8 Zeilen tiefer (Prüfung Musterbriefe 03.12.2026). Ab der 6. Zeile nur eine Zeile, die allein
    // aus dem Datum besteht. Abbruch bei Zeitraum, Geburts- oder Antragsdatum.
    for (let i = 0; i < Math.min(z.length, 60); i++) {
      if (!/(?:^|\s)Datum:?$/i.test(z[i])) continue;
      const fenster = z.slice(i + 1, i + 9);
      for (let j = 0; j < fenster.length; j++) {
        const zl = fenster[j];
        if (/bis|Zeitraum|geboren|Geburt|Antrag|\bvom\b|\bab\b|Beginn|für die Zeit|gültig/i.test(zl)) break; // Beginn/Zeitraum der Leistung: kein Briefdatum
        const m = zl.match(new RegExp((j < 5 ? '(?:^|\\s)' : '^' + LZ) + D + '$'));
        if (m && gut(m[1]) && gut(m[1]) <= heuteOrt()) return gut(m[1]);
      }
      // ML Kit nach Lage: Das Datum steht eine Zeile höher als „Datum“ (Spalte leicht versetzt; Fototest M15: „Max Beispiel 01.12.2026“ / „Datum“).
      // Nur ein Datum am Ende der Zeile davor, nicht nach „vom/bis/am“, kein Zeitraum, Antrag oder Geburtsdatum, nicht in der Zukunft.
      if (i > 0 && !/bis|Zeitraum|geboren|Geburt|Antrag|\bvom\b|\bam\b|\bab\b|Beginn|für die Zeit|gültig/i.test(z[i - 1])) {
        const m = z[i - 1].match(new RegExp('(?:^|\\s)' + D + '$'));
        if (m && gut(m[1]) && gut(m[1]) <= heuteOrt()) return gut(m[1]);
      }
    }
    const kopf = new RegExp('^(?:[A-ZÄÖÜ][\\wäöüß .()/-]{1,40},\\s*(?:(?:den|am)\\s+)?)?' + WT + LZ + D + '$');
    // Datum allein in der Zeile, aber die Zeile davor ist „Ihr Antrag vom“, „geboren am“ o. Ä. (Texterkennung bricht dort um): kein Briefdatum
    // Auch Beginn/Zeitraum der Leistung („Leistungen ab“, „Bewilligung für die Zeit“, „Beginn:“, „Zeitraum vom … bis“, „gültig ab“; Prüfrunde 3,
    // 13.12.2026: sonst wurde der Leistungsbeginn zum Briefdatum, Widerspruchsfrist falsch). Fehlerart „falsches Briefdatum (Zeitraum-/Beginn-Datum)“,
    // Test test/test-briefdatum-zeitraum.js.
    const davor = (i) => i > 0 && /(?:\bvom|\bam|\bbis|\bab|Antrag\w*|geboren|Geburts\w*|Zeitraum|Beginn\w*|für die Zeit|Zeit\s+vom|gültig|Stand)\s*:?$/i.test(z[i - 1]);
    // Ein Brief trägt kein späteres Datum als heute: Zukunftsdaten im Kopf sind Beginn oder Ende einer Leistung (wie oben beim Datum vor „Seite 1“)
    const heute = heuteOrt();
    for (let i = 0; i < Math.min(z.length, 15); i++) { const zl = z[i]; if (/bis|Zeitraum|geboren|Geburt|\bab\b|Beginn|für die Zeit|gültig|Stand\b/i.test(zl) || davor(i)) continue; const m = zl.match(kopf); if (m && gut(m[1]) && gut(m[1]) <= heute) return gut(m[1]); }
    // Kopf der Folgeseiten („Jobcenter Musterstadt · BG-Nummer … · Bescheid vom 01.12.2026 · Seite 2 von 3“), wenn Seite 1 kein Datum liefert
    // (Texterkennung verstümmelt den Infoblock, Fototest 03.12.2026). Nur eine Kopfzeile (mit Seitenangabe, Nummer/Zeichen oder Trennzeichen),
    // kein Verweis; nur wenn alle solchen Kopfzeilen dasselbe Datum nennen (eindeutig).
    // ML Kit liest den Infoblock in Blöcken: erst alle Bezeichnungen („Mein Zeichen“, „BG-Nummer“, „Datum“), viel später die Werte; das
    // Datum steht dann allein direkt vor „Seite 1 von 2“ (Fototest 03.12.2026). Nur wenn alle solchen Stellen dasselbe Datum nennen.
    const s1 = new Set();
    for (let i = 0; i + 1 < z.length; i++) if (/^Seite\s*1\s*von\s*\d+\s*$/i.test(z[i + 1])) {
      // nicht nach „vom“, „bis“, „geboren am“ (Zeitraum, Antrags- oder Geburtsdatum) und nie ein Datum in der Zukunft (Beginn oder Ende
      // der Bewilligung): Ein Brief trägt kein späteres Datum als heute (Prüfung PR #267, 03.12.2026)
      const m = z[i].match(/^\W{0,2}(\d{1,2}\.\d{1,2}\.20\d{2})\W{0,2}$/);
      if (m && gut(m[1]) && !davor(i) && gut(m[1]) <= heuteOrt()) s1.add(gut(m[1]));
    }
    if (s1.size === 1) return [...s1][0];
    const fk = new Set();
    for (const zl of z) {
      if (verweis(zl) || !/Seite\s*\d|nummer|Zeichen|\s[·•»|–—-]\s/i.test(zl)) continue;
      const m = zl.match(muster[1]); if (m && gut(m[1])) fk.add(gut(m[1]));
    }
    return fk.size === 1 ? [...fk][0] : null;
  }

  // ---------- Felder je Art (IDs der Prüfungen in „Brief prüfen“) ----------
  // Obergrenze oder Richtwert als Bezeichnung der Zeile („KdU-Obergrenze für eine Person 550,00“) ist nie der anerkannte Betrag; „pauschaler Richtwert“
  // in einer Erläuterungsspalte stört nicht
  // (auch nicht in einer Klammer „(bis zur Angemessenheitsgrenze)“)
  const GRENZE = /^[^(]*(?:Obergrenze|Höchst(?:betrag|grenze|satz|wert)|Angemessenheits(?:grenze|richtwert))|^(?:\S+er )?Richtwert|^[A-Za-zÄÖÜäöü]+[- ](?:Richtwert|Richtlinie|Grenze|Grenzwert)/i;
  // „Tatsächliche/Angemessene Kosten der Unterkunft …“: nur wenn keine andere Zeile den Betrag nennt (siehe ersatzUnterkunft)
  const ANDERS = /^(?:tatsächliche|angemessene)/i;
  const FELDER = {
    jc: {
      // Die Tabellenzeile (Bezeichnung am Anfang) geht vor einem Satz in der Begründung (Test [r9-prosa])
      'bs-b-regel': [[/Regelbedarf/i], { vor: [/^(?:Summe (?:der )?)?Regelbedarfe?\b/i], ohne: [/Mehrbedarf/i] }],
      'bs-b-ae': [[/Alleinerziehend/i]],
      'bs-b-schw': [[/Schwanger|werdende Mütter/i]],
      'bs-b-ww': [[/Warmwasser/i]],
      // Zeile „Mehrbedarf“ ohne erkennbare Art: kein eigenes Feld, die Prüfung fragt dann nach (Test [r9-mehrbedarf])
      'bs-b-mehr': [[/Mehrbedarf/i], { ohne: [/Alleinerzieh|schwanger|Warmwasser|Summe|Regelbedarf/i, /Ernährung|Schul|Eingliederung|Teilhabe|unabweisbar|Hygiene/i] }],
      // auch die Zeile „Unterkunft 475,00“ allein neben „Heizung 85,00“ (Paket 1, Punkt 2, Test [p1-zeilen]), nur mit genau einem Betrag in der Zeile
      // („Unterkunft 475,00 Nebenkosten 60,00“ ist nie die Unterkunft; Prüfung PR #420, N-E1): zeilenSummen() behandelt sie wie
      // „Kosten der Unterkunft“ ohne Heizung (Teilbetrag Miete, Summe nur mit bestätigtem Gesamtbedarf). Auch „Bedarf für Unterkunft“ und mit Aufzählungsstrich [kl3-brief]
      'bs-b-kdu': [[/Unterkunft und Heizung|Kosten der Unterkunft|Bedarfe für Unterkunft|^KdU\b|^(?:[-–•*·]\s*)?(?:(?:Bedarf|Kosten|Leistungen|Aufwendungen) für (?:die )?)?Unterkunft(?:skosten)?\b(?![^\n]*\d,\d\d[^\n]*\d,\d\d)/i], { vor: [/^(?:anerkannte|berücksichtigte)\S* .*(?:KdU\b|Unterkunft)|^Gesamt-?KdU\b/i], ohne: [/zuzüglich|zzgl|Ihre tatsächlichen (?:Aufwendungen|Kosten)/i, GRENZE, ANDERS] }],
      'bs-b-eink': [[/(?:anzurechnende|zu berücksichtigende)[sn]? (Gesamt)?einkommen|Einkommen (gesamt|insgesamt)\b/i], { ohne: [/Kindergeld/i] }],
      'bs-b-kg': [[/Kindergeld/i]],
      'bs-b-zahl': [[/Zahlbetrag|Auszahlungsbetrag|Auszahlung an Sie|Gesamtanspruch|Leistungsanspruch|monatliche[rn]? Gesamtbetrag/i]],
      'bs-heiz': [[/Heizkosten|Heizung\b/i], { ohne: [/Unterkunft und Heizung/i, /\bund Heizung\b/i, /zuzüglich|zzgl|insgesamt/i, /(?:inkl\.?|inklusive|einschließlich|einschl\.)\s+(?:der\s+)?Heiz/i, GRENZE, ANDERS], vor: [[/^(?:anerkannte|berücksichtigte)\S* Heizkosten\b/i], [/^Heizkosten\b/i]] }] // auch verlesen „Untcrkunft und Heizung“ (Generator-Testsatz)
    },
    sa: {
      'ga-b-regel': [[/Regelbedarf|Regelsatz/i], { vor: [/^(?:Summe (?:der )?)?(?:Regelbedarfe?|Regelsatz)\b/i], ohne: [/Mehrbedarf/i] }],
      'ga-b-g': [[/Merkzeichen G|Mehrbedarf.{0,20}\bG\b|Gehbehinderung/i]],
      'ga-b-ww': [[/Warmwasser/i]],
      'ga-b-mehr': [[/Mehrbedarf/i], { ohne: [/Merkzeichen G|Mehrbedarf.{0,20}\bG\b|Gehbehinderung|Warmwasser|Summe|Regelbedarf|Regelsatz/i, /Ernährung|Schul|Eingliederung|Teilhabe|unabweisbar|Hygiene/i] }],
      'ga-b-kdu': [[/Unterkunft und Heizung|Kosten der Unterkunft|Bedarfe für Unterkunft|^(?:[-–•*·]\s*)?(?:(?:Bedarf|Kosten|Leistungen|Aufwendungen) für (?:die )?)?Unterkunft(?:skosten)?\b(?![^\n]*\d,\d\d[^\n]*\d,\d\d)/i], { vor: [/^(?:anerkannte|berücksichtigte)\S* .*(?:KdU\b|Unterkunft)|^Gesamt-?KdU\b/i], ohne: [/zuzüglich|zzgl|Ihre tatsächlichen (?:Aufwendungen|Kosten)/i, GRENZE, ANDERS] }],
      'ga-b-eink': [[/anzurechnende[sn]? Einkommen|einzusetzende[sn]? Einkommen|Einkommen (gesamt|insgesamt)\b|Summe anrechenb(?:\.|are[sn]?) Einkommen/i]],
      // nicht „Altersrente (Zahlbetrag)“: Das ist Einkommen, nicht die Grundsicherung (Prüfung Musterbriefe 03.12.2026)
      'ga-b-zahl': [[/Zahlbetrag|Auszahlungsbetrag|Gesamtanspruch|monatliche[rn]? Leistung|^Lfd\.? Anspruch|laufende[rn]? Anspruch/i], { ohne: [/Rente|Pension|Einkommen/i] }],
      'ga-heiz': [[/Heizkosten|Heizung\b/i], { ohne: [/Unterkunft und Heizung/i, /\bund Heizung\b/i, /zuzüglich|zzgl|insgesamt/i, /(?:inkl\.?|inklusive|einschließlich|einschl\.)\s+(?:der\s+)?Heiz/i, GRENZE, ANDERS], vor: [[/^(?:anerkannte|berücksichtigte)\S* Heizkosten\b/i], [/^Heizkosten\b/i]] }]
    },
    wg: {
      // Der Höchstbetrag ist nur die Grenze; die zu berücksichtigende Miete (mit Heizkosten- und CO2-Komponente) geht vor
      'wg-b-miete': [[/Höchstbetrag|Miete \/ Belastung/i], { vor: [/zu berücksichtigende (Gesamt)?(Miete|Belastung)|berücksichtigungsfähige Miete/i] }],
      // „Gesamteinkommen“ allein ist im Bescheid oft der Jahreswert; der monatliche Wert geht vor
      'wg-b-eink': [[/Gesamteinkommen/i], { vor: [/monatliche[sn]? Gesamteinkommen/i], ohne: [/Jahres/i] }],
      'wg-b-wg': [[/Wohngeld (in Höhe( von)?|monatlich|beträgt)|monatliche[sn]? Wohngeld|Wohngeldbetrag/i], { ohne: [/Kosten|abgezogen/i] }],
      'wg-kalt': [[/Brutto\s?kalt\w{0,2}miete|Miete ohne Heizkosten/i]] // auch Lesefehler „Bruttokaltrmiete“ (Fototest M02)
    },
    fk: {
      'kz-b-bedarf': [[/Bedarf der Eltern|elterliche[rn]? Bedarf|Gesamtbedarf der Eltern/i], { vor: [/gesamte[rn]? Bedarf der Eltern|Gesamtbedarf der Eltern/i], ohne: [/Regelbedarf/i] }],
      // Brutto, Netto und Durchschnitt stehen vor dem angerechneten Betrag (dritte Runde, v2)
      'kz-b-eink': [[/Einkommen der Eltern|elterliche[sn]? Einkommen|zu berücksichtigende[sn]? Einkommen/i], { ohne: [/^(?!.*(?:zu berücksichtig|bereinigt|anzurechn|angerechn)).*(?:brutto|netto|durchschnitt)/i, /Mindesteinkommen/i] }],
      'kz-b-kiz': [[/Kinderzuschlag.{0,30}(insgesamt|monatlich|gesamt|in Höhe)|Gesamtbetrag Kinderzuschlag|^(?:Monatlicher Gesamtkinderzuschlag|Auszuzahlender Kinderzuschlag|Gesamtauszahlungsbetrag monatlich)\b/i], { ohne: [/höchst|(?:je|pro|jedes) Kind|Nachzahlung/i] }],
      // Wohnkosten insgesamt geht vor dem „Anteil der Eltern an den Wohnkosten“ (Prüfung Musterbriefe 03.12.2026)
      'kz-wohn': [[/Wohnkosten|Kosten für Unterkunft|Miete und Heizung/i], { vor: [/Wohnkosten (?:insgesamt|gesamt)|gesamte[nr]? Wohnkosten|Wohnkosten der Familie/i], ohne: [/Anteil/i, /\bEltern\b/i, /\bAnt[a-zäöü]{1,3}l\b/i] }] // auch verlesen „Antcil der Eltern“ (Generator-Testsatz)
    },
    vm: {
      'nk-voraus': [[/geleistete Vorauszahlung|Ihre Vorauszahlung|Vorauszahlungen? (gesamt|insgesamt)|abzüglich (der )?(vereinbarten |geleisteten )?(Nebenkosten|Betriebskosten)?vorauszahlung/i]],
      'nk-heiz': [[/^Heiz(ungs)?kosten\b/i], { vor: [/Heizkosten.{0,25}(Ihr|Anteil)|Ihr Anteil Heiz|Heiz- und Warmwasserkosten/i] }]
    }
  };
  // Nebenkosten: Posten mit Kosten für das Haus (erster Betrag) und Anteil (letzter Betrag)
  const POSTEN = /^(Grundsteuer|Müll\w*|Abfall\w*|Wasser\w*|Abwasser|Kaltwasser|Entwässerung|Niederschlagswasser|Straßenreinigung|Hausreinigung|Treppenhausreinigung|Gebäudereinigung|Hausmeister\w*|Garten\w*|Allgemeinstrom|Beleuchtung|Strom (allgemein|Treppenhaus)|Versicherung\w*|Gebäudeversicherung|Gebäude[ -]?(?:Haftpflicht[ -]?)?Versicherung|Haftpflicht\w*|Aufzug|Fahrstuhl|Schornstein\w*|Kabel\w*|Antenne|Ungeziefer\w*|Winterdienst|Verwaltung\w*|Instandhaltung\w*|Reparatur\w*|Bankgebühren|Porto|Rauchwarnmelder\w*|Wartung\w*)\b/i;

  // Regelbedarfsstufen aus den Werten der App (src/rules.js), nicht doppelt gepflegt: im Browser die gemeinsame Konstante Rules, in Node per require
  function regelbedarfe() {
    try { if (typeof Rules !== 'undefined' && Rules.RULES) return Object.values(Rules.RULES.regelbedarf); } catch (e) { /* weiter */ }
    try { return Object.values(require('../src/rules.js').RULES.regelbedarf); } catch (e) { return null; }
  }
  const cent = (x) => Math.round(x * 100);
  // Regelbedarfe der Eltern (Kinderzuschlag): allein Stufe 1, Paar 2 × Stufe 2 (Werte aus src/rules.js: erste Stufe, zweite Stufe)
  const require0 = (rb) => [rb[0], 2 * rb[1]];
  const rund2 = (x) => Math.round(x * 100) / 100;
  // Abgeleitete Werte (Opus-Prüfung 13.12.2026, Fehlerart „abgeleiteter Wert ohne Markierung“): Ein Wert, den SoLo aus zwei gelesenen Beträgen
  // ausrechnet (Einkommen ohne Kindergeld, Miete ohne Heizung), steht so nicht im Brief. Er ist immer „Bitte prüfen“ (vorschau.js), seine Herkunft
  // zeigt die Rechnung mit den gelesenen Beträgen. abl() trägt Wert, Rechnung und Markierung zusammen ein.
  const eur = (v) => { const [g, c] = rund2(v).toFixed(2).split('.'); return g.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + c; };
  function abl(out, id, a, op, b, na, nb) {
    const w = rund2(op === '+' ? a + b : a - b);
    out.felder[id] = w; out.hk[id] = na + ' ' + eur(a) + ' ' + (op === '+' ? '+' : '−') + ' ' + nb + ' ' + eur(b) + ' = ' + eur(w);
    if (out.abgeleitet.indexOf(id) < 0) out.abgeleitet.push(id);
    return w;
  }
  // Berechnungstabelle (Jobcenter, Sozialamt) auf Plausibilität prüfen (Fototest 03.12.2026: Texterkennung verrutscht Werte um eine Zeile,
  // „Regelsatz 380“ statt 563, „Unterkunft 1.083“ = Gesamtbedarf). Prüfungen, soweit die Werte da sind (Spielraum 1 Cent je Summand):
  //  1. Grundmiete + Nebenkosten + Heizkosten = Kosten der Unterkunft und Heizung
  //  2. Regelbedarf (+ Mehrbedarfe) + Unterkunft = Gesamtbedarf
  //  3. Gesamtbedarf − Einkommen = Zahlbetrag
  //  4. Sozialamt: Regelsatz ist eine Regelbedarfsstufe der App
  // Geht etwas nicht auf: alle Werte um eine Zeile nach oben bzw. unten verschoben versuchen; gehen damit alle (mindestens zwei) Prüfungen auf,
  // gilt die Verschiebung. Sonst bleiben Werte leer, die nur in nicht aufgehenden Prüfungen stehen (out.unsicher: bitte selbst prüfen).
  // Miete ohne Heizung: Grundmiete + Nebenkosten oder, wenn das fehlt, bestätigte Unterkunftskosten − Heizkosten.
  // Erstes Wort ähnlich wie „Kindergeld“ (Lesefehler „Kinergeld“, „Kindcrgeld“): höchstens 2 Zeichen anders (Levenshtein)
  function abstand(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  const kgZeile = (l) => { const w = (String(l).match(/^[^\s\d]+/) || [''])[0].toLowerCase(); return w.length >= 7 && abstand(w, 'kindergeld') <= 2; };
  // Zeile der Bezeichnung ohne eigenen Betrag (Tabellenzeile: kurz, kein Satzende), Reihenfolge wie nachI (opt.vor zuerst, opt.ohne)
  function stichZeile(z, muster, o) {
    o = o || {};
    if (o.vor) for (const v of Array.isArray(o.vor[0]) ? o.vor : [o.vor]) { const i = stichZeile(z, v, { ohne: o.ohne }); if (i >= 0) return i; }
    for (let i = 0; i < z.length; i++) {
      if (!muster.some((re) => re.test(z[i])) || (o.ohne && o.ohne.some((re) => re.test(z[i])))) continue;
      if (z[i].length <= 70 && !/[.!?]$/.test(z[i]) && !betraege(z[i]).length) return i;
    }
    return -1;
  }
  // Beträge allein in der Zeile vor bzw. nach Zeile i (ML Kit trennt Spalten: Bezeichnung und Betrag stehen auf getrennten Zeilen, der Betrag
  // oft eine Zeile höher, Fototest 03.12.2026: „742,18“ / „Einzusetzendes Einkommen“ / „340,82“ / „Zahlbetrag“): [{ w, j }]
  function nachbarBetraege(z, i, vorn, personen) {
    const c = [];
    for (const j of [i - 1, i + 1]) {
      if (j < 0 || j >= z.length || !nurBetraege(z[j]) || ZEITRAUM_ZEILE.test(z[j])) continue;
      // personen: Tabelle mit Personenspalten – nur ganze Zeilen, deren Summe aufgeht (ein einzelner Betrag kann einer Person gehören)
      const b = zeilenBetraege(z[j]); if ((b.length === 1 && !personen) || (b.length >= 3 && (hinten(b) || vornS(b)))) c.push({ w: gesamt(b, vorn), j });
    }
    return c;
  }
  // Foto: Bezeichnungen ohne eigenen Betrag mit Beträgen aus der Zeile davor oder danach versuchsweise verbinden. Gilt nur, wenn jede bestmögliche
  // Zuordnung (aufgehende Summen, jede Betragszeile höchstens einmal, keine Summe geht nicht auf) denselben Betrag nennt und eine Summe ihn
  // bestätigt. Sonst nichts (lieber leer als falsch). opts: { k: [{ w, j }] }, fest: Werte aus der eigenen Zeile. Ergebnis { k: Betrag } oder null.
  function nachbarnZuordnen(opts, fest, pruef) {
    const keys = Object.keys(opts); if (!keys.length || keys.length > 8) return null;
    let best = 0, loes = [];
    const rek = (idx, v, used) => {
      if (idx === keys.length) {
        const p = pruef(v).filter(([ks]) => ks.some((k) => k in opts && v[k] != null));
        if (!p.length || p.some((x) => !x[1])) return;
        const gut = new Set(); p.forEach(([ks]) => ks.forEach((k) => gut.add(k)));
        const sc = keys.filter((k) => v[k] != null && gut.has(k)).length;
        if (sc > best) { best = sc; loes = []; }
        if (sc === best) loes.push({ v: Object.assign({}, v), gut });
        return;
      }
      const k = keys[idx];
      rek(idx + 1, v, used);
      for (const c of opts[k]) if (!used.has(c.j)) { v[k] = c.w; used.add(c.j); rek(idx + 1, v, used); used.delete(c.j); delete v[k]; }
    };
    rek(0, Object.assign({}, fest), new Set());
    if (!best) return null;
    // unklar: In den bestmöglichen Zuordnungen stehen verschiedene Beträge – dann bleibt das Feld leer, auch wenn die Zeile danach allein aufginge
    const neu = {}, unklar = [];
    for (const k of keys) {
      const ws = loes.map((l) => (l.gut.has(k) ? l.v[k] : null));
      if (ws.every((w) => w != null && w === ws[0])) neu[k] = ws[0]; else if (new Set(ws.filter((w) => w != null)).size > 1) unklar.push(k);
    }
    return { neu, unklar };
  }
  function tabellePruefen(out, zz, zeile, vorn, text, naechste, mitC, foto, z0) {
    const jc = out.art === 'jc';
    const ID = jc ? { regel: 'bs-b-regel', kdu: 'bs-b-kdu', zahl: 'bs-b-zahl', heiz: 'bs-heiz', miete: 'bs-miete', eink: 'bs-b-eink', mehr: ['bs-b-ae', 'bs-b-schw', 'bs-b-ww', 'bs-b-mehr'] }
      : { regel: 'ga-b-regel', kdu: 'ga-b-kdu', zahl: 'ga-b-zahl', heiz: 'ga-heiz', miete: 'ga-miete', eink: 'ga-b-eink', mehr: ['ga-b-g', 'ga-b-ww', 'ga-b-mehr'] };
    const spalten = foto ? spaltenZahl(zz) : 0, kopfVorn = foto && kopfGesamtVorn(zz), mehrPersonen = foto && mehrPersonenTab(zz, spalten, kopfVorn);
    const hol = (muster, opt) => { const r = nachI(zz, muster, Object.assign({ vorn, cent: mitC, spalten, kopfVorn, mehrPersonen }, opt || {})); return r && r.w != null ? r : null; };
    const intern = {
      gm: hol([/Grundmiete|Kaltmiete|Nettokaltmiete/i], { ohne: [/zuzüglich|zzgl/i] }), nk: hol([/^Nebenkosten|kalte Nebenkosten|Betriebskosten/i]),
      ges: hol([/Gesamtbedarf|Bedarf insgesamt|Summe (?:der )?Bedarfe/i], { ohne: [/Eltern/i] }),
      // Jobcenter: Einkommen samt Kindergeld (Zahlbetrag = Gesamtbedarf − gesamtes Einkommen)
      ein: jc ? hol([/zu berücksichtigende[sn]? Gesamteinkommen|Einkommen (?:gesamt|insgesamt)|anzurechnende[sn]? Einkommen/i]) : null
    };
    const pos = {}, wert = {}, unten = {};
    for (const k of ['regel', 'kdu', 'zahl', 'heiz']) if (out.felder[ID[k]] != null) { wert[k] = out.felder[ID[k]]; pos[k] = zeile[ID[k]]; unten[k] = naechste[ID[k]]; }
    if (!jc && out.felder[ID.eink] != null) { wert.ein = out.felder[ID.eink]; pos.ein = zeile[ID.eink]; unten.ein = naechste[ID.eink]; }
    for (const k of ['gm', 'nk', 'ges', 'ein']) if (intern[k]) { wert[k] = intern[k].w; pos[k] = intern[k].i; unten[k] = intern[k].n; }
    let mehr = ID.mehr.reduce((a, id) => a + (out.felder[id] || 0), 0);
    const rbs = jc ? null : regelbedarfe();
    const gleich = (a, b, n) => Math.abs(cent(a) - cent(b)) <= n;
    let mieteAusUnt = null; // Miete ohne Heizung aus „Kosten der Unterkunft“
    const pruef = (v) => [
      ['gm', 'nk', 'heiz', 'kdu'].every((k) => v[k] != null) ? [['gm', 'nk', 'heiz', 'kdu'], gleich(v.gm + v.nk + v.heiz, v.kdu, 3)] : null,
      ['regel', 'kdu', 'ges'].every((k) => v[k] != null) ? [['regel', 'kdu', 'ges'], gleich(v.regel + v.kdu + mehr, v.ges, 3)] : null,
      ['ges', 'ein', 'zahl'].every((k) => v[k] != null) ? [['ges', 'ein', 'zahl'], gleich(v.ges - v.ein, v.zahl, 2)] : null,
      rbs && v.regel != null ? [['regel'], rbs.some((r) => gleich(r, v.regel, 0))] : null
    ].filter(Boolean);
    if (foto) {
      // Beträge in der Zeile vor oder nach ihrer Bezeichnung (siehe nachbarnZuordnen)
      const F = FELDER[out.art];
      const M = { regel: F[ID.regel], kdu: F[ID.kdu], zahl: F[ID.zahl], heiz: F[ID.heiz], gm: [[/Grundmiete|Kaltmiete|Nettokaltmiete/i]], nk: [[/^Nebenkosten|kalte Nebenkosten|Betriebskosten/i]],
        ges: [[/Gesamtbedarf|Bedarf insgesamt|Summe (?:der )?Bedarfe/i], { ohne: [/Eltern/i] }], ein: jc ? [[/zu berücksichtigende[sn]? Gesamteinkommen|Einkommen (?:gesamt|insgesamt)|anzurechnende[sn]? Einkommen/i]] : F[ID.eink] };
      const opts = {}, fest = {}, lz = {};
      for (const [k, [muster, o]] of Object.entries(M)) {
        if (wert[k] != null && !unten[k]) { fest[k] = wert[k]; continue; }
        // in den Zeilen vor zusammen(): dort hängt ein Betrag der Nachbarzeile noch nicht an der Bezeichnung (gleiche Zeilennummern)
        const i = stichZeile(z0, muster, o); if (i < 0) continue;
        const c = nachbarBetraege(z0, i, vorn, mehrPersonen); if (c.length) { opts[k] = c; lz[k] = i; }
      }
      const nbz = nachbarnZuordnen(opts, fest, pruef), nb = nbz ? nbz.neu : {};
      for (const k of nbz ? nbz.unklar : []) {
        delete wert[k];
        const id = { regel: ID.regel, kdu: ID.kdu, zahl: ID.zahl, heiz: ID.heiz, ein: jc ? 'bs-b-eink' : ID.eink }[k];
        if (id) { delete out.felder[id]; if (out.unsicher.indexOf(id) < 0) out.unsicher.push(id); }
      }
      for (const [k, w] of Object.entries(nb)) {
        wert[k] = w; unten[k] = false; pos[k] = lz[k];
        if (['regel', 'kdu', 'zahl', 'heiz'].includes(k)) out.felder[ID[k]] = w;
        if (k === 'ein' && !jc) out.felder[ID.eink] = w;
        // Jobcenter: „zu berücksichtigendes Gesamteinkommen“ enthält das Kindergeld; ohne gelesenes Kindergeld (Zeile vorhanden) bleibt das Feld leer
        if (k === 'ein' && jc && out.felder['bs-b-eink'] == null) {
          const kgDa = z0.some(kgZeile);
          if (!kgDa) out.felder['bs-b-eink'] = w; else if (out.felder['bs-b-kg'] != null && !naechste['bs-b-kg'] && w - out.felder['bs-b-kg'] >= 0) abl(out, 'bs-b-eink', w, '-', out.felder['bs-b-kg'], 'Gesamteinkommen', 'Kindergeld');
          if (out.felder['bs-b-eink'] != null) { const u = out.unsicher.indexOf('bs-b-eink'); if (u >= 0) out.unsicher.splice(u, 1); }
        }
        const id = { regel: ID.regel, kdu: ID.kdu, zahl: ID.zahl, heiz: ID.heiz, ein: jc ? 'bs-b-eink' : ID.eink }[k];
        const cj = opts[k].find((c) => c.w === w);
        if (id && out.felder[id] != null && cj && out.abgeleitet.indexOf(id) < 0) out.hk[id] = z0[lz[k]] + ' · ' + z0[cj.j]; // Herkunft: Bezeichnung und Betragszeile
        if (id && id !== 'bs-b-eink') { zeile[id] = lz[k]; const u = out.unsicher.indexOf(id); if (u >= 0) out.unsicher.splice(u, 1); }
      }
    }
    if (!foto) personenSpalten();
    zeilenSummen();
    // Spalten je Person ohne Spalte „Gesamt“ (Berechnungsbogen Jobcenter Ingolstadt, ingolstadt.de, abgerufen 20.12.2026; Test [r9-muster]): Die letzte Spalte
    // ist nur der Betrag einer Person. Summe der Spalten (auch Mehrbedarf) nur, wenn die Bedarfe zusammen eine einzeln stehende Gesamtsumme ergeben; sonst
    // alle Felder leer und nachfragen. Spalten mit Beträgen über Stufe 1 („bisher | neu“, „2 x 506 = 1.012“) sind keine Personen, dort bleibt alles wie gelesen
    function personenSpalten() {
      let stufe1 = 563; try { stufe1 = Rules.RULES.regelbedarf.alleinstehend; } catch (e) { /* Regeln nicht geladen */ }
      const offen = (b) => b.length >= 2 && !hinten(b) && !vornS(b) && !(vorn && b.length >= 3), su = (b) => rund2(b.reduce((x, y) => x + y, 0));
      const roh = (w, i, u) => (w == null || i == null || u ? [] : zeilenBetraege(zz[i] || ''));
      const rb = roh(wert.regel, pos.regel, unten.regel); if (!offen(rb) || rb.some((x) => x > stufe1) || rb.every((x) => x === stufe1)) return;
      const viele = (b) => b.length === rb.length || offen(b), reihe = (w, i, u) => { const b = roh(w, i, u); return viele(b) ? su(b) : w; };
      const von = (k) => reihe(wert[k], pos[k], unten[k]), feld = (id) => reihe(out.felder[id], zeile[id], naechste[id]), setz = (id, w, name) => { if (w != null && w !== out.felder[id]) abl(out, id, out.felder[id], '+', rund2(w - out.felder[id]), name, 'andere Personen'); };
      const mb = ID.mehr.filter((id) => out.felder[id] != null), mSu = mb.reduce((x, id) => x + feld(id), 0), gm = von('gm'), nk = von('nk'), hz = von('heiz');
      const kd = wert.kdu != null ? von('kdu') : gm != null && hz != null ? rund2(gm + (nk || 0) + hz) : null;
      const ges = zz.filter((x) => /Gesamtbedarf|Bedarf insgesamt|Summe (?:der )?(?:festgestellten )?Bedarfe?/i.test(x) && !/Eltern/i.test(x)).map((x) => zeilenBetraege(x)).filter((b) => b.length === 1).map((b) => b[0]);
      // Mehrbedarf ohne eigenes Feld (z. B. „Mehrbedarf Ernährung“) in Spalten je Person (Paket 1, Punkt 8, Test [p1-spalten]): zählt für die Summe
      // mit, bekommt aber kein Feld (die Prüfung fragt dann nach, zeileFehlt in bescheid-sgb2.js)
      const mbZ = mb.map((id) => zeile[id]), extra = rund2(zz.filter((x, i) => /^Mehrbedarf/i.test(x) && !/Summe|gesamt/i.test(x) && mbZ.indexOf(i) < 0).map((x) => zeilenBetraege(x)).filter((b) => b.length).reduce((x, b) => x + (viele(b) ? su(b) : b[b.length - 1]), 0));
      const g = kd == null ? null : ges.find((x) => gleich(su(rb) + mSu + kd, x, 6) || (extra > 0 && gleich(su(rb) + mSu + extra + kd, x, 6))), kgId = 'bs-b-kg';
      if (g != null) {
        setz(ID.regel, su(rb), 'Regelbedarf'); wert.regel = su(rb);
        mb.forEach((id) => setz(id, feld(id), 'Mehrbedarf')); mehr = rund2(mSu);
        if (hz != null) { setz(ID.heiz, hz, 'Heizkosten'); wert.heiz = hz; }
        if (kd !== wert.kdu) { const m = gm != null ? rund2(gm + (nk || 0)) : rund2(kd - (hz || 0)); abl(out, ID.kdu, m, '+', rund2(kd - m), 'Miete', 'Heizkosten'); wert.kdu = kd; if (pos.kdu == null) { pos.kdu = pos.heiz; unten.kdu = false; } }
        if (gm != null) { wert.gm = gm; if (nk != null) wert.nk = nk; mieteAusUnt = rund2(gm + (nk || 0)); }
        wert.ges = g;
        if (jc) setz(kgId, feld(kgId), 'Kindergeld');
        setz(ID.zahl, feld(ID.zahl), 'Zahlbetrag'); if (wert.zahl != null && out.felder[ID.zahl] != null) wert.zahl = out.felder[ID.zahl];
      } else {
        for (const k of ['regel', 'heiz', 'kdu', 'gm', 'nk', 'zahl']) if (viele(roh(wert[k], pos[k], unten[k]))) { if (ID[k]) weg1(ID[k]); for (const m of [wert, pos, unten]) delete m[k]; }
        for (const id of mb.concat(jc ? [kgId] : [])) if (viele(roh(out.felder[id], zeile[id], naechste[id]))) { if (mb.includes(id)) mehr = rund2(mehr - out.felder[id]); weg1(id); }
        delete out.felder[ID.miete];
      }
      // Einkommen je Person: kann das Kindergeld enthalten, darum nie summieren
      if (viele(roh(out.felder[ID.eink], zeile[ID.eink], naechste[ID.eink]))) { weg1(ID.eink); if (!jc) for (const m of [wert, pos, unten]) delete m.ein; }
      function weg1(id) { delete out.felder[id]; if (out.unsicher.indexOf(id) < 0) out.unsicher.push(id); }
    }
    // Mehrere Zeilen derselben Art (sechste Runde, Fund 1, Test [r9-zeilen]): „Kosten der Unterkunft“ ohne Heizung neben eigener Zeile „Heizkosten“,
    // Regelbedarf oder Kindergeld je Person in eigener Zeile. Summe nur, wenn Gesamtbedarf bzw. Zahlbetrag sie bestätigt; sonst ist „Kosten der
    // Unterkunft“ ohne „Heizung“ nur die Miete (Teilbetrag), nie der Gesamtbetrag
    function zeilenSummen() {
      if (wert.kdu != null && unten.kdu) return;
      const kgId = 'bs-b-kg', kg = jc && out.felder[kgId] != null ? out.felder[kgId] : null, eink = jc ? (out.felder['bs-b-eink'] != null ? out.felder['bs-b-eink'] : null) : wert.ein != null ? wert.ein : null;
      const alle = (re, ohne) => zz.filter((x) => re.test(x) && !ohne.test(x)).map((x) => zeilenBetraege(x)).filter((b) => b.length).map((b) => gesamt(b, vorn));
      const wahl = (w, liste) => { const su = rund2(liste.reduce((a, b) => a + b, 0)); return liste.length > 1 && liste.length <= 10 && su !== w ? [w, su] : [w]; };
      const sumRb = alle(/^Summe (?:der )?Regelbedarfe?\b/i, /Mehrbedarf/i); // eigene Summenzeile geht vor den Zeilen je Person
      if (wert.regel != null && sumRb.length === 1 && sumRb[0] !== wert.regel) { wert.regel = out.felder[ID.regel] = sumRb[0]; delete out.hk[ID.regel]; pos.regel = zeile[ID.regel] = zz.findIndex((x) => /^Summe (?:der )?Regelbedarfe?\b/i.test(x)); }
      const nurUnt = wert.kdu != null && wert.heiz != null && pos.kdu != null && !/heiz/i.test(zz[pos.kdu] || '') && !(wert.gm != null && gleich(wert.gm + (wert.nk || 0) + wert.heiz, wert.kdu, 3));
      const R = wert.regel == null ? [null] : sumRb.length === 1 ? [wert.regel] : wahl(wert.regel, alle(/^Regel(?:bedarf|satz|leistung)/i, /Mehrbedarf|Summe|gesamt/i)), K = wert.kdu == null ? [null] : nurUnt ? [wert.kdu, rund2(wert.kdu + wert.heiz)] : [wert.kdu], G = kg == null ? [null] : wahl(kg, alle(/^Kindergeld/i, /Summe|gesamt/i));
      // Der Sofortzuschlag steckt oft im Zahlbetrag: gelesene Zeile, ohne Zeile ein Vielfaches von 25 € nur, wenn auch der Gesamtbedarf passt
      const sz = jc ? rund2(alle(/^Sofortzuschlag/i, /Summe|gesamt/i).reduce((x, y) => x + y, 0)) : 0;
      const ok = (a, k, g) => {
        if (a == null || k == null) return false;
        const t = []; if (wert.ges != null) t.push(gleich(a + mehr + k, wert.ges, 3));
        if (wert.zahl != null && eink != null) { const r = Math.max(0, a + mehr + k - eink - (g || 0)), d = wert.zahl - r, n = Math.round(d / 25); t.push(gleich(r, wert.zahl, 3) || sz > 0 && gleich(r + sz, wert.zahl, 3) || jc && !sz && t[0] === true && n >= 1 && n <= 10 && gleich(d, n * 25, 1)); }
        return t.length > 0 && t.every(Boolean);
      };
      let gefunden = null; for (const a of R) for (const k of K) for (const g of G) if (!gefunden && ok(a, k, g)) gefunden = [a, k, g];
      if (gefunden) {
        const [a, k, g] = gefunden;
        if (a !== wert.regel) { abl(out, ID.regel, wert.regel, '+', rund2(a - wert.regel), 'Regelbedarf', 'weitere Zeilen Regelbedarf'); wert.regel = a; }
        if (g !== kg) abl(out, kgId, kg, '+', rund2(g - kg), 'Kindergeld', 'weitere Zeilen Kindergeld');
        if (k !== wert.kdu) { if (wert.gm == null) wert.gm = wert.kdu; abl(out, ID.kdu, wert.kdu, '+', wert.heiz, 'Kosten der Unterkunft', 'Heizkosten'); wert.kdu = k; mieteAusUnt = wert.gm; }
      } else {
        // Mehrere Zeilen, aber keine Summe bestätigt: nie die erste Zeile als Gesamtbetrag behalten, lieber leer und nachfragen
        // Ausnahme: überall der Betrag der Stufe 1 (also nur eine Person): Summe und Aufgliederung oder zwei Zeiträume
        let stufe1 = 563; try { stufe1 = Rules.RULES.regelbedarf.alleinstehend; } catch (e) { /* Regeln nicht geladen */ }
        if (R.length > 1 && !(wert.regel === stufe1 && alle(/^Regel(?:bedarf|satz|leistung)/i, /Mehrbedarf|Summe|gesamt/i).every((x) => x === stufe1))) { delete out.felder[ID.regel]; delete wert.regel; delete pos.regel; delete unten.regel; out.unsicher.push(ID.regel); }
        if (G.length > 1) { delete out.felder[kgId]; out.unsicher.push(kgId); }
      }
      if (!gefunden && nurUnt) { mieteAusUnt = wert.kdu; delete out.felder[ID.kdu]; delete wert.kdu; delete pos.kdu; delete unten.kdu; }
    }
    let p = pruef(wert);
    if (p.some((x) => !x[1])) {
      for (const d of [1, -1]) {
        const v2 = {};
        for (const k of Object.keys(pos)) { const i = pos[k] + d; if (i < 0 || i >= zz.length) continue; const b = zeilenBetraege(zz[i]); if (b.length) v2[k] = gesamt(b, vorn); }
        const p2 = pruef(v2);
        if (p2.length >= 2 && p2.length >= p.length && p2.every((x) => x[1])) {
          for (const k of Object.keys(wert)) delete wert[k];
          Object.assign(wert, v2); p = p2; for (const k of Object.keys(unten)) unten[k] = false;
          for (const k of ['regel', 'kdu', 'zahl', 'heiz']) { if (v2[k] != null) out.felder[ID[k]] = v2[k]; else delete out.felder[ID[k]]; }
          if (!jc) { if (v2.ein != null) out.felder[ID.eink] = v2.ein; else delete out.felder[ID.eink]; }
          break;
        }
      }
    }
    const gut = new Set(), schlecht = new Set();
    for (const [ks, ok] of p) ks.forEach((k) => (ok ? gut : schlecht).add(k));
    // Betrag nicht in der Zeile des Stichworts, sondern darunter (Texterkennung trennt Bezeichnungen und Beträge in Spalten, Fototest
    // 03.12.2026: „Kosten der Unterkunft und Heizung“ / „1.083,00“ = Gesamtbedarf): nur mit bestandener Prüfung übernehmen
    // Text aus PDF oder eingefügt (kein Foto): Ein Wert in der Zeile seines Stichworts bleibt, auch wenn eine Summe nicht aufgeht. Dann hat
    // der Bescheid meist nur weitere Posten (Mehrbedarf Ernährung, Beiträge zur Krankenversicherung, Aufrechnung, Paar-Regelsatz), der Wert ist
    // richtig gelesen (Prüfung PR #267, 03.12.2026). Beim Foto bleibt es streng: lieber leer als falsch.
    const weg = [...new Set([...(foto ? schlecht : [...schlecht].filter((k) => unten[k])), ...Object.keys(wert).filter((k) => unten[k])])].filter((k) => !gut.has(k));
    for (const k of weg) {
      if (k === 'gm' || k === 'nk') { delete wert[k]; continue; }
      const id = k === 'ein' ? (jc ? null : ID.eink) : ID[k];
      delete wert[k];
      if (id) { delete out.felder[id]; out.unsicher.push(id); }
    }
    // Miete ohne Heizung
    // Foto: Fehlt „Nebenkosten“, kann auch nur das Wort verlesen sein („Nebnkosten“) oder die Zeile fehlen (Generator-Testsatz 07.12.2026: Miete
    // = Grundmiete allein, zu niedrig). Dann gilt „ohne Nebenkosten“ nur, wenn Grundmiete + Heizkosten = Unterkunft aufgeht.
    const ohneNk = !/Nebenkosten|Betriebskosten/i.test(text) && (!foto || (wert.gm != null && wert.heiz != null && wert.kdu != null && gleich(wert.gm + wert.heiz, wert.kdu, 2)));
    if (mieteAusUnt != null) out.felder[ID.miete] = mieteAusUnt;
    else if (wert.gm != null && wert.nk != null) abl(out, ID.miete, wert.gm, '+', wert.nk, 'Grundmiete', 'Nebenkosten');
    else if (wert.gm != null && ohneNk) out.felder[ID.miete] = wert.gm; // steht so im Brief (keine Nebenkosten), kein abgeleiteter Wert
    else if (wert.kdu != null && wert.heiz != null && gut.has('kdu') && wert.heiz < wert.kdu) abl(out, ID.miete, wert.kdu, '-', wert.heiz, 'Unterkunft und Heizung', 'Heizkosten');
    else if (wert.gm != null || schlecht.has('gm') || schlecht.has('nk')) out.unsicher.push(ID.miete);
    // bestätigte Felder (für lies1 mit opt.foto)
    return new Set([...gut].map((k) => (k === 'ein' ? (jc ? null : ID.eink) : ID[k])).filter(Boolean));
  }

  // ---------- Zeilen nach Lage im Foto (Auftrag Fotoerkennung 07.12.2026) ----------
  // ML Kit liefert Zeilen in Blöcken: erst alle Bezeichnungen einer Tabelle, dann die Beträge. Mit den vier Eckpunkten jeder Zeile (cornerPoints,
  // im Uhrzeigersinn ab oben links der Schrift) werden Bezeichnung und Betrag hier über die gleiche Zeilenhöhe zusammengeführt.
  // stuecke: [{ t, p: [x0, y0, x1, y1, x2, y2, x3, y3] }] oder [{ t, box: [links, oben, rechts, unten] }]. Ergebnis: Zeilen (Text) von oben nach unten.
  //  1. Laufrichtung der Schrift: gewichtetes Mittel der Richtung aller langen Zeilen, jeder Winkel (auch quer oder kopfüber fotografiert).
  //  2. Perspektive: Die Schräglage ändert sich von oben nach unten; sie wird aus den langen Zeilen (Fließtext) als Gerade über die Höhe
  //     geschätzt. Jede Zeile wird entlang dieser örtlichen Schräglage auf den linken Rand zurückgeführt (Bezugshöhe).
  //  3. Gleiche Bezugshöhe (Abstand höchstens die halbe Zeilenhöhe) = eine Zeile. Stehen dabei zwei Stücke in derselben Spalte (überlappen
  //     waagerecht), sind zwei Zeilen zusammengeraten: Sie werden nach der Höhe getrennt. Ein Stück, das fast gleich nah an zwei Zeilen liegt,
  //     bleibt eine eigene Zeile (im Zweifel nicht zuordnen: Ein Betrag allein in einer Zeile gilt beim Foto nur mit bestandener Prüfung).
  // Stücke ohne Lage kommen in der gelieferten Reihenfolge ans Ende.
  function zeilenNachLage(stuecke) {
    const S = [], ohne = [];
    for (const s of stuecke || []) {
      const t = s && s.t != null ? String(s.t).replace(/\s+/g, ' ').trim() : '';
      if (!t) continue;
      let p = s.p;
      if (!p && Array.isArray(s.box) && s.box.length === 4) { const [l, o, r, u] = s.box; p = [l, o, r, o, r, u, l, u]; }
      if (!Array.isArray(p) || p.length < 8 || p.slice(0, 8).some((v) => typeof v !== 'number' || !isFinite(v))) { ohne.push(t); continue; }
      const w = Math.hypot(p[2] - p[0], p[3] - p[1]), h = Math.max(1, Math.hypot(p[6] - p[0], p[7] - p[1]));
      S.push({ t, p, w, h, a: Math.atan2(p[3] - p[1], p[2] - p[0]) });
    }
    if (!S.length) return ohne;
    // 1. Laufrichtung
    let lang = S.filter((s) => s.w >= 3 * s.h); if (lang.length < 3) lang = S;
    let sx = 0, sy = 0; for (const s of lang) { sx += Math.cos(s.a) * s.w; sy += Math.sin(s.a) * s.w; }
    const a0 = Math.atan2(sy, sx), c = Math.cos(-a0), sn = Math.sin(-a0);
    for (const s of S) {
      const q = [0, 1, 2, 3].map((i) => [s.p[2 * i] * c - s.p[2 * i + 1] * sn, s.p[2 * i] * sn + s.p[2 * i + 1] * c]);
      s.x1 = Math.min(q[0][0], q[3][0]); s.x2 = Math.max(q[1][0], q[2][0]);
      s.yl = (q[0][1] + q[3][1]) / 2; s.yr = (q[1][1] + q[2][1]) / 2; s.ym = (s.yl + s.yr) / 2;
    }
    // 2. örtliche Schräglage (Steigung) als Gerade über die Höhe aus den langen Zeilen; Ausreißer (Knick, Stempel) nach einem ersten Durchgang weg
    const hMed = S.map((s) => s.h).sort((x, y) => x - y)[Math.floor(S.length / 2)];
    let L = S.filter((s) => s.x2 - s.x1 >= 6 * s.h).map((s) => ({ y: s.ym, m: (s.yr - s.yl) / (s.x2 - s.x1) }));
    let m0 = 0, m1 = 0, yq = 0;
    const passe = (pkt) => {
      const n = pkt.length; if (!n) return;
      yq = pkt.reduce((x, k) => x + k.y, 0) / n; const mq = pkt.reduce((x, k) => x + k.m, 0) / n;
      const vy = pkt.reduce((x, k) => x + (k.y - yq) * (k.y - yq), 0);
      m1 = n >= 4 && vy > 0 ? pkt.reduce((x, k) => x + (k.y - yq) * (k.m - mq), 0) / vy : 0; m0 = mq;
    };
    passe(L);
    if (L.length >= 4) {
      const res = L.map((k) => Math.abs(k.m - (m0 + m1 * (k.y - yq)))), med = res.slice().sort((x, y) => x - y)[Math.floor(res.length / 2)];
      L = L.filter((k, i) => res[i] <= Math.max(3 * med, 0.002)); passe(L);
    }
    const steig = (y) => Math.max(-0.15, Math.min(0.15, m0 + m1 * (y - yq)));
    const X0 = Math.min(...S.map((s) => s.x1));
    for (const s of S) s.yb = s.yl - steig(s.yl) * (s.x1 - X0);
    // 3. Zeilen bilden
    S.sort((x, y) => x.yb - y.yb);
    const gruppen = []; let cur = [S[0]];
    for (let i = 1; i < S.length; i++) {
      const s = S[i], v = cur[cur.length - 1];
      if (s.yb - v.yb <= 0.5 * Math.min(s.h, v.h, hMed * 1.5)) cur.push(s); else { gruppen.push(cur); cur = [s]; }
    }
    gruppen.push(cur);
    const ueber = (x, y) => Math.min(x.x2, y.x2) - Math.max(x.x1, y.x1) > 0.2 * Math.min(x.x2 - x.x1, y.x2 - y.x1, x.h);
    const reihen = [];
    for (const g of gruppen) {
      const k = Math.max(...g.map((s) => g.filter((x) => ueber(s, x)).length));
      if (k <= 1) { reihen.push(g); continue; }
      // zusammengeratene Zeilen trennen: k Mitten (Quantile), dann zuordnen und Mitten neu berechnen
      const ys = g.map((s) => s.yb).sort((x, y) => x - y);
      let mit = Array.from({ length: k }, (_, i) => ys[Math.round(i * (ys.length - 1) / (k - 1))]);
      for (let it = 0; it < 6; it++) {
        const summe = mit.map(() => [0, 0]);
        for (const s of g) { let b = 0; mit.forEach((m, i) => { if (Math.abs(s.yb - m) < Math.abs(s.yb - mit[b])) b = i; }); summe[b][0] += s.yb; summe[b][1]++; }
        mit = mit.map((m, i) => (summe[i][1] ? summe[i][0] / summe[i][1] : m));
      }
      const neu = mit.map(() => []), allein = [];
      for (const s of g) {
        const d = mit.map((m) => Math.abs(s.yb - m)), o = d.map((x, i) => i).sort((x, y) => d[x] - d[y]);
        if (d[o[1]] - d[o[0]] < 0.3 * s.h) allein.push(s); else neu[o[0]].push(s);
      }
      // in einer Zeile höchstens ein Stück je Spalte: weitere (weiter von der Mitte entfernt) bleiben allein
      neu.forEach((r1, i) => {
        r1.sort((x, y) => Math.abs(x.yb - mit[i]) - Math.abs(y.yb - mit[i]));
        const gut = [];
        for (const s of r1) (gut.some((x) => ueber(x, s)) ? allein : gut).push(s);
        if (gut.length) reihen.push(gut);
      });
      allein.forEach((s) => reihen.push([s]));
    }
    const mitte = (r1) => r1.reduce((x, s) => x + s.yb, 0) / r1.length;
    reihen.sort((x, y) => mitte(x) - mitte(y));
    return reihen.map((r1) => r1.sort((x, y) => x.x1 - y.x1).map((s) => s.t).join(' ')).concat(ohne);
  }

  // Zwei Durchläufe der Texterkennung je Foto (src/app.js: Seitenaufteilung automatisch und eine Spalte, PSM 3 und 4) stehen mit unsichtbaren
  // Marken (U+2064 + U+2061/2062/2063, in Briefen nicht vorkommend) hintereinander: zweiDurchlaeufe(t1, t2). Gelesen wird der ganze Text;
  // ein Wert, den die Durchläufe verschieden lesen, bleibt leer und gilt als unsicher (Fototest 03.12.2026: lieber leer als falsch).
  // Mehrere Fotos hintereinander: jedes mit eigenen Marken; Seiten ohne zweiten Durchlauf zählen in beiden Fassungen.
  const DL = ['\u2064\u2061', '\u2064\u2062', '\u2064\u2063'];
  const DL_RE = new RegExp('\\n?' + DL[0] + '\\n([\\s\\S]*?)\\n' + DL[1] + '\\n([\\s\\S]*?)\\n' + DL[2] + '\\n?', 'g');
  function zweiDurchlaeufe(t1, t2) { return '\n' + DL[0] + '\n' + String(t1 || '') + '\n' + DL[1] + '\n' + String(t2 || '') + '\n' + DL[2] + '\n'; }
  // Nur der erste Durchlauf, ohne Marken: für alles, was der Mensch sieht oder was den Text nur einmal braucht (Prüfung PR #267, 03.12.2026)
  function einDurchlauf(text) { const t = String(text || ''); return t.indexOf(DL[0]) < 0 ? t : t.replace(DL_RE, '\n$1\n').replace(/[\u2061-\u2064]/g, ''); }
  // opt.foto: Text aus der Texterkennung eines Fotos (strengere Regeln, siehe lies1)
  function lies(text, art, opt) {
    const t = String(text || '');
    if (t.indexOf(DL[0]) < 0) return lies1(t, art, opt);
    const g = lies1(t, art, opt), a = lies1(t.replace(DL_RE, '\n$1\n'), art || g.art, opt), b = lies1(t.replace(DL_RE, '\n$2\n'), art || g.art, opt);
    for (const id of Object.keys(g.felder)) {
      if (a.felder[id] != null && b.felder[id] != null && a.felder[id] !== b.felder[id]) { delete g.felder[id]; if (g.unsicher.indexOf(id) < 0) g.unsicher.push(id); }
    }
    if (a.datum && b.datum && a.datum !== b.datum) g.datum = null; else if (!g.datum) g.datum = a.datum || b.datum || null;
    return g;
  }
  function lies1(text, art, opt) {
    opt = opt || {};
    // „(tatsächlich: 550,00 EUR)“ neben dem anerkannten Betrag ist nie der Betrag der Zeile (Test [r9-prosa])
    const z = zeilen(String(text || '').replace(/\((tatsächlich\w*:?\s?)\d{1,3}(?:\.\d{3})*,\d{2}/gi, '($1'));
    const e = art ? { art, titel: ARTEN[art] ? ARTEN[art].titel : '', sicher: 99 } : erkenne(text);
    const out = Object.assign({}, e, { datum: bescheidDatum(z), felder: {}, posten: [], unsicher: [], abgeleitet: [], text: String(text || ''), hk: {} });
    const f = FELDER[out.art] || {}, zz = zusammen(z);
    const vorn = richtung(zz), cent = mitCent(text), zeile = {}, naechste = {}, spalten = opt.foto ? spaltenZahl(zz) : 0, kopfVorn = !!opt.foto && kopfGesamtVorn(zz), mehrPersonen = !!opt.foto && mehrPersonenTab(zz, spalten, kopfVorn);
    let bestaetigt = new Set();
    const quer = !!opt.foto && verdreht(z), fotoM = !!opt.foto;
    for (const [id, [muster, opt]] of Object.entries(f)) {
      const r = nachI(zz, muster, Object.assign({ vorn, cent, spalten, kopfVorn, mehrPersonen, foto: fotoM }, opt));
      if (r && r.w == null) out.unsicher.push(id); else if (r) { out.felder[id] = r.w; zeile[id] = r.i; naechste[id] = r.n; }
    }
    // Nur „Tatsächliche …“ oder „Angemessene Kosten der Unterkunft“ (Heizkosten) im Brief: dieser Betrag, bei verschiedenen Beträgen leer
    if (out.art === 'jc' || out.art === 'sa') for (const [id, re] of [[out.art === 'jc' ? 'bs-b-kdu' : 'ga-b-kdu', /^(?:tatsächliche|angemessene)\S* .*(?:Unterkunft|KdU\b)/i], [out.art === 'jc' ? 'bs-heiz' : 'ga-heiz', /^(?:tatsächliche|angemessene)\S* Heizkosten/i]]) {
      if (out.felder[id] != null || out.unsicher.indexOf(id) >= 0) continue;
      const l = zz.map((x, i) => i).filter((i) => re.test(zz[i]) && !/zuzüglich|zzgl/i.test(zz[i]) && zeilenBetraege(zz[i]).length), w = [...new Set(l.map((i) => gesamt(zeilenBetraege(zz[i]), vorn)))];
      if (w.length === 1) { out.felder[id] = w[0]; zeile[id] = l[0]; naechste[id] = false; } else if (w.length > 1) out.unsicher.push(id);
      // „Tatsächliche Kosten der Unterkunft 700,00“ allein, die Kürzung steht nur im Satz (Paket 1, Punkt 5, Test [p1-tats]): Das sind die Kosten der
      // Person, nicht der anerkannte Betrag. Nur übernehmen, wenn der Betrag zum Gesamtbedarf passt (Regelbedarf + Mehrbedarfe + Unterkunft, auch mit
      // einer eigenen Zeile Heizkosten) oder, ohne Gesamtbedarf, zum Zahlbetrag mit gelesenem Einkommen. Sonst leer und „bitte prüfen“.
      if (w.length === 1 && /-b-kdu$/.test(id) && /^tatsächliche/i.test(zz[l[0]])) {
        const v = out.art === 'jc' ? 'bs' : 'ga', F = out.felder, H = F[v + '-heiz'], M = (out.art === 'jc' ? ['bs-b-ae', 'bs-b-schw', 'bs-b-ww', 'bs-b-mehr'] : ['ga-b-g', 'ga-b-ww', 'ga-b-mehr']).reduce((x, k) => x + (F[k] || 0), 0);
        const gesI = nachI(zz, [/Gesamtbedarf|Bedarf insgesamt|Summe (?:der )?Bedarfe/i], { ohne: [/Eltern/i] }), ges = gesI && gesI.w != null && !gesI.n ? gesI.w : null;
        const einI = nachI(zz, [/zu berücksichtigende[sn]? Gesamteinkommen|Einkommen (?:gesamt|insgesamt)|anzurechnende[sn]? Einkommen|einzusetzende[sn]? Einkommen/i]), ein = einI && einI.w != null && !einI.n ? einI.w : null;
        const R0 = F[v + '-b-regel'], Z = F[v + '-b-zahl'], kdus = [w[0]].concat(H != null && !/heiz/i.test(zz[l[0]]) ? [rund2(w[0] + H)] : []);
        const passt = R0 != null && kdus.some((k) => (ges != null ? Math.abs(R0 + M + k - ges) <= 0.03 : Z != null && ein != null && Math.abs(Math.max(0, R0 + M + k - ein) - Z) <= 0.03));
        if (!passt) { delete out.felder[id]; delete zeile[id]; out.unsicher.push(id); }
      }
    }
    // Begründung in Sätzen (Aufbau eines Schulungsmusters, 20.12.2026; Test [r9-prosa]): „Kosten der Unterkunft in Höhe von 425,00 EUR zuzüglich 70,00 EUR
    // Heizkosten (insgesamt 495,00 EUR)“. Nur wenn die Summe aufgeht
    const satz = z.join(' ').replace(/\s+/g, ' '), GELD = '(\\d{1,3}(?:\\.\\d{3})*,\\d{2}) ?(?:EUR|Euro|€)', zahlAus = (x) => +x.replace(/\./g, '').replace(',', '.');
    if (out.art === 'jc' || out.art === 'sa') {
      const m = satz.match(new RegExp('Kosten der Unterkunft in Höhe von ' + GELD + ' (?:zuzüglich|zzgl\\.|und)(?: pauschal)? ' + GELD + ' (?:für )?(?:Heizkosten|Heizung)\\w* ?\\(?(?:insgesamt|zusammen) ' + GELD, 'i'));
      const [A, H, S] = m ? m.slice(1).map(zahlAus) : [];
      if (m && Math.abs(A + H - S) < 0.02) { const v = out.art === 'jc' ? 'bs' : 'ga'; for (const [id, w] of [[v + '-b-kdu', S], [v + '-heiz', H], [v + '-miete', A]]) { out.felder[id] = w; out.hk[id] = m[0]; const u = out.unsicher.indexOf(id); if (u >= 0) out.unsicher.splice(u, 1); delete zeile[id]; naechste[id] = false; } }
    }
    // Wohngeld: „auf insgesamt 718,60 EUR zu berücksichtigende Miete“ (Betrag vor dem Wort). Nur der Höchstbetrag gelesen:
    // Das ist die Grenze, nicht die berücksichtigte Miete → leer
    if (out.art === 'wg') {
      const id = 'wg-b-miete', m = satz.match(new RegExp('insgesamt ' + GELD + ' zu berücksichtigende (?:Miete|Belastung)', 'i')), nurHoch = out.felder[id] != null && zeile[id] != null && /Höchstbetrag/i.test(zz[zeile[id]] || '') && !/berücksichtig/i.test(zz[zeile[id]] || '');
      if (m && (out.felder[id] == null || nurHoch)) { out.felder[id] = zahlAus(m[1]); out.hk[id] = m[0]; delete zeile[id]; naechste[id] = false; const u = out.unsicher.indexOf(id); if (u >= 0) out.unsicher.splice(u, 1); }
      // Auch „Höchstbetrag einschließlich Heizkostenkomponente/-entlastung“ ist nur die Grenze: Liegt die Miete darunter, setzt die Wohngeldstelle
      // weniger an; mit dem Höchstbetrag als Miete ergäbe die Formel zu viel Wohngeld und einen erfundenen „Rechenfehler“. „Höchstbetrag 599,00 EUR
      // Heizkostenentlastung 110,00 EUR“ las früher 110,00 € als Miete (Paket 1, Punkt 7, Test [p1-wg-hoechst]). Immer leer und „bitte prüfen“.
      else if (nurHoch) { delete out.felder[id]; delete zeile[id]; if (out.unsicher.indexOf(id) < 0) out.unsicher.push(id); }
    }
    // Steckt das Kindergeld im „Gesamteinkommen“? Das entscheidet die Rechnung des Bescheids: Gesamtbedarf − Gesamteinkommen (− Kindergeld) = Zahlbetrag,
    // auch mit Sofortzuschlag. Ohne Entscheidung: BA-Bogen („zu berücksichtigendes Gesamteinkommen“) enthält es, sonst leer und nachfragen (Test [r9-gesamteink])
    if (out.art === 'jc' && out.felder['bs-b-eink'] != null) {
      const E = out.felder['bs-b-eink'], kg = out.felder['bs-b-kg'], gz = zz.find((l) => /(?:(?:zu berücksichtigende|anzurechnende)[sn]? Gesamteinkommen|Einkommen (?:gesamt|insgesamt)\b)/i.test(l) && betraege(l).length && gesamt(zeilenBetraege(l), vorn) === E);
      if (gz) {
        const gl = zz.find((l) => /^(?:Gesamtbedarf|Bedarf insgesamt|Summe (?:der )?Bedarfe)\b/i.test(l) && betraege(l).length),
          ges = gl ? gesamt(zeilenBetraege(gl), vorn) : out.felder['bs-b-regel'] != null && out.felder['bs-b-kdu'] != null ? ['bs-b-regel', 'bs-b-kdu', 'bs-b-ae', 'bs-b-schw', 'bs-b-ww', 'bs-b-mehr'].reduce((x, id) => x + (out.felder[id] || 0), 0) : null, zahl = out.felder['bs-b-zahl'];
        const auf = (x) => { if (ges == null || zahl == null) return false; const d = zahl - Math.max(0, ges - x), n = Math.round(d / 25); return Math.abs(d) <= 0.03 || (n >= 1 && n <= 10 && Math.abs(d - n * 25) <= 0.03); };
        const leerE = () => { delete out.felder['bs-b-eink']; if (out.unsicher.indexOf('bs-b-eink') < 0) out.unsicher.push('bs-b-eink'); };
        if (kg == null) { if (/Kindergeld|Einkommen (?:des|der) Kind/i.test(satz)) leerE(); }
        else if (kg > 0) {
          const drin = auf(E), extra = auf(E + kg);
          if (extra && !drin) { /* Kindergeld steht daneben */ } else if (drin && !extra || /zu berücksichtigende[sn]? Gesamteinkommen/i.test(gz)) abl(out, 'bs-b-eink', E, '-', kg, 'Gesamteinkommen', 'Kindergeld');
          else if (/Gesamteinkommen/i.test(gz)) leerE();
        }
      }
    }
    if (out.art === 'jc' && out.felder['bs-b-kg'] != null && out.felder['bs-b-eink'] != null) {
      // BA-Berechnungsbogen: „zu berücksichtigendes Gesamteinkommen“ enthält das Kindergeld (Zeile „Kindergeld“ unter „sonstiges Einkommen“);
      // die Prüfung führt Kindergeld getrennt, deshalb hier ohne Kindergeld
      // Einkommen kann nicht negativ sein (ML Kit, Fototest 03.12.2026: −259 aus vertauschten Zeilen)
      if (out.felder['bs-b-eink'] < 0) { delete out.felder['bs-b-eink']; out.unsicher.push('bs-b-eink'); }
    }
    // Foto (Generator-Testsatz 07.12.2026): „zu berücksichtigendes Gesamteinkommen“ enthält das Kindergeld. Steht eine Zeile „Kindergeld“ im Brief,
    // aber ihr Betrag ist nicht sicher gelesen (fehlt oder stammt aus der Nachbarzeile), wäre das Einkommen um das Kindergeld zu hoch: leer.
    if (opt.foto && out.art === 'jc' && out.felder['bs-b-eink'] != null && /zu berücksichtigende[sn]? Gesamteinkommen/i.test(zz[zeile['bs-b-eink']] || '') &&
      z.some(kgZeile) && (out.felder['bs-b-kg'] == null || naechste['bs-b-kg'])) { delete out.felder['bs-b-eink']; out.unsicher.push('bs-b-eink'); }
    // Foto: Zwischen „Gesamtbedarf“ und „zu berücksichtigendes Gesamteinkommen“ stehen nur Einkommenszeilen. Steht dort eine Zeile, die keine
    // erkannte Einkommensart ist (verlorene Bezeichnung: Betrag allein, verlesenes Wort), kann sie Kindergeld sein, das im Gesamteinkommen
    // steckt: Einkommen leer (Generator-Testsatz 07.12.2026: 817,09 statt 558,09)
    if (opt.foto && out.art === 'jc' && out.felder['bs-b-eink'] != null) {
      // von der Zeile des Gesamteinkommens nach oben bis zur letzten Bedarfszeile (auch wenn deren Bezeichnung verloren ist: dann bis zum Anfang der Tabelle)
      const ei = z.findIndex((l) => /zu berücksichtigende[sn]? Gesamteinkommen/i.test(l));
      const EINK = /Einkommen|Erwerbstätigkeit|Lohn|Gehalt|Rente|Unterhalt|Arbeitslosengeld|Krankengeld|Elterngeld/i, BEDARF = /Gesamtbedarf|Bedarf insgesamt|Unterkunft|Heiz|Regelbedarf|Mehrbedarf|Grundmiete|Nebenkosten/i;
      let fremd = false;
      for (let j = ei - 1; ei > 0 && j >= 0 && !BEDARF.test(z[j]); j--) if (!EINK.test(z[j]) && !(/^Kindergeld\b/i.test(z[j]) && out.felder['bs-b-kg'] != null && !naechste['bs-b-kg'])) { fremd = true; break; }
      if (fremd) { delete out.felder['bs-b-eink']; out.unsicher.push('bs-b-eink'); }
    }
    // „Der Kinderzuschlag beträgt 1.) für den Zeitraum von Oktober 2025 bis einschließlich Dezember 2025 monatlich 389,00 Euro, 2.) …“ (Aufbau eines
    // Bescheids der Familienkasse von 2025, Test [r9-kizbrief]): Summe für alle Kinder. Bei mehreren Zeiträumen gilt der erste, er steht bei der Herkunft
    if (out.art === 'fk') {
      const id = 'kz-b-kiz', ZEIT = '(für den Zeitraum von .{4,70}? )?', EU = '(\\d{1,3}(?:\\.\\d{3})*,\\d{2}) ?(?:Euro|EUR|€)', ohneNz = satz.replace(/Nachzahlung (?:des |von |für den )?Kinderzuschlags?\b/gi, 'Nachzahlung'), f = (re) => ohneNz.match(new RegExp(re, 'i'));
      // dazu „Der laufende Kinderzuschlag beträgt ab Januar 2027 monatlich …“, „erhalten Sie monatlich einen Kinderzuschlag in Höhe von / insgesamt …“
      // (auch über zwei Zeilen) und „Kinderzuschlag monatlich insgesamt 594,00 Euro (297,00 Euro je Kind)“
      const m = f('Der (?:laufende )?Kinderzuschlag beträgt:? (?:1\\s?\\.\\s?\\)? ?)?' + ZEIT + '(?:ab \\S+ \\d{4} )?monatlich ' + EU) || f(ZEIT + 'erhalten Sie monatlich (?:einen )?Kinderzuschlag in Höhe von (?:insgesamt )?' + EU)
        || f('()beträgt der Kinderzuschlag (?:ab \\S+ \\d{4} )?monatlich ' + EU) || f('()Kinderzuschlag (?:monatlich insgesamt|insgesamt monatlich|insgesamt) ' + EU);
      const w = m ? zahlAus(m[2]) : 0, setzt = (x) => { const u = out.unsicher.indexOf(id); if (x && u >= 0) out.unsicher.splice(u, 1); if (!x && u < 0) out.unsicher.push(id); };
      // Aufhebung oder Ablehnung nennt andere Beträge (bisher bewilligt, zu erstatten): leer lassen wie beim Jobcenter
      const weg = z.slice(0, 25).some((l) => /^(?:Aufhebung|Ablehnung|Erstattung|Rückforderung|Rücknahme)|^Bescheid über die (?:teilweise )?(?:Aufhebung|Ablehnung|Erstattung|Rückforderung|Rücknahme)/i.test(l.trim())) || satz.replace(/([a-zäöüß)]\.) /g, '$1\n').split('\n').some((x) => !/\b(?:kann|können|wenn|falls|sofern|sobald)\b/i.test(x) && (/(?:lehnen wir\b.* ab|heben wir\b.* auf)\b/i.test(x) || /(?:Kinderzuschlag|Bewilligung)\b.*\b(?:wird|wurde|ist)\b.*\b(?:abgelehnt|aufgehoben)/i.test(x)));
      // Ein neuer Bescheid darf die Aufhebung des alten erwähnen
      if (weg && !/bewilligen wir Ihnen Kinderzuschlag für/i.test(satz)) { if (out.felder[id] != null || m) { delete out.felder[id]; delete zeile[id]; setzt(false); } }
      else if (w >= 1 && w <= 4000) {
        out.felder[id] = w; out.hk[id] = m[0]; delete zeile[id]; naechste[id] = false; setzt(true);
        // Mehrere Zeiträume mit verschiedenen Beträgen: Die Prüfung sagt, dass sie nur den ersten vergleicht
        const alle = [...satz.matchAll(new RegExp('\\d\\s?\\.\\s?\\)? ?für den Zeitraum von .{4,70}? monatlich ' + EU, 'gi'))].map((x) => zahlAus(x[1]));
        if (alle.some((x) => x !== w)) out.zeitBetraege = [...new Set(alle)];
      }
      // Nur Beträge je Kind („Kinderzuschlag für Lena …: 297,00 Euro monatlich“, „Kind Tim Kinderzuschlag monatlich 250,00 Euro“), keine Zeile für alle
      // Kinder zusammen (Paket 1, Punkt 8, Test [p1-kiz-kind]): Ein einzelner Betrag ist nie die Summe. Ab zwei solchen Zeilen ohne Zeile „insgesamt“
      // zählt die Summe (abgeleitet, „bitte prüfen“); „je Kind“ ohne Namen bleibt leer und wird nachgefragt
      if (!m && !weg) {
        // Alle Zeilen „Kinderzuschlag für X“ bzw. „Kind X …“ mit einem Betrag; sicher nur echte Namen (keine Monate, kein Jahr, nicht „Ihr“, „Kalendermonat“ …).
        // Ab zwei Zeilen oder mit „je Kind“: Summe nur, wenn alle sicher sind, sonst leer und nachfragen – nie die erste Zeile allein (Prüfung PR #420)
        const NAME = /\b(?:[Ff]ür|Kind)\s+(?!(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Monat|Monate|Kalendermonat|Folgemonate?|Ihr|Ihre|Ihren|Sie|Kinder|Euro|Den|Die|Das|Dem|Zeitraum)\b)[A-ZÄÖÜ][a-zäöüß]+(?![^\n]*\b20\d{2}\b)/;
        const jeK = z.filter((l) => /Kinderzuschlag/i.test(l) && !/insgesamt|gesamt|Nachzahlung|höchst/i.test(l) && (/\b(?:[Ff]ür|Kind)\s+(?![Dd]ie Zeit\b|[Dd]en Zeitraum\b)[A-Za-zÄÖÜäöü]/.test(l) || /(?:je|pro|jedes) Kind/i.test(l)) && zeilenBetraege(l).length === 1);
        const namen = jeK.filter((l) => !/(?:je|pro|jedes) Kind/i.test(l) && NAME.test(l));
        const vonJe = out.felder[id] != null && zeile[id] != null && jeK.indexOf(z[zeile[id]]) >= 0;
        // Eine einzige Zeile mit Namen („für Lena und Tim monatlich 547,00“) ist der Betrag für alle genannten Kinder und bleibt (Prüfung PR #420)
        if ((jeK.length >= 2 || jeK.some((l) => /(?:je|pro|jedes) Kind/i.test(l))) && (out.felder[id] == null || vonJe || jeK.some((l) => zz[zeile[id]] === l || (zz[zeile[id]] || '').indexOf(l) === 0))) {
          if (namen.length >= 2 && namen.length === jeK.length) {
            out.felder[id] = rund2(namen.reduce((x, l) => x + zeilenBetraege(l)[0], 0)); out.hk[id] = namen.join(' + '); delete zeile[id]; naechste[id] = false; setzt(true);
            if (out.abgeleitet.indexOf(id) < 0) out.abgeleitet.push(id);
          } else { delete out.felder[id]; delete zeile[id]; setzt(false); }
        }
      }
      // „Anrechenbares Elterneinkommen 1.987,00 EUR“: nur wenn zwischen Bezeichnung und Betrag nichts steht („über dem Bedarf“, „(45 Prozent)“ sind andere
      // Beträge); in den Zeilen vor zusammen(), das kurze Nachbarzeilen dazwischen setzt
      if (out.felder['kz-b-eink'] == null) {
        const i = z.findIndex((l) => /^\s*(?:anrechenbare|anzurechnende|zu berücksichtigende)[sn]? Elterneinkommen[\s:·|.]*(?:monatlich|im Monat)?[\s:·|.]*\d/i.test(l)), b = i < 0 ? [] : zeilenBetraege(z[i]);
        if (b.length) { out.felder['kz-b-eink'] = b[0]; out.hk['kz-b-eink'] = z[i].trim(); const u = out.unsicher.indexOf('kz-b-eink'); if (u >= 0) out.unsicher.splice(u, 1); }
      }
    }
    // Foto, Kinderzuschlag (Generator-Testsatz 07.12.2026: quer oder schief gelesen standen alle Werte eine Zeile versetzt): Die Berechnung gilt nicht,
    //  - wenn „Regelbedarfe der Eltern“ in der eigenen Zeile keine Regelbedarfsstufe der Eltern ist (allein Stufe 1, Paar 2 × Stufe 2; src/rules.js), oder
    //  - wenn beide Zeilen „Regelbedarfe der Eltern“ und „Anteil der Eltern an den Wohnkosten“ da sind und keine Zuordnung (eigene Zeile oder
    //    Nachbarzeile) mit dem Gesamtbedarf aufgeht.
    // Dann keine Werte aus dieser Tabelle. Fehlt eine der beiden Zeilen (Lesefehler im Wort), bleibt es bei den übrigen Regeln.
    if (opt.foto && out.art === 'fk' && ['kz-b-bedarf', 'kz-b-eink', 'kz-b-kiz', 'kz-wohn'].some((id) => out.felder[id] != null)) {
      const RE = [/Regelbedarfe? der Eltern/i], AN = [/Anteil der Eltern an den Wohnkosten/i], rb = regelbedarfe();
      const ri = z.findIndex((l) => RE[0].test(l)), ai = z.findIndex((l) => AN[0].test(l)), b0 = out.felder['kz-b-bedarf'];
      const kand = (i) => { const eig = betraege(z[i]); return eig.length ? [eig[eig.length - 1]] : nachbarBetraege(z, i, vorn).map((c) => c.w); };
      let schlecht = false;
      const RB = rb ? require0(rb) : null;
      if (ri >= 0 && betraege(z[ri]).length && RB) { const w = kand(ri)[0]; if (!RB.some((x) => Math.abs(x - w) < 0.01)) schlecht = true; }
      // Zeile „Regelbedarfe der Eltern“ verlesen oder verloren: dann gilt eine der beiden Stufen (allein, Paar)
      const R = ri >= 0 ? kand(ri) : RB || [];
      if (!schlecht && ai >= 0 && b0 != null && R.length) schlecht = !R.some((r1) => kand(ai).some((a1) => Math.abs(Math.round((r1 + a1) * 100) - Math.round(b0 * 100)) <= 2));
      if (schlecht) for (const id of ['kz-b-bedarf', 'kz-b-eink', 'kz-b-kiz', 'kz-wohn']) if (out.felder[id] != null) { delete out.felder[id]; out.unsicher.push(id); }
    }
    // Foto: Der Höchstbetrag ist nur die Grenze. Ist die Zeile „zu berücksichtigende Miete“ verlesen oder verloren, nicht den Höchstbetrag nehmen
    // (Generator-Testsatz 07.12.2026: Höchstbetrag statt Miete mit Heizkosten- und Klimakomponente): leer
    if (opt.foto && out.art === 'wg' && out.felder['wg-b-miete'] != null && !/zu berücksichtigende (?:Miete|Belastung)|berücksichtigungsfähige Miete/i.test(zz[zeile['wg-b-miete']] || '')) { delete out.felder['wg-b-miete']; out.unsicher.push('wg-b-miete'); }
    if (out.art === 'wg' && out.felder['wg-kalt'] == null) {
      // Gesamtmiete minus Heizkosten („außer Betracht bleiben: Kosten des Betriebs der zentralen Heizung“) = Miete ohne Heizkosten
      const gmI = nachI(zz, [/monatliche Gesamtmiete|Gesamtmiete/i]), hzI = nachI(zz, [/Kosten des Betriebs der zentralen Heizung|Heizkosten/i], { ohne: [/Komponente/i] });
      // Foto: beide Beträge müssen in der Zeile ihres Stichworts stehen
      const gm = gmI && !(opt.foto && gmI.n) ? gmI.w : null, hz = hzI && !(opt.foto && hzI.n) ? hzI.w : null;
      if (gm != null && hz != null && hz < gm) abl(out, 'wg-kalt', gm, '-', hz, 'Gesamtmiete', 'Heizkosten');
    }
    if (out.art === 'jc' && unterart(text) === 'aufhebung' && !/Berechnungsbogen/i.test(text)) {
      // Aufhebungs- und Erstattungsbescheid: Die Tabelle nennt zu erstattende Beträge je Monat („Regelbedarf 415,00“), nicht den bewilligten
      // Bedarf. Keine Werte für das Nachrechnen der Bewilligung (Fototest 03.12.2026); der Gesamtbetrag der Erstattung nur als Hinweis.
      for (const id of Object.keys(out.felder)) if (/^bs-b-|^bs-heiz$/.test(id)) delete out.felder[id];
      // auch im Satz: „Die … Leistungen in Höhe von 1.240,00 Euro sind von Ihnen zu erstatten“ (Muster 20; Vertriebsreife-Prüfung 13.12.2026)
      // Vorrang für die ausdrücklichen Stichwörter (opt.vor): Steht davor ein Monatsbetrag im Satz („Für August … in Höhe von 415,00 Euro zu
      // erstatten“), zählt der Gesamtbetrag. „nicht zu erstatten“ / „nicht zurückzuzahlen“ ist keine Rückforderung (Zweitprüfung 13.12.2026).
      const erStich = [/Erstattungsbetrag|zu erstattende[rn]? (?:Gesamt)?betrag|(?:insgesamt|Gesamtbetrag)[^\n]{0,20}zu erstatten|Erstattungsforderung/i];
      const er = nach(zz, [/in Höhe von(?=[^\n]{0,60}\b(?:zu erstatten|zurückzuzahlen|zurückzuerstatten)\b)/i], { vor: erStich, ohne: [/\b(?:nicht|kein(?:e|en)?)\b[^\n]{0,20}\b(?:zu erstatten|zurückzuzahlen|zurückzuerstatten|Erstattung)/i] });
      if (er != null && er > 0) out.erstattung = er;
    } else if (out.art === 'jc' || out.art === 'sa') bestaetigt = tabellePruefen(out, zz, zeile, vorn, text, naechste, cent, !!opt.foto, z);
    // Foto (opt.foto, src/app.js): Die Texterkennung trennt Bezeichnungen und Beträge in Blöcke und Spalten (ML Kit, Fototest 03.12.2026:
    // „Monatliches Gesamteinkommen“ … „214,00 EUR“ = Wohngeld). Ein Betrag aus einer Nachbarzeile gilt nur, wenn eine Summenprüfung ihn bestätigt.
    if (opt.foto) for (const id of Object.keys(naechste)) if (naechste[id] && out.felder[id] != null && !bestaetigt.has(id)) { delete out.felder[id]; out.unsicher.push(id); }
    if (out.art === 'wg' && out.felder['wg-b-wg'] == null && out.unsicher.indexOf('wg-b-wg') < 0) {
      // Satz umbrochen („… Wohngeld in“ / „Höhe von 448,00 EUR monatlich bewilligt.“): nur im Fließtext (Zeile mit „Wohngeld“ ab 40 Zeichen,
      // Betrag direkt nach „Höhe von“ am Anfang der nächsten Zeile), nie in Tabellen (Generator-Testsatz 07.12.2026)
      for (let i = 0; i + 1 < z.length; i++) {
        if (z[i].length < 40 || !/\bWohngeld\s+in(?:\s+Höhe(?:\s+von)?)?$/.test(z[i])) continue;
        const m = zahlNorm(z[i + 1]).match(/^(?:Höhe\s+)?(?:von\s+)?(\d{1,3}(?:\.\d{3})*,\d{2})\s*(?:EUR|€|Euro)\b/);
        if (m && (/Höhe$/.test(z[i]) ? /^von\b/ : /von$/.test(z[i]) ? /^\d/ : /^Höhe von\b/).test(z[i + 1])) { out.felder['wg-b-wg'] = betraege(m[1] + ' EUR')[0]; break; }
      }
    }
    if (out.art === 'wg') {
      // „3 Haushaltsmitglieder“ oder „Haushaltsmitglieder: 3“ / Zahl allein in der nächsten Zeile (Prüfung Musterbriefe 03.12.2026); nur 1–2 Ziffern
      const m = String(text).match(/(?:^|[^\d.,])(\d{1,2})\s*(?:zu berücksichtigende )?Haushaltsmitglied/i) ||
        String(text).match(/Haushaltsmitglieder?[ \t]*:?[ \t]*(?:\r?\n[ \t]*){0,2}(\d{1,2})[ \t]*(?:Personen)?[ \t]*(?:\r?\n|$)/i);
      if (m) out.felder['wg-n'] = +m[1];
      // Zahl allein in der Zeile davor („3“ / „Zahl der zu berücksichtigenden Haushaltsmitglieder“; ML Kit, Fototest M02): nur 1 bis 12
      else for (let i = 1; i < z.length; i++) if (/Haushaltsmitglied/i.test(z[i]) && !/\d/.test(z[i]) && /^\d{1,2}$/.test(z[i - 1]) && +z[i - 1] >= 1 && +z[i - 1] <= 12) { out.felder['wg-n'] = +z[i - 1]; break; }
      // Foto: „Monatliches Gesamteinkommen“ ohne eigenen Betrag, Betrag in der Zeile davor oder danach. Gilt nur, wenn er mal 12 das
      // Jahreseinkommen in dessen eigener Zeile ergibt (Spielraum 12 Cent für das Runden); sonst leer (Fototest M02)
      if (opt.foto && out.felder['wg-b-eink'] == null) {
        const i = stichZeile(z, [/monatliche[sn]? Gesamteinkommen/i]), j = nachI(zz, [/Jahreseinkommen/i], { cent });
        if (i >= 0 && j && j.w != null && !j.n) {
          const c = nachbarBetraege(z, i, vorn).filter((x) => x.j !== j.i && Math.abs(x.w * 12 - j.w) <= 0.12);
          if (c.length === 1) { out.felder['wg-b-eink'] = c[0].w; out.unsicher = out.unsicher.filter((x) => x !== 'wg-b-eink'); out.hk['wg-b-eink'] = z[i] + ' · ' + z[c[0].j]; }
        }
      }
    }
    // Aufrechnung (Paket 1, Punkt 4, Test [p1-aufr]): „Aufrechnung − 56,30“ mindert nur die Auszahlung, nicht den Anspruch. Steht der Zahlbetrag nach der
    // Aufrechnung (Zeile „Auszahlungsbetrag“ oder unter der Aufrechnung), zählt der Anspruch: eine Zeile „Gesamtanspruch/Leistungsanspruch“, sonst
    // Auszahlung + Aufrechnung, wenn Gesamtbedarf − Einkommen das bestätigt (abgeleitet). Sonst bleibt der Wert, und die Prüfung weiß von der Aufrechnung.
    const abzugI = []; // schon erkannte Zeilen mit Aufrechnung oder Direktzahlung (für das Sicherheitsnetz)
    // Direktzahlung an Vermieter, Energieversorger oder andere (z. B. § 22 Abs. 7 SGB II; Prüfung PR #420, P9, Test [p1-direkt]): mindert die Auszahlung,
    // nicht den Anspruch. Ohne Obergrenze. Anspruch = Auszahlung + Direktzahlung, wenn Gesamtbedarf − Einkommen das bestätigt; sonst steht der Zahlbetrag
    // unter der Zeile nicht sicher für den Anspruch: leer und nachfragen. Keine Aussage zur Direktzahlung selbst.
    if ((out.art === 'jc' || out.art === 'sa') && !opt.foto) {
      // Alle Schreibweisen: „Direktzahlung …“, „(Miete) direkt an (den) Vermieter“, „(davon) Zahlung/Überweisung (der Miete) an …“, „überwiesen an …“ (Prüfung PR #420,
      // D3/D7). Mehrere Zeilen zählen zusammen. Darlehen (einmalige Bedarfe) nicht.
      const DIREKT = /^(?:(?:abzüglich|abzgl\.?|davon)\s+)?(?:Direktzahlung|(?:[^\n]*[^A-Za-zÄÖÜäöüß])?(?:direkt|Zahlung|Überweisung|überwiesen)(?![A-Za-zÄÖÜäöüß])[^\n]*\ban\s+(?:den\s+|die\s+|das\s+|Ihren?\s+)?(?:Vermieter\w*|Energieversorger\w*|Stromanbieter\w*|Stadtwerke|Dritte\w*|Gasversorger\w*))/i;
      const zid = (out.art === 'jc' ? 'bs' : 'ga') + '-b-zahl', dl = zz.map((l, i) => i).filter((i) => DIREKT.test(zz[i]) && !/Darlehen|an Sie\b/i.test(zz[i]) && zeilenBetraege(zz[i]).length), di = dl.length ? dl[0] : -1;
      if (di >= 0) {
        abzugI.push(...dl);
        const D = rund2(dl.reduce((x, i) => x + Math.abs(gesamt(zeilenBetraege(zz[i]), vorn)), 0)), zi = zeile[zid], Z = out.felder[zid], spaet = Z != null && zi != null && (zi > di || /Auszahl|an Sie\b/i.test(zz[zi] || ''));
        const gesI = nachI(zz, [/Gesamtbedarf|Bedarf insgesamt|Summe (?:der )?Bedarfe/i], { ohne: [/Eltern/i] }), einI = nachI(zz, [/zu berücksichtigende[sn]? Gesamteinkommen|Einkommen (?:gesamt|insgesamt)|anzurechnende[sn]? Einkommen|einzusetzende[sn]? Einkommen/i]);
        const gesW = gesI && gesI.w != null && !gesI.n ? gesI.w : null, einW = !einI && !/Einkommen/i.test(satz) ? 0 : einI && einI.w != null && !einI.n ? einI.w : null, soll = gesW != null && einW != null ? rund2(Math.max(0, gesW - einW)) : null;
        if (D > 0 && spaet) {
          if (soll != null && Math.abs(soll - (Z + D)) <= 0.03 && Math.abs(soll - Z) > 0.03) { abl(out, zid, Z, '+', D, 'Auszahlung', 'Direktzahlung'); delete zeile[zid]; out.direkt = D; }
          else if (!(soll != null && Math.abs(soll - Z) <= 0.03)) { delete out.felder[zid]; delete zeile[zid]; if (out.unsicher.indexOf(zid) < 0) out.unsicher.push(zid); }
        }
      }
    }
    if ((out.art === 'jc' || out.art === 'sa') && !opt.foto) {
      // Nur der Betrag im Monat: Zeilen mit Gesamtforderung, Forderung, Restbetrag oder „insgesamt“ sind keine monatliche Aufrechnung (Prüfung PR #420, E2,
      // Test [p1-aufr]). Obergrenze 30 % der Regelbedarfsstufe 1 (§ 43 Abs. 2 SGB II: höchstens 30 % des maßgebenden Regelbedarfs); darüber nicht als Aufrechnung lesen
      // Auch „abzgl. Aufrechnung“, „Abzug Erstattung“, „Minderung wegen Darlehen“, „Darlehensrückzahlung“ (Prüfung PR #420, N-E3)
      const v = out.art === 'jc' ? 'bs' : 'ga', zid = v + '-b-zahl', ai = zz.findIndex((l) => (/^(?:(?:abzüglich|abzgl\.?|Minderung (?:durch|wegen)|monatliche)\s+)?(?:Aufrechnung|Einbehalt(?:ung)?|Tilgung|Abzug|Darlehens?rückzahlung)\b/i.test(l) || /^Minderung wegen\b/i.test(l)) && !/Gesamt|Forderung|insgesamt|Rest|Summe|Erstattungsbetrag/i.test(l) && zeilenBetraege(l).length);
      if (ai >= 0) {
        // Haushalt mit mehreren Personen (Prüfung PR #420, M1/M2, Test [p1-aufr]): Grenze 30 % der Regelbedarfe aller Personen im Bescheid (gelesener
        // Regelbedarf; ohne ihn Stufe 1 für eine Person). Aufrechnung in Spalten je Person: Summe nur, wenn die Spalten zu denen des Regelbedarfs passen
        // (gleiche Zahl, Regelbedarf als Summe der Spalten gelesen oder mit eigener Spalte „Gesamt“); sonst kein Betrag und der Zahlbetrag wird nachgefragt
        const rbS = regelbedarfe(), RG = out.felder[v + '-b-regel'], stufe1 = rbS ? rbS[0] : 563;
        // Sozialamt: bis zu 30 % der Regelbedarfsstufe 1 je leistungsberechtigter Person, gleich welche Stufe sie hat (§ 26 Abs. 2 SGB XII,
        // gesetze-im-internet.de/sgb_12/__26.html, abgerufen 25.12.2026; eine Summe der Regelbedarfe nennt das Gesetz nicht). Wie viele Personen es sind,
        // sagt der Brief oft nicht: höchstens so viele, wie die kleinste Stufe in den Regelbedarf passt (Paar: 2 × Stufe 1; mit Kindern oder ohne
        // gelesenen Regelbedarf großzügig). Darunter kein „mehr als üblich“, nur der Hinweis, die Aufrechnung prüfen zu lassen. Test [kl-aufr]
        const personen = !(RG > 0) || !rbS ? 2 : Math.max(1, Math.floor(RG / Math.min(...rbS) + 0.001));
        const maxA = 0.3 * (out.art === 'sa' ? personen * stufe1 : RG > 0 ? RG : stufe1);
        const bA = zeilenBetraege(zz[ai]).map(Math.abs), rbZ = zz.find((l) => /^Regel(?:bedarf|satz)\w*\b/i.test(l) && !/Mehrbedarf|Summe/i.test(l) && zeilenBetraege(l).length) || '', rbB = rbZ ? zeilenBetraege(rbZ) : [];
        const su = (x) => rund2(x.reduce((a, b) => a + b, 0));
        let A = bA.length === 1 ? bA[0] : null;
        if (bA.length > 1 && rbB.length === bA.length && RG != null) A = Math.abs(su(rbB) - RG) < 0.01 ? su(bA) : Math.abs(gesamt(rbB, vorn) - RG) < 0.01 && Math.abs(su(rbB) - RG) >= 0.01 && Math.abs(su(bA) - 2 * Math.abs(gesamt(zeilenBetraege(zz[ai]), vorn))) < 0.01 ? Math.abs(gesamt(zeilenBetraege(zz[ai]), vorn)) : null; // Spalte „Gesamt“ nur, wenn die Spalten sie ergeben
        abzugI.push(ai);
        const zi0 = zeile[zid], spaet = out.felder[zid] != null && zi0 != null && (zi0 > ai || /Auszahl/i.test(zz[zi0] || ''));
        // Betrag nicht sicher (Spalten unklar) oder über der Grenze ohne gelesenen Regelbedarf: Zahlbetrag nach der Aufrechnung ist nicht sicher der Anspruch
        // Über der Grenze: nie still übergehen – ein Zahlbetrag unter der Zeile ist dann wohl die Auszahlung, nicht der Anspruch (Prüfung PR #420, P8/S4):
        // leer und nachfragen, dazu der Hinweis (out.aufrHoch)
        if ((A == null || A > maxA + 0.005) && spaet) { delete out.felder[zid]; delete zeile[zid]; if (out.unsicher.indexOf(zid) < 0) out.unsicher.push(zid); }
        if (A != null && A > maxA + 0.005) out.aufrHoch = A;
        if (A != null && A > 0 && A <= maxA + 0.005) {
          out.aufrechnung = A;
          const zi = zeile[zid], Z = out.felder[zid], nachAufr = Z != null && zi != null && (zi > ai || /Auszahl/i.test(zz[zi] || ''));
          const an = zz.findIndex((l) => /^(?:Gesamtanspruch|Leistungsanspruch|Anspruch (?:monatlich|insgesamt)|monatliche[rn]? Anspruch|Zahlbetrag vor (?:der )?Aufrechnung)\b/i.test(l) && zeilenBetraege(l).length);
          const gesI = nachI(zz, [/Gesamtbedarf|Bedarf insgesamt|Summe (?:der )?Bedarfe/i], { ohne: [/Eltern/i] }), einI = nachI(zz, [/zu berücksichtigende[sn]? Gesamteinkommen|Einkommen (?:gesamt|insgesamt)|anzurechnende[sn]? Einkommen|einzusetzende[sn]? Einkommen/i]);
          const gesW = gesI && gesI.w != null && !gesI.n ? gesI.w : null, einW = !einI && !/Einkommen/i.test(satz) ? 0 : einI && einI.w != null && !einI.n ? einI.w : null;
          const soll = gesW != null && einW != null ? rund2(Math.max(0, gesW - einW)) : null, szW = rund2(zz.filter((l) => /^Sofortzuschlag/i.test(l)).map((l) => zeilenBetraege(l)).filter((b) => b.length).reduce((x, b) => x + gesamt(b, vorn), 0));
          // Geht der Brief mit Zahlbetrag + Aufrechnung auf, ist der Zahlbetrag die Auszahlung – egal, ob er über oder unter der Aufrechnung steht (N-E2);
          // nicht, wenn unter der Aufrechnung noch eine eigene Zeile „Auszahlung…“ steht (dann ist der Zahlbetrag der Anspruch). Sofortzuschlag zählt mit.
          // Eine ausdrückliche Zeile „Gesamtanspruch“ o. Ä. geht immer vor (nie Zahlbetrag + Aufrechnung daraus rechnen)
          if (an >= 0) { out.felder[zid] = gesamt(zeilenBetraege(zz[an]), vorn); zeile[zid] = an; naechste[zid] = false; const u = out.unsicher.indexOf(zid); if (u >= 0) out.unsicher.splice(u, 1); }
          else if (Z != null && soll != null && !zz.some((l, i) => i > ai && i !== zi && /Auszahl/i.test(l) && zeilenBetraege(l).length) && [soll, rund2(soll + szW)].some((x) => Math.abs(x - (Z + A)) <= 0.03) && Math.abs(soll - Z) > 0.03) { abl(out, zid, Z, '+', A, 'Auszahlung', 'Aufrechnung'); delete zeile[zid]; }
          else if (nachAufr && !(soll != null && Math.abs(soll - Z) <= 0.03)) { delete out.felder[zid]; delete zeile[zid]; if (out.unsicher.indexOf(zid) < 0) out.unsicher.push(zid); }
          // Steht der Anspruch (vor der Aufrechnung) im Feld, darf die Prüfung die Aufrechnung nicht noch einmal abziehen (Prüfung PR #420, E1): gemerkt
          // wird der gelesene Anspruch; nur ein anderer, von Hand eingetragener Zahlbetrag kann die Auszahlung nach der Aufrechnung sein
          if (out.felder[zid] != null) out.anspruch = out.felder[zid];
        }
      }
    }
    // Sicherheitsnetz (Prüfung PR #420, Test [p1-netz]): Beträge des Briefs, die ein Abzug oder eine Zahlung an andere sein können – Zeilen unter dem letzten
    // Bedarfs- bzw. Einkommensposten bis zum Zahlbetrag (Position) oder mit einem Abzugs-/Zahlungswort. Nie Bedarfe, Einkommensbereinigung (Fahrtkosten,
    // Werbungskosten, Pauschale, Freibetrag, Versicherung), Vermögen, Datum, Nummern. Schon erkannte Aufrechnung/Direktzahlung nicht, wenn der Anspruch
    // gelesen ist (dann hat die Prüfung sie schon berücksichtigt). Die Prüfung (vorschau.js netz) vergleicht nur Einzelbeträge mit ± 0,05 €.
    if ((out.art === 'jc' || out.art === 'sa') && !opt.foto) {
      const zid = (out.art === 'jc' ? 'bs' : 'ga') + '-b-zahl';
      const NIE = /Regelbedarf|Regelsatz|Regelleistung|Mehrbedarf|Warmwasser|Unterkunft|Heiz|Grundmiete|Kaltmiete|Nebenkosten|Betriebskosten|Bedarf|Einkommen|Kindergeld|Fahrtkosten|Werbungskosten|Pauschale|Pauschbetrag|Freibetrag|Absetzbetrag|Versicherung|Vermögen|Zahlbetrag|Auszahl|Gesamtanspruch|Leistungsanspruch|Gesamtbetrag|Sofortzuschlag|Rente|Lohn|Gehalt|Datum|Nummer|Aktenzeichen|Zeichen|Telefon|Nachzahlung|einmalig|Erstausstattung|\san Sie\b|Barbetrag|Bildung und Teilhabe|Teilhabe|Schulbedarf/i;
      // Zeilen, die Geld dazugeben, nie (Nachprüfung PR #420, t15); „Rückforderung“ nur zusammen mit einem Abzugswort
      const WORT = /abzüglich|abzgl|Abzug|Einbehalt|Minderung|Sanktion|Erstattung|Darlehen|Tilgung|Pfändung|Abtretung|Aufrechnung|Verrechnung|direkt|(?:Zahlung|Überweisung|überwiesen|abgeführt|Weiterleitung)[^\n]*\san\s/i;
      const BE = /Gesamtbedarf|Bedarf insgesamt|Summe (?:der )?Bedarfe|(?:anzurechnende|zu berücksichtigende|einzusetzende)[sn]? (?:Gesamt)?einkommen|Einkommen (?:gesamt|insgesamt)|^Kindergeld/i;
      let letzt = -1; zz.forEach((l, i) => { if (BE.test(l)) letzt = i; });
      const ende = zz.reduce((x, l, i) => (i > letzt && /Zahlbetrag|Auszahl|Gesamtanspruch|Leistungsanspruch/i.test(l) && zeilenBetraege(l).length ? i : x), -1);
      const anspruchDa = out.felder[zid] != null;
      const RUECK = (l) => /Rückforderung/i.test(l) && !/abzüglich|abzgl|Abzug|Einbehalt|Aufrechnung|Verrechnung|Tilgung|Minderung/i.test(l);
      out.weitere = zz.map((l, i) => i).filter((i) => !NIE.test(zz[i]) && !RUECK(zz[i]) && zeilenBetraege(zz[i]).length && (WORT.test(zz[i]) || (letzt >= 0 && i > letzt && (ende < 0 || i < ende))) && !(anspruchDa && abzugI.indexOf(i) >= 0))
        .map((i) => Math.abs(gesamt(zeilenBetraege(zz[i]), vorn))).filter((x) => x > 0 && x < 10000).slice(0, 20);
    }
    // Bewilligungszeitraum (Paket 1, Punkt 9, Test [p1-zeitraum]): nur, wenn er eindeutig im Brief steht und volle Monate umfasst. Sonst nichts (zeitraumLesen).
    // monate (nur Kinderzuschlag): „2026“, „beide“ oder „2027“ – welche Jahre die bewilligten Monate treffen, entscheidet über den Höchstbetrag; unklar → fehlt, dann „bitte prüfen“
    if (['jc', 'sa', 'wg', 'fk'].indexOf(out.art) >= 0 && !(out.art === 'jc' && unterart(text) === 'aufhebung')) {
      const zr = zeitraumLesen(z.join('\n'), out.art, !!out.zeitBetraege, out.felder['kz-b-kiz']); if (zr.zeitraum) out.zeitraum = zr.zeitraum; if (zr.monate) out.kizMonate = zr.monate;
    }
    // Sozialamt: Hilfe zum Lebensunterhalt (3. Kapitel SGB XII) ist keine Grundsicherung im Alter (Paket 1, Punkt 12, Test [p1-hlu]); nur sicher, wenn
    // der Brief „Hilfe zum Lebensunterhalt“ nennt und nicht „Grundsicherung im Alter“
    if (out.art === 'sa') out.leistung = /Hilfe zum Lebensunterhalt/i.test(satz) && !/Grundsicherung im Alter/i.test(satz) ? 'hlu' : /Grundsicherung im Alter/i.test(satz) ? 'gsa' : null;
    // Für das Schreiben: Absender (Stelle) und Zeichen aus dem Brief, damit man sie nicht abtippen muss
    const k = kennungen(z, String(text), !!opt.foto);
    const ZIEL = { jc: { stelle: 'bs-jc', bg: 'bs-bg', az: 'bs-bg' }, sa: { stelle: 'ga-stelle', az: 'ga-az' }, wg: { stelle: 'wg-stelle', az: 'wg-az' }, fk: { kg: 'kz-kgnr' }, pk: { stelle: 'pf-kasse', vnr: 'pf-vnr' }, vm: { stelle: 'nk-verm' } }[out.art] || {};
    // Foto: Name der Stelle nur, wenn er mindestens zweimal gleich im Brief steht (Briefkopf, Rücksendezeile, Belehrung, Fußzeile). Ein Lesefehler
    // im Namen („Landratsamt Teshausen“) wäre ein falscher Empfänger; er tritt nicht zweimal gleich auf (Generator-Testsatz 07.12.2026). Sonst leer.
    const zweimal = (x) => { const tt = String(text).replace(/\s+/g, ' '); let n = 0, p = -1; while ((p = tt.indexOf(x, p + 1)) >= 0) n++; return n >= 2; };
    // Auch zweimal derselbe Lesefehler kommt vor („Stadt Probehelm“, sonst „Probeheim“): Jedes längere Wort des Namens muss im Brief öfter genau so
    // stehen als in fast gleicher Form (1 bis 2 Zeichen anders); sonst ist der Name unsicher (Generator-Testsatz 07.12.2026). Bleibt ein Rest:
    // derselbe Lesefehler öfter als die richtige Schreibung (im Testsatz 1 von rund 21 000 Briefen) – darum zeigt die App die Herkunft an.
    const variante = (x) => {
      const woerter = String(text).match(/[A-Za-zÄÖÜäöüß-]{5,}/g) || [];
      return x.split(' ').filter((v) => v.length >= 5).some((v) => {
        let gleich = 0, fast = 0;
        for (const y of woerter) { if (y === v) gleich++; else if (Math.abs(y.length - v.length) <= 2 && y.slice(0, 2) === v.slice(0, 2) && abstand(y, v) <= 2) fast++; }
        return fast >= gleich;
      });
    };
    if (opt.foto && k.stelle && (!zweimal(k.stelle) || variante(k.stelle))) { if (ZIEL.stelle) out.unsicher.push(ZIEL.stelle); k.stelle = null; }
    for (const [was, id] of Object.entries(ZIEL)) if (k[was] && out.felder[id] == null && !(id === 'bs-bg' && was === 'az' && k.azMein)) { out.felder[id] = k[was]; if (was === 'bg' && k.bgUnsicher) out.unsicher.push(id); }
    if (out.art === 'vm' && out.felder['nk-heiz'] != null) {
      // Heizkostenanteil kann nicht größer sein als die Summe der eigenen Kosten (Komma verloren, „81240 €“ statt 812,40): leer und unsicher.
      // Nicht durch 100 teilen: Das wäre geraten (Prüfung PR #267, 03.12.2026: lieber leer als falsch)
      const su = nach(zz, [/Summe (?:Ihrer|der) (?:Kosten|Betriebskosten)|Ihre Kosten (?:gesamt|insgesamt)|Gesamtkosten (?:für Sie|Ihr)/i]);
      const hz = out.felder['nk-heiz'];
      if (su != null && hz > su) {
        delete out.felder['nk-heiz']; out.unsicher.push('nk-heiz');
      }
    }
    if (out.art === 'vm') {
      const m = String(text).match(/(?:Abrechnungszeitraum|Zeitraum)\s*:?\s*(?:vom\s*)?(\d{1,2}\.\d{1,2}\.20\d{2})\s*(?:bis|-|–|—|‒)\s*(\d{1,2}\.\d{1,2}\.20\d{2})/i);
      if (m && gueltig(m[1].match(DATUM)) && gueltig(m[2].match(DATUM))) { out.felder['nk-von'] = iso(m[1].match(DATUM)); out.felder['nk-bis'] = iso(m[2].match(DATUM)); }
      // nicht „Gesamtwohnfläche“ (stand im Foto vor „Ihre Wohnfläche“, Fototest 04.12.2026: 480 statt 72)
      // Foto: ab 4 Ziffern ohne Komma oder Punkt ist das Komma verloren („75000 m²“ statt 750,00; Generator-Testsatz 07.12.2026): leer und unsicher
      const kaputtF = (x, id) => { if (opt.foto && /^\d{4,}$/.test(x)) { out.unsicher.push(id); return true; } return false; };
      const wfl = String(text).match(/(?:^|[^A-Za-zÄÖÜäöüß])(?:Ihre |Wohn)fläche\s*:?\s*(\d+(?:,\d+)?)\s*m/i); if (wfl && !kaputtF(wfl[1], 'nk-wfl')) out.felder['nk-wfl'] = +wfl[1].replace(',', '.');
      const gfl = String(text).match(/Gesamt(?:wohn)?fläche\s*:?\s*(\d+(?:[.,]\d+)?)\s*m/i); if (gfl && !kaputtF(gfl[1], 'nk-gfl')) out.felder['nk-gfl'] = +gfl[1].replace('.', '').replace(',', '.');
      // Plausibilität je Posten (Fototest 03.12.2026: Texterkennung verliert die Spalte „Ihr Anteil“, dann stand die Hauskosten-Zahl als Anteil da):
      // Hat die Tabelle die Spalten Gesamtkosten und Anteil, braucht ein Posten beide Beträge. Anteil nie größer als die Gesamtkosten; bei
      // Umlage nach Wohnfläche Anteil = Gesamtkosten × Wohnfläche ÷ Gesamtfläche (Spielraum 1 €). Sonst Posten weglassen (bitte selbst eintragen).
      // Die eigene Wohnfläche ist kleiner als die Gesamtfläche; sonst ist eine der beiden falsch gelesen: beide leer
      if (out.felder['nk-wfl'] != null && out.felder['nk-gfl'] != null && out.felder['nk-wfl'] >= out.felder['nk-gfl']) { delete out.felder['nk-wfl']; delete out.felder['nk-gfl']; out.unsicher.push('nk-wfl', 'nk-gfl'); }
      // Foto: Kopfzeile oft zerrissen („Ihr Anteil“ in eigener Zeile) – dann zählen beide Wörter irgendwo im Brief oder eine Postenzeile mit zwei
      // Beträgen (Generator-Testsatz 07.12.2026: sonst stand die Gesamtkosten-Zahl als Anteil da)
      const zweiSp = /Gesamt(?:kosten|betrag)\W{0,5}(?:\w+\W{1,3}){0,2}(?:Ihr(?:e)? )?Anteil/i.test(text) ||
        (opt.foto && (/\bIhr(?:e)?\s+Anteil\b/i.test(text) || (/Ges\w{0,3}mt(?:kosten|betrag)/i.test(text) && /\bAnteil\b/i.test(text)) || z.some((zl) => POSTEN.test(zl) && betraege(zl).length >= 2)));
      const wf = out.felder['nk-wfl'], gf = out.felder['nk-gfl'];
      for (const zl of z) {
        if (!POSTEN.test(zl)) continue;
        let b = betraege(zl); if (!b.length) continue;
        // Komma verloren („21300 €“ statt 213,00 €; Generator-Testsatz 07.12.2026): Posten weglassen, bitte selbst eintragen
        if (cent && /(?:^|[^\d.,])\d{4,}\s?(?:€|EUR\b|Euro\b)/.test(zahlNorm(zl))) { if (out.unsicher.indexOf('nk-posten') < 0) out.unsicher.push('nk-posten'); continue; }
        // „Müllkosten 143,16€ 3 143,16€“ (Spalte Umlageschlüssel „3“): keine Leerzeichen-Tausender, wenn der Anteil sonst größer wäre als die Gesamtkosten
        if (b.length > 1 && b[b.length - 1] > b[0]) {
          const b2 = [...zahlNorm(zl).matchAll(/(?:^|[^\d.,])(\d{1,3}(?:\.\d{3})*,\d{2})(?!\d)/g)].map((x) => +x[1].replace(/\./g, '').replace(',', '.'));
          if (b2.length === b.length && b2[b2.length - 1] <= b2[0]) b = b2;
        }
        // Foto: ein einzelner Betrag, daneben eine Zeile nur mit Beträgen – die Zeile ist zerrissen (Anteil oder Gesamtkosten in der Nachbarzeile;
        // Generator-Testsatz 07.12.2026): Posten weglassen
        const zi = z.indexOf(zl);
        const rest1 = (x) => nurBetraege(x) || (betraege(x).length > 0 && !POSTEN.test(x) && !/Summe|Vorauszahl|Heiz|fläche|Abrechnungszeitraum|Nachzahlung|Guthaben/i.test(x.replace(/^\S*Wohnfläche\b/i, '')));
        if (opt.foto && b.length === 1 && [zi - 1, zi + 1].some((j) => j >= 0 && j < z.length && rest1(z[j]))) { if (out.unsicher.indexOf('nk-posten') < 0) out.unsicher.push('nk-posten'); continue; }
        const p = { bez: zl.match(POSTEN)[0], gesamt: b.length > 1 ? b[0] : '', anteil: b[b.length - 1], flaeche: /m²|Wohnfläche|qm/i.test(zl) };
        const falsch = (zweiSp && b.length < 2) || (b.length > 1 && p.anteil > p.gesamt) ||
          (b.length > 1 && p.flaeche && wf > 0 && gf > wf && Math.abs(p.gesamt * wf / gf - p.anteil) > 1);
        if (falsch) { if (out.unsicher.indexOf('nk-posten') < 0) out.unsicher.push('nk-posten'); continue; }
        out.posten.push(p);
      }
    }
    // quer und ohne Lage gelesen (verdreht): keine Werte aus Tabellen, nur Kennungen; alles andere bitte selbst eintragen
    if (quer) {
      const drin = (id) => zeile[id] == null || (zeile[id] >= quer[0] && zeile[id] <= quer[1]);
      for (const id of Object.keys(out.felder)) if ((f[id] || /-(?:miete|heiz)$|^nk-(?:wfl|gfl|voraus)$|^wg-n$/.test(id)) && drin(id)) { delete out.felder[id]; if (out.unsicher.indexOf(id) < 0) out.unsicher.push(id); }
      if (out.posten.length) { out.posten = []; if (out.unsicher.indexOf('nk-posten') < 0) out.unsicher.push('nk-posten'); }
      out.verdreht = true;
    }
    out.abgeleitet = out.abgeleitet.filter((id) => out.felder[id] != null); // nur Felder, die am Ende noch einen Wert haben
    out.herkunft = herkunft(out, z, zz, zeile, f);
    delete out.hk;
    return out;
  }
  // Herkunft jedes Felds (Auftrag Fotoerkennung 07.12.2026): die Zeile aus dem Brief, aus der der Wert stammt, zum Vergleichen in der Bestätigung.
  // Wert in der Zeile seines Stichworts: diese Zeile (wie gelesen, mit angehängten Nachbarzeilen). Sonst die Zeile, in der der Wert steht
  // (Kennungen, Datum, Fläche); berechnete Werte (Miete ohne Heizung) aus den Zeilen der Summanden. Unsichere Felder ohne Wert: die Zeile mit
  // dem Stichwort, damit man im Brief weiß, wo man nachsehen muss. Höchstens 160 Zeichen; kein Treffer: kein Eintrag.
  function herkunft(out, z, zz, zeile, f) {
    const h = {}, kurz = (x) => (x.length > 160 ? x.slice(0, 157) + '…' : x);
    const fmt = (v) => { const [g, c] = (Math.round(v * 100) / 100).toFixed(2).split('.'); return [g.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + c, g + ',' + c, String(v)]; };
    const mitWert = (v) => {
      if (typeof v === 'number') { const f1 = fmt(v); return z.find((l) => { const n = zahlNorm(l); return f1.slice(0, 2).some((x) => n.indexOf(x) >= 0) || (Number.isInteger(v) && new RegExp('(?:^|[^\\d.,])' + v + '(?!\\d|[.,]\\d)').test(n)); }); }
      const iso1 = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(v));
      if (iso1) { const d = iso1[3] + '.' + iso1[2] + '.' + iso1[1]; return z.find((l) => datumNorm(l).replace(/\b(\d)\./g, '0$1.').indexOf(d) >= 0); }
      const s1 = String(v).replace(/\s+/g, ''); return z.find((l) => l.replace(/\s+/g, '').indexOf(s1) >= 0);
    };
    for (const [id, v] of Object.entries(out.felder)) {
      let l = out.hk[id] || (zeile[id] != null && zz[zeile[id]] ? zz[zeile[id]] : null);
      // „Im Brief gelesen: …“ zeigt die echte Zeile. Umgebrochene Zeilen fügt zusammen() für die Suche aneinander; steht der Betrag aber schon in der eigenen Zeile, gehört die nächste nicht dazu
      // („Zahlbetrag 1.103,00“ wurde als „Zahlbetrag Rechtsbehelfsbelehrung 1.103,00“ gezeigt, Fund 27.12.2026, Test [gelesen-zeile]). Nur Anzeige, der Wert bleibt
      if (l && !out.hk[id] && typeof v === 'number' && z.indexOf(l) < 0) { const w1 = l.split(/\s+/)[0], n = fmt(v).slice(0, 2), echt = z.find((x) => x.split(/\s+/)[0] === w1 && l.length > x.length && n.some((y) => { const t = zahlNorm(x); return t.endsWith(y) && !/[\d.,]/.test(t.charAt(t.length - y.length - 1)); })); if (echt) l = echt; }
      if (!l && id === 'wg-n') { const i = z.findIndex((x) => /Haushaltsmitglied/i.test(x)); if (i >= 0) l = /\d/.test(z[i]) || i === 0 ? z[i] : z[i - 1] + ' · ' + z[i]; }
      if (!l && /-miete$/.test(id)) { const gm = z.find((x) => /Grundmiete|Kaltmiete/i.test(x) && betraege(x).length), nk = z.find((x) => /^Nebenkosten|Betriebskosten/i.test(x) && betraege(x).length); l = [gm, nk].filter(Boolean).join(' + ') || null; }
      if (!l) l = mitWert(v) || null;
      if (l) h[id] = kurz(l);
    }
    if (out.datum) { const l = mitWert(out.datum); if (l) h.datum = kurz(l); }
    for (const id of out.unsicher) {
      if (h[id] || !f[id]) continue;
      const [muster, o] = f[id], l = z.find((x) => muster.some((re) => re.test(x)) && !(o && o.ohne && o.ohne.some((re) => re.test(x))));
      if (l) h[id] = kurz(l);
    }
    return h;
  }

  // Briefkopf mit Anschrift in Kommas: „…, Straße 4, 12345 Ort“ (Straße mit Hausnummer, dann Postleitzahl und Ort am Zeilenende)
  const KOMMA_ANSCHRIFT = /,\s*[A-ZÄÖÜ][^,]{2,40}\s\d+\s?[a-z]?,\s*\d{5}\s+[A-ZÄÖÜ][\wäöüß.\- ]{1,40}$/;
  // Kennungen für das Schreiben: Stelle (Briefkopf), Aktenzeichen, Nummer der Bedarfsgemeinschaft, Kindergeldnummer, Versichertennummer
  function kennungen(z, text, foto) {
    const k = {};
    const istStelle = (l) => /\b(Jobcenter|Landratsamt|Sozialamt|Bezirk|Stadt |Stadtverwaltung|Gemeinde|Wohngeld|Familienkasse|Pflegekasse|Krankenkasse|AOK|BKK|IKK|Barmer|DAK|Techniker|Knappschaft|Hausverwaltung|Immobilien|Wohnungs|Verwaltung)/i.test(l) && (l.length <= 80 || (l.length <= 120 && KOMMA_ANSCHRIFT.test(l))) && !/\d{2}\.\d{2}\.\d{4}/.test(l) && !/@|E-Mail|Telefon|Sachbearbeit/i.test(l) && !/^[\wÄÖÜäöüß-]*bescheid\b/i.test(l) && !/^(?:bei|der|die|das|des|dem|den|für|im|in|am|an|vom|von|zur|zum|und|mit)\s/.test(l) && !/\bUhr\b|\d{1,2}:\d{2}|www\.|\.(?:de|example)\b/i.test(l); // nicht „bei der Muster-Krankenkasse“ (Zusatz unter dem Namen) und keine Fußzeile mit Öffnungszeiten oder Internetadresse (Fototest 04.12.2026); „Wohngeldbescheid“ als Betreff ist keine Stelle (ML Kit, Fototest 03.12.2026)
    // Briefkopf: erste passende Zeile oben; pdf.js liefert den Kopf manchmal erst nach Fußzeile und Text, dann nur mit Postleitzahl
    const stelle = z.slice(0, 8).find(istStelle) || z.slice(0, 40).find((l) => istStelle(l) && /\b\d{5}\b/.test(l));
    if (stelle) {
      // Rest eines Rahmens aus der Texterkennung („… am Main |“), Logo-Rest vorn („m Jobcenter …“, „(N Stadt …“, „& Muster-Pflegekasse“)
      let s = stelle.replace(/[\s|_]+$/, '').trim().replace(/^(?:[^A-Za-zÄÖÜäöüß0-9]*\s*[A-Za-z]{1,2}\s+|[^A-Za-zÄÖÜäöüß0-9]+\s*)(?=[A-ZÄÖÜ][a-zäöüß])/, '');
      // Rücksendezeile („Jobcenter Musterstadt · Amtsweg 1 · 99999 Musterstadt“, Texterkennung mit „-“ statt „·“): nur der Name der Stelle
      // (Prüfung Musterbriefe 03.12.2026). Ein Bindestrich im Namen ohne Leerzeichen („Muster-Pflegekasse“) bleibt.
      // ML Kit setzt den Trennstrich direkt ans Wort („Musterstadt- Wohngeldstelle- Rathausplatz 2“, Fototest 03.12.2026)
      // Nachbarspalte „(Bitte bei jeder Vorsprache oder Schriftwechsel angeben)“ neben dem Namen der Stelle gehört nicht zum Empfänger (Test [r9-kizbrief])
      // ebenso die Bezeichnung daneben („Jobcenter Nürnberg-Stadt   BG-Nummer:“)
      s = s.replace(/\s*\(\s*(?:bitte\b|bei jede)[\s\S]*$/i, '').replace(/[\s,·|]+(?:Aktenzeichen|Geschäftszeichen|(?:Ihr|Mein|Unser) Zeichen|BG-?\s?(?:Nummer|Nr\.?)|Kindergeld-?\s?(?:nummer|Nr\.?)|Datum|Telefon|Telefax|Dienstgebäude|Dienststelle|Postanschrift|Auskunft erteilt)\s*:?\s*$/i, '');
      const teile = teileAn(s, /\s+[·•|–—:«»-]\s+|([a-zäöüß])-\s+/g);
      // Kopf der Folgeseiten („Muster-Pflegekasse · Versichertennummer … · Bescheid vom …“): am Trennpunkt abschneiden
      // Ausnahme: Kopfzeile mit Anschrift in Kommas („Stadt Nürnberg - Sozialamt, Dietzstraße 4, 90443 Nürnberg“): bleibt ganz, so steht der
      // Empfänger im Brief (Prozesstest 13.12.2026: sonst nur „Stadt Nürnberg“ ohne Amt und Anschrift)
      if (teile.length > 1 && !KOMMA_ANSCHRIFT.test(s) && (/\b\d{5}\b|Postfach|nummer|Versich|Bescheid|Seite|Zeichen/i.test(teile.slice(1).join(' ')) || /\s[·•«»]\s/.test(s))) s = teile[0].trim();
      // Rücksendezeile ganz ohne Trennzeichen („Jobcenter Musterstadt Amtsweg 1 99999 Musterstadt“, ML Kit): ab Straße mit Hausnummer bzw. Postleitzahl weg
      // (Anschrift mit Kommas wie „Jobcenter Nürnberg-Stadt, Richard-Wagner-Platz 5, 90443 Nürnberg“ bleibt ganz: so steht sie im Brief)
      if (s.indexOf(',') < 0) s = s.replace(/[\s-]+(?:[A-ZÄÖÜ][\wäöüß.]*(?:weg|straße|str\.|platz|gasse|allee|ring|damm|ufer)|Postfach)\s*\d[\s\S]*$/i, '').replace(/\s+\d{5}\s[\s\S]*$/, '').replace(/[\s·•\-–—]+$/, '');
      // Logo-Rest vor „Jobcenter …“/„Familienkasse …“ („Feng Jobcenter Musterstadt“): Diese Stellen heißen immer so am Anfang
      const kern = s.match(/\b(?:Jobcenter|Familienkasse)\b/);
      if (kern && kern.index > 0 && kern.index <= 12) s = s.slice(kern.index);
      // Nur das Gattungswort („Jobcenter“ ohne Ort, Foto quer, Fototest 04.12.2026): kein Empfänger, lieber leer
      k.stelle = /^(?:Jobcenter|Sozialamt|Landratsamt|Wohngeldstelle|Pflegekasse|Krankenkasse|Familienkasse|Stadtverwaltung|Hausverwaltung|Verwaltung|Gemeinde|Stadt|Bezirk)$/i.test(s) ? null : s;
    }
    const m = (re) => { const x = text.match(re); return x ? x[1].replace(/\s+/g, ' ').trim() : null; };
    // BG-Nummer: „123 A 12345“ oder wie im BA-Bescheid „73514//0000002“ (Dienststelle // laufende Nummer)
    // Texterkennung (Foto): Satzzeichen statt Doppelpunkt, Unterstrich davor, Leerzeichen in der Nummer, „/“ oder „/ /“ statt „//“
    // („BG-Nummer. _73514//0000002“, „BG Nummer: 735 14 / 0000002“). Ergebnis immer in der Form „73514//0000002“ bzw. „123A12345“.
    // Innerhalb der Nummer nur Leerzeichen, keine Zeilenwechsel ([^\S\n]).
    const bgRoh = text.match(/(?:BG[- ]?Nummer|BG[- ]?Nr\.?|Nummer der Bedarfsgemeinschaft|Bedarfsgemeinschaft(?:snummer)?(?:\s*Nr\.?)?)[\s:.,;_|'"‚‘’„“”`´-]*((?:\d[^\S\n]?){4}\d[^\S\n]?\/[^\S\n]?\/?[^\S\n]?(?:\d[^\S\n]?){4,7}\d|\d{3}\s?[A-Z]?\s?\d{5,8})/i);
    if (bgRoh) {
      const r = bgRoh[1].replace(/\s+/g, ''), t = r.match(/^(\d{5})\/\/?(\d{5,8})$/);
      k.bg = t ? t[1] + '//' + t[2] : bgRoh[1].replace(/\s+/g, ' ').trim();
      // Nach „//“ stehen 7 Ziffern. Die Texterkennung liest „//0“ als „//10“ (Fototest 03.12.2026): bei 8 Ziffern mit führender 1 diese
      // weglassen und die Nummer als unsicher melden (bitte prüfen)
      if (t && t[2].length === 8 && t[2][0] === '1') { k.bg = t[1] + '//' + t[2].slice(1); k.bgUnsicher = true; }
    } else {
      // Andere Schreibweise kommunaler Jobcenter: „82746BG0033542“ (Muster Jobcenter Ingolstadt, ingolstadt.de, abgerufen 20.12.2026), dort auch hinter „Mein Zeichen“
      // Mit Bezeichnung davor („BG-Nummer: 735BG12345“, „BG-Nr. 73514-BG-0012345“) auch andere Längen und Bindestriche (Paket 1, Punkt 8, Test [p1-bg])
      const b2 = text.match(/(?:^|[^\dA-Za-z])(\d{5})[^\S\n]?-?[^\S\n]?BG[^\S\n]?-?[^\S\n]?(\d{7})(?![\d])/) ||
        text.match(/(?:BG[- ]?Nummer|BG[- ]?Nr\.?|Nummer der Bedarfsgemeinschaft|Bedarfsgemeinschaft(?:snummer)?(?:\s*Nr\.?)?)[^\S\n:.,;_|'"‚‘’„“”`´-]*[:.,;_|'"‚‘’„“”`´-]*[^\S\n]*(\d{3,6})[^\S\n]?-?[^\S\n]?BG[^\S\n]?-?[^\S\n]?(\d{4,8})(?![\dA-Za-z])/i);
      k.bg = b2 ? b2[1] + 'BG' + b2[2] : null;
    }
    // Nur in derselben Zeile (Generator-Testsatz 07.12.2026: „Aktenzeichen“ allein, darunter „Frau Zimmer 1.23“ aus Anschrift und Infoblock)
    // Zeichen muss eine Ziffer enthalten: sonst wäre im Spaltenkopf „Unser Zeichen   Datum“ das Wort „Datum“ das Zeichen
    const az = text.match(/(?:Aktenzeichen|Geschäftszeichen|Unser Zeichen|Mein Zeichen|Az\.|Wohngeldnummer)[^\S\n]*:?[^\S\n]*([A-Za-z0-9][A-Za-z0-9.\/-]*(?: [A-Za-z0-9.\/-]+){0,3})\s*$/im);
    // Leerzeichen der Texterkennung nach Punkt oder um Bindestriche in der Nummer („50. 3-GS-0778“, „50.3 - GS“) entfernen
    // Foto: nur bis zum ersten Wort aus Buchstaben (ML Kit hängt Nachbarspalten an: „50.2-WG-2026/55755 BIC MUSTDEXXXXX“, „Seite 1 von 1“)
    // … und ohne Rest ohne Ziffern am Ende (Logo-Rest „ES“, „n“, „ww“ aus dem Rand)
    if (az && foto) {
      let t = az[1].split(' '); const i = t.findIndex((w, j) => j > 0 && /^[A-Za-zÄÖÜäöüß]{3,}$/.test(w)); if (i > 0) t = t.slice(0, i);
      while (t.length > 1 && !/\d/.test(t[t.length - 1])) t.pop();
      az[1] = /\d/.test(t[0]) ? t.join(' ') : '';
    }
    k.az = az && /\d/.test(az[1]) ? az[1].replace(/\s+/g, ' ').trim().replace(/(\d)\.\s(?=\d)/g, '$1.').replace(/([\dA-Z])\s?-\s?(?=[\dA-Z])/g, '$1-') : null;
    // „Mein Zeichen“ (BA-Briefkopf) ist das Zeichen der Sachbearbeitung, nie die BG-Nummer (Fototest Musterbescheid 03.12.2026)
    k.azMein = !!(k.az && /^Mein Zeichen/i.test(az[0]));
    // Foto: Die Zeichenstellen im Text sagen nichts über Spalten (Generator-Testsatz 07.12.2026: „Aktenzeichen“ / „Frau Zimmer 1.31“ → „1.31“)
    if (!k.az && !foto) {
      // Spaltenkopf „Unser Zeichen“ ohne Wert, Wert genau darunter (nur mit erhaltenen Spalten, z. B. PDF-Layout; sonst unsicher und leer)
      const roh = text.split(/\r?\n/);
      for (let i = 0; i + 1 < roh.length && i < 60; i++) {
        const sp = roh[i].search(/Unser Zeichen|Aktenzeichen|Geschäftszeichen/);
        if (sp < 0 || /\d/.test(roh[i].slice(sp))) continue;
        const w = /\S+/g; let x;
        while ((x = w.exec(roh[i + 1]))) if (Math.abs(x.index - sp) <= 6 && /\d/.test(x[0]) && !DATUM.test(x[0]) && x[0].length >= 4) { k.az = x[0].replace(/,$/, ''); break; }
        if (k.az) break;
      }
    }
    k.kg = m(/(?:Kindergeldnummer|Kindergeld-Nr\.?)\s*:?\s*(\d{3}\s?FK\s?\d{4,8})/i);
    k.vnr = m(/(?:Versichertennummer|Versicherten-Nr\.?|Krankenversichertennummer)\s*:?\s*([A-Z]\d{9})/i);
    return k;
  }

  // Was die App bei Briefen ohne Rechnung sagt
  const ERKLAERUNG = {
    anh: 'Eine Anhörung kommt, bevor das Amt etwas zu deinen Ungunsten entscheidet, zum Beispiel Geld zurückfordert oder kürzt. Du darfst dich innerhalb der genannten Frist äußern. Erkläre kurz, wie es war, und lege Belege bei. Wenn du nicht antwortest, entscheidet das Amt nach Aktenlage.',
    kg: 'Das ist wohl ein Bescheid der Familienkasse über Kindergeld. Bist du nicht einverstanden, heißt das hier Einspruch, nicht Widerspruch (§ 347 AO). Der Einspruch muss innerhalb eines Monats bei der Familienkasse sein. Der Monat beginnt, wenn der Bescheid als bekannt gegeben gilt: bei Post am vierten Tag, nachdem die Familienkasse ihn zur Post gegeben hat – meist ist das das Datum des Bescheids (§§ 122, 355 AO). Was genau gilt, steht am Ende des Bescheids. SoLo rechnet Kindergeld-Bescheide nicht nach.',
    termin: 'Das Amt lädt dich zu einem Termin ein. Geh hin und nimm den Brief, deinen Ausweis und die genannten Unterlagen mit. Kannst du nicht kommen (zum Beispiel krank), sag vor dem Termin ab und nenne den Grund, bei Krankheit mit Bescheinigung vom Arzt. Beim Jobcenter gilt: Wer wiederholt ohne wichtigen Grund nicht kommt, bekommt einen Monat lang weniger Geld (§ 32 SGB II). Wer drei Termine nacheinander ohne wichtigen Grund versäumt, kann den Anspruch auf das Geld ganz verlieren (§ 7b Abs. 4 SGB II). Steht im Brief etwas von Widerspruch? Ein Widerspruch ändert nichts am Termin. Du musst trotzdem hingehen (§ 39 SGB II).',
    mit: 'Das Amt braucht noch Unterlagen. Reiche sie bis zur genannten Frist ein, am besten mit Kopie und Eingangsbestätigung. Wenn du etwas nicht rechtzeitig schaffst, schreib das vor Ablauf der Frist und nenne einen Termin. Ohne Unterlagen kann das Amt die Leistung ganz oder teilweise versagen (§ 66 SGB I).'
  };
  // Frist für Anhörung und Mitwirkung: Zeile für Zeile, nur aus Zeilen mit einem Frist-Wort („äußern“, „Unterlagen“, „Frist“ …).
  // Ein anderes Datum im Brief („Leistungen bis zum 31.01.2027 bewilligt“) wäre zu spät. Bei mehreren Daten zählt das früheste;
  // ein festes Datum geht vor einer Dauer („innerhalb von zwei Wochen“). Ergebnis: { frist, zeile, abBrief } oder null.
  // abBrief: Die Zeile sagt, dass die Frist ab dem Datum des Schreibens läuft (dann nie ab dem Tag des Erhalts rechnen).
  const FRIST_WORT = /(?:^|[^A-Za-zÄÖÜäöüß])(?:äußer|Äußer|Stellung|einreich|einzureich|reichen Sie|vorleg|vorzuleg|legen Sie|Unterlagen|nachreich|nachzureich|Frist|Widerspruch|Gelegenheit|mitteil|mitzuteil|Nachweis|Rückmeldung|senden Sie|schicken Sie|zukommen|übersenden)/i;
  const FRIST_ANFANG = /(?:bis zum|bis spätestens(?: zum)?|spätestens bis zum?|spätestens am|bis einschließlich|innerhalb von|innerhalb eines|innerhalb einer|binnen|bis)\s*$/i;
  // Datum mit Monatsnamen („15. Dezember 2026“, abgekürzt „15. Dez. 2026“, „15. Dez 2026“, Prüfbibliothek [pb-brief-datum] 12.12.2026) nur zum
  // Suchen in „15.12.2026“ umschreiben; angezeigt wird die Zeile wie im Brief
  const MONATE = ['jan', 'feb', 'mär', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dez'];
  const MONAT_RE = /\b(\d{1,2})\.\s*(Januar|Februar|März|Maerz|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Jan|Feb|Mär|Mrz|Maer|Apr|Jun|Jul|Aug|Sept|Sep|Okt|Nov|Dez)(?:\.\s*|\s+)(20\d{2})\b/gi;
  function mitZahlMonat(z) {
    return String(z).replace(MONAT_RE, (x, d, m, y) => d + '.' + (MONATE.indexOf(m.toLowerCase().replace(/^(maer|mrz)/, 'mär').slice(0, 3)) + 1) + '.' + y);
  }
  // „bis 15.12.2026“ ohne „zum“ nur als Frist, wenn ein Frist-Wort in der Zeile steht und das „bis“ keinen Zeitraum abschließt
  // („01.01.2026 bis 30.06.2026“, „Leistungen bis 30.06.2027“ ohne Frist-Wort).
  function bisOhneZum(z, m) { return /^bis$/i.test(m[0].replace(/\s*\d.*$/, '').trim()) && (!FRIST_WORT.test(z) || /\d{1,2}\.\d{1,2}\.20\d{2}\s*$/.test(z.slice(0, m.index).trim()) || /bewillig|Zeitraum|gilt|gültig|Leistungen/i.test(z)); }
  const AB_BRIEF = /\bab (?:dem )?(?:Datum|Ausstellungsdatum) (?:dieses|des|dieser|der) (?:Schreibens|Briefe?s|Bescheide?s|Mitteilung|Anhörung|Aufforderung)|\bnach (?:dem )?Datum (?:dieses|des) (?:Schreibens|Briefe?s)|\bvom Datum dieses Schreibens an\b/i;
  // Kein Fristende, sondern ein Zeitraum oder eine Beschreibung der Unterlagen (Prüfung Brief 02.12.2026, G6): „für die Zeit vom 01.09. bis zum 30.11.“,
  // „Unterlagen, die bis zum 01.11.2026 ausgestellt wurden“, „(Zeitraum September bis November)“
  function keinFristende(z, m) {
    const vor = z.slice(0, m.index), nach = z.slice(m.index + m[0].length, m.index + m[0].length + 40);
    if (/\d{1,2}\.\d{1,2}\.20\d{2}\s*$|\b(?:vom|ab dem|ab)\s+\d{1,2}\.\d{1,2}\.(?:20\d{2})?\s*$/i.test(vor.trim() + ' ') && /^bis/i.test(m[0])) return true;
    if (/^\s*(?:ausgestellt|datiert|erstellt|entstanden|angefallen)/i.test(nach)) return true;
    return /^\s*\(?\s*Zeitraum/i.test(nach) && /(?:Abrechnung|Kontoauszüge|Lohn|Nachweise?) für/i.test(vor);
  }
  // Ausdrückliche Frist-Wörter gehen in derselben Zeile vor einem bloßen „bis zum“ („Lohnabrechnungen bis zum 30.11. … spätestens am 15.12. einreichen“)
  const STARK = /^(?:bis spätestens|spätestens|bis einschließlich|Frist|Termin)/i;
  function fristMitZeile(text) {
    const zl = zeilen(text), re = new RegExp(FRIST.source, 'gi');
    let fest = null, dauer = null;
    for (let i = 0; i < zl.length; i++) {
      let z = zl[i];
      if (FRIST_ANFANG.test(z) && i + 1 < zl.length) z += ' ' + zl[i + 1]; // „… bis zum“ am Zeilenende, Datum in der nächsten Zeile
      // Satz läuft in der nächsten Zeile weiter („… sich bis zum 03.12.2026 zu den für die“ / „Entscheidung erheblichen Tatsachen zu äußern.“):
      // Frist-Wort aus dem Rest des Satzes (nur bis zum Satzende; Generator-Testsatz 07.12.2026)
      else if (!FRIST_WORT.test(z) && i + 1 < zl.length && !/[.!?:]$/.test(z)) { const rest = zl[i + 1].split(/[.!?](?:\s|$)/)[0]; if (FRIST_WORT.test(rest)) z += ' ' + rest; }
      if (!FRIST_WORT.test(z)) continue;
      const zeile = z.length > 160 ? z.slice(0, 157) + '…' : z;
      z = datumNorm(z);
      let m; re.lastIndex = 0; const kand = [];
      while ((m = re.exec(z))) {
        if (bisOhneZum(z, m) || keinFristende(z, m)) continue;
        kand.push({ m, stark: STARK.test(m[0]) });
      }
      const nurStark = kand.some((k) => k.stark && DATUM.test(k.m[1]));
      for (const { m, stark } of kand) {
        const d = m[1].match(DATUM);
        if (d) { if (nurStark && !stark) continue; if (!gueltig(d)) continue; const x = iso(d); if (!fest || x < fest.iso) fest = { frist: m[1], zeile, iso: x }; }
        else if (!dauer) dauer = { frist: m[1], zeile, abBrief: AB_BRIEF.test(z) };
      }
    }
    if (fest) return { frist: fest.frist, zeile: fest.zeile, abBrief: false };
    return dauer;
  }
  // Einladung: der Termin selbst („am 10.12.2026 um 09:30 Uhr“, „Termin: 10.12.2026“, „am Donnerstag, den 10.12.2026, um 9 Uhr“).
  // Ergebnis wie fristMitZeile: { frist, zeile, abBrief: false, termin: true } oder null
  // Auch „am 10.12.2026 zwischen 9 und 12 Uhr“ (Ankündigung eines Anrufs zur telefonischen Begutachtung, § 142a Abs. 4 SGB XI)
  const TERMIN = /(?:\bam|\bfür|\bTermin\s*:?)\s+(?:(?:Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag),?\s+(?:den\s+)?)?(\d{1,2}\.\d{1,2}\.20\d{2})(?=\s*,?\s*(?:um|ab|von|zwischen)\s*\d{1,2}(?:[:.]\d{2})?\s*(?:Uhr|und|bis|-|–)|\s*$|\s*[.,;])/i;
  function terminMitZeile(text) {
    for (const zz of zeilen(text)) {
      const z = datumNorm(zz), m = z.match(TERMIN);
      if (!m || !/Uhr|Termin|kommen|erscheinen|Gespräch|Einladung|anrufen|\bruft\b|Anruf/i.test(z)) continue;
      const d = m[1].match(DATUM); if (!d || !gueltig(d)) continue;
      return { frist: m[1], zeile: zz.length > 160 ? zz.slice(0, 157) + '…' : zz, abBrief: false, termin: true };
    }
    return null;
  }
  // Einladung oder Ankündigung zur Pflegebegutachtung (Medizinischer Dienst, Medicproof, Pflegekasse): kein Bescheid und kein Gutachten.
  // Verkaufsprüfung Pflege 05.12.2026 (Funde 3 und 4): Solche Briefe liefen in die Gutachten-Prüfung („0 von 100 Punkten“) oder galten wegen
  // „§§ 60, 66 SGB I“ als Aufforderung, Unterlagen nachzureichen. Ergebnis wie terminMitZeile oder null.
  // Nicht: Bescheid (Rechtsbehelfsbelehrung), das Gutachten selbst (Module, Punkte), Bericht über eine Begutachtung, die schon war.
  // Zweitprüfung 05.12.2026: auch nicht Anhörung (§ 24 SGB X), Absage eines Termins, Termine anderer Stellen (Jobcenter, Agentur für Arbeit,
  // Rentenversicherung, Versorgungsamt, Gericht), die einen Pflegegrad nur erwähnen, und nicht das Deckblatt eines Gutachtens.
  // Im Zweifel null: Dann gilt die allgemeine Erkennung (Einladung, Anhörung, Brief der Pflegekasse).
  const BG_ANDERE = /Jobcenter|Agentur für Arbeit|Arbeitsagentur|Rentenversicherung|Versorgungsamt|Familienkasse|Sozialamt|Ärztliche[rn]? Dienst|Berufspsychologisch|Grad der Behinderung|Schwerbehinder|(?:Sozial|Amts|Betreuungs|Land|Verwaltungs)gericht|Beweisanordnung/i;
  const BG_ANH = /Anhörung|§\s*24\s*(?:Abs\.\s*\d\s*)?(?:SGB\s*X\b|des Zehnten)|beabsichtigen wir|wir beabsichtigen|Gelegenheit[^.\n]{0,60}(?:äußern|Stellungnahme)/i;
  const BG_ABSAGE = /Absage|abgesagt|abzusagen|entfällt|entfallen|findet nicht statt|nicht stattfinden|storniert/i;
  const BG_GUTACHTEN = /Summe der Einzelpunkte|Gewichtete Punkte|Gesamtpunkt|\bModul\s*[1-6]\b|Pflegebegründende Diagnose|Festgestellter Pflegegrad|Ergebnis\s*:\s*Pflegegrad/i;
  function begutachtung(text) {
    const t = verbinde(text);
    if (bescheidMerkmale(t)) return null;
    if (!/Begutachtung|Hausbesuch|Telefoninterview/i.test(t) || !/Medizinische[rn]? Dienst|Medicproof|Pflegekasse|Pflegeversicherung|Pflegebedürftigkeit|Pflegebegutachtung/i.test(t)) return null;
    if (BG_GUTACHTEN.test(t) || BG_ANDERE.test(t) || BG_ANH.test(t) || BG_ABSAGE.test(t)) return null;
    // Überschrift „Gutachten zur Feststellung der Pflegebedürftigkeit“ (ohne Satzende): das Gutachten selbst, keine Einladung
    if (zeilen(t).slice(0, 15).some((z) => /^\s*(?:Pflege)?gutachten\b/i.test(z) && !/[.,;]\s*$/.test(z) && !/\b(?:erstellen|beauftragt|Termin)\b/i.test(z))) return null;
    const tm = terminMitZeile(t);
    if (!tm || /\b(?:fand|wurden?|hat|haben|war)\b[^\n]{0,110}\b(?:statt|begutachtet|besucht)\b|\bwar am\b/i.test(tm.zeile)) return null;
    return tm;
  }
  // Begutachtung am Telefon oder per Video statt zu Hause (§ 142a SGB XI, https://www.gesetze-im-internet.de/sgb_11/__142a.html, Abruf
  // 05.12.2026): strukturiertes Telefoninterview, ergänzend oder statt der Untersuchung im Wohnbereich; der Wunsch nach einem Besuch zu Hause
  // hat Vorrang (Abs. 4). Nur zusammen mit begutachtung(text) verwenden (offener Punkt der Zweitprüfung 05.12.2026, PR #283).
  // Nicht: „Sie erreichen uns telefonisch …“, „Passt der Termin nicht, rufen Sie uns an“ (stehen auch in Briefen zum Hausbesuch)
  // Ausdrücklich: telefonische Begutachtung, Telefoninterview, Begutachtung per Telefon oder Video. „Anrufen“ allein zählt nur ohne jedes Merkmal
  // eines Hausbesuchs: Briefe zum Hausbesuch kündigen oft einen Anruf an („ruft Sie am Vortag an, um den Termin zu bestätigen“). Wer dann nicht
  // zu Hause ist, riskiert die Leistung (§ 66 SGB I). Unabhängige Prüfung PR #300.
  const BG_TEL_SICHER = /telefonische[nrs]?\s+(?:Begutachtung|Interview)|Telefoninterview|Videotelefonie|Begutachtung[^.\n]{0,100}\b(?:telefonisch|per Telefon|am Telefon|per Video)\b|\b(?:telefonisch|per Telefon|am Telefon|per Video)\b[^.\n]{0,60}\b(?:begutacht\w*)\b/i;
  const BG_TEL_ANRUF = /\b(?:Gutachter(?:in)?|wir|Medizinische[rn]? Dienst)\b[^.\n]{0,40}\bruf(?:t|en)\s+Sie\b[^\n]{0,80}?\ban\b|\b(?:wird|werden)\s+Sie\b[^\n]{0,60}?\banrufen\b/i;
  const BG_HAUS = /besuch(?:t|en)\s+Sie|zu Hause|Hausbesuch|in Ihrer Wohnung|Wohnbereich|bei Ihnen vorbei|in Ihrer Häuslichkeit/i;
  // „telefonisch anrufen“ mit Zeitfenster ist die Ankündigung des Telefoninterviews (§ 142a Abs. 4 SGB XI) – außer es geht nur um den Termin
  // eines Hausbesuchs („vorher/am Vortag … um den Termin zu bestätigen“). „Zu Hause (gut/telefonisch) erreichbar“ ist kein Hausbesuch-Merkmal
  // (Fund 07.12.2026: „wird Sie … zwischen 9 und 11 Uhr telefonisch anrufen … zu Hause gut erreichbar“ wurde als Hausbesuch gelesen).
  const BG_TEL_FENSTER = /\btelefonisch\s+(?:an)?ruf(?:en|t)\b|\bruf(?:t|en)\s+Sie\b[^.\n]{0,80}\btelefonisch\b[^.\n]{0,20}\ban\b/i;
  const BG_NUR_TERMIN = /\b(?:vorher|vorab|am Vortag|kurz vor)\b|Termin\w*\s+(?:zu\s+)?(?:bestätigen|vereinbaren|abzustimmen|abstimmen)|um\s+(?:den|einen)\s+Termin/i;
  const BG_ERREICHBAR = /zu Hause[^.\n]{0,30}\berreichbar\b/gi;
  function telefonisch(text) {
    const t = verbinde(text);
    if (BG_TEL_SICHER.test(t)) return true;
    const satz = (t.match(/[^.\n]*\btelefonisch\b[^.\n]*/gi) || []).find((z) => BG_TEL_FENSTER.test(z));
    if (satz && /\d{1,2}(?:[.:]\d{2})?\s*(?:und|bis|-|–)\s*\d{1,2}(?:[.:]\d{2})?\s*Uhr/i.test(satz) && !BG_NUR_TERMIN.test(satz)) return true;
    return BG_TEL_ANRUF.test(t) && !BG_HAUS.test(t.replace(BG_ERREICHBAR, ''));
  }
  // Private Pflegeversicherung (Pflege-Pflichtversicherung bei einem privaten Versicherungsunternehmen): Begutachtung durch Medicproof statt
  // durch den Medizinischen Dienst; dieselben Maßstäbe wie in der sozialen Pflegeversicherung (§ 23 Abs. 6 Nr. 1 SGB XI); das Verfahren richtet
  // sich nach dem Versicherungsvertrag, Streit gehört vor das Sozialgericht (§ 51 Abs. 1 Nr. 2 SGG). Abruf gesetze-im-internet.de 05.12.2026.
  function privatPflege(text) { return /Medicproof|private[nr]?\s+Pflege(?:pflicht)?versicherung|Pflegepflichtversicherung|Pflege-Pflichtversicherung/i.test(verbinde(text)); }
  // Frist je Art: Einladung → Termin, sonst Frist aus den Zeilen mit Frist-Wort
  function fristFuer(text, art) { return art === 'termin' ? terminMitZeile(text) || fristMitZeile(text) : fristMitZeile(text); }
  function frist(text, art) { const r = fristFuer(text, art); return r ? r.frist : null; }
  // Was für ein Bescheid (Prüfung Brief 02.12.2026, G3): Aufhebung/Erstattung, Minderung, Ablehnung. Für den Hinweis, dass der Widerspruch
  // die Kürzung meist nicht aufhält bzw. kein Geld bringt (§ 39 SGB II; SGB XII § 86a SGG; Wohngeld § 80 VwGO). null = keiner davon erkannt.
  // 'wsb' = Widerspruchsbescheid (Überschrift oben): Dagegen gibt es keinen neuen Widerspruch, nur die Klage (§ 87 SGG, § 74 VwGO);
  // die App zeigt dann „Klage bis …“ statt „Widerspruch bis …“ (unabhängige Prüfung 02.12.2026).
  // „zu erstatten“ nur als echte Forderung, nicht als allgemeiner Hinweis („Ändern sich die Verhältnisse, … Zu Unrecht erhaltene Leistungen
  // sind dann zu erstatten.“, Prüfung Musterbriefe 03.12.2026). Satz mit „dann“, „ggf.“, „wenn“, „falls“, „sofern“, „kann“, „müssten“ o. Ä. zählt nicht.
  function erstattenEcht(t) {
    const saetze = teileAn(String(t).replace(/\s+/g, ' '), /([.!?])\s+(?=[A-ZÄÖÜ])/g);
    // „…, dass zu Unrecht gezahltes Wohngeld zu erstatten ist“ (Belehrung im Antrag) ohne Betrag ebenso nicht
    return saetze.some((x) => /zu erstatten/i.test(x) && !/(?:^|[^\wäöüß])(?:dann|ggf\.|gegebenenfalls|wenn|falls|sofern|soweit|kann|können|könnten|müssten|würden?|wären|eventuell|möglicherweise)(?![\wäöüß])/i.test(x) &&
      !(/\bdass\b/i.test(x) && !betraege(x).length));
  }
  function unterart(text) {
    const t = verbinde(text);
    // Überschrift oben, auch gesperrt („W i d e r s p r u c h s b e s c h e i d“), hinter einem Betreff („Ihr Widerspruch vom … – Widerspruchsbescheid“),
    // als „Teilabhilfe- und Widerspruchsbescheid“ oder unter einem langen Briefkopf. Ohne Überschrift: „Gegen diesen Widerspruchsbescheid …“ oder
    // „Der Widerspruch wird zurückgewiesen“ zusammen mit einer Klage-Belehrung und ohne Belehrung über einen Widerspruch (Zweitprüfung 05.12.2026:
    // Sonst steht dort wieder „Widerspruch bis …“; § 78 Abs. 1, § 87 Abs. 2 SGG, gesetze-im-internet.de, Abruf 05.12.2026).
    const wz = zeilen(t).slice(0, 40).map((z) => (/^\s*(?:\S\s){6,}\S\s*$/.test(z) ? z.replace(/\s+/g, '') : z).trim());
    if (wz.some((z, i) => (i < 15 && /^Widerspruchsbescheid\b/i.test(z)) || /^(?:Teil)?abhilfe-?\s*und\s*Widerspruchsbescheid\b/i.test(z)
      || (z.length <= 100 && /Widerspruchsbescheid(?:\s+vom\s+\d{1,2}\.\s?\d{1,2}\.\s?\d{2,4})?\s*$/i.test(z) && !/\b(?:Sie|wir|uns|erhalten|sobald|durch|einen|einem|ergeht|entscheide[nt]|nach|mit|dem|den)\b/i.test(z)))) return 'wsb';
    if (/Gegen diesen Widerspruchsbescheid\b/i.test(t)) return 'wsb';
    // 'esb' = Einspruchsentscheidung (Familienkasse, Kindergeld nach dem EStG; Abgabenordnung): Dagegen gibt es keinen neuen Einspruch (§ 348 Nr. 1 AO),
    // nur die Klage beim Finanzgericht binnen eines Monats nach Bekanntgabe (§ 44 Abs. 1, § 47 Abs. 1 FGO; gesetze-im-internet.de, Abruf 05.12.2026)
    if (wz.some((z, i) => i < 15 && /^Einspruchsentscheidung\b/i.test(z)) || /Gegen diese Einspruchsentscheidung\b/i.test(t)
      || (/Einspruch\b[^\n]{0,160}\b(?:wird|wurde)\b[^\n]{0,80}\bzurückgewiesen/i.test(t) && /Finanzgericht/i.test(t) && !/Einspruch\s+(?:einlegen|einzulegen|eingelegt werden)\b/i.test(t))) return 'esb';
    if (/Widerspruch\b[^\n]{0,160}\b(?:wird|wurde)\b[^\n]{0,80}\bzurückgewiesen|\bweis(?:en|t)\b[^\n]{0,100}\bWiderspruch\b[^\n]{0,100}\bzurück\b/i.test(t)
      && /\bKlage\b[^.\n]{0,160}\b(?:erheben|erhoben werden)\b|\bKlage\s+(?:zulässig|gegeben)\b/i.test(t)
      && !/Widerspruch\s+(?:erheben|einlegen|einzulegen|erhoben werden|eingelegt werden|zulässig)\b/i.test(t)
      && !/\b(?:Beklagte[nr]?|Kläger(?:in|s)?)\b/.test(t)) return 'wsb'; // kein Schreiben des Gerichts
    // nicht „Erwerbsminderung“, nicht „Minderung des Einkommens“ in einem Bewilligungsbescheid (unabhängige Prüfung 02.12.2026)
    // Überschrift entscheidet zuerst (Prüfung Musterbriefe 03.12.2026: „… das zur Minderung / Ihres Anspruchs geführt hätte“ im
    // Aufhebungsbescheid ist keine Leistungsminderung)
    const kopf = kopfBereich(t).filter((z) => kopfZeile(z) && /bescheid|Minderung|Aufhebung|Erstattung/i.test(z));
    if (kopf.some((z) => /Aufhebungs|Erstattungsbescheid|Rücknahmebescheid|Bescheid über die (?:teilweise )?(?:Aufhebung|Rücknahme|Erstattung)/i.test(z))) return 'aufhebung';
    if (kopf.some((z) => /(?:^|[^A-Za-zÄÖÜäöüß])(?:Leistungs)?Minderung(?!\s+des\s+Einkommens)/i.test(z) && !/Erwerbsminderung/i.test(z))) return 'minderung';
    if (/Leistungsminderung|Minderungs(?:bescheid|zeitraum|betrag)|(?:^|[^A-Za-zÄÖÜäöüß])Minderung\s+(?:(?:des|der|Ihres|Ihrer|von)\s+)?(?:Grundsicherungsgeld|Bürgergeld|Auszahlungsanspruch|Leistung|Regelbedarf|Regelsatz|Arbeitslosengeld)|(?:wird|werden)[^.\n]{0,80}\bgemindert|\bmindert sich\b/i.test(t)) return 'minderung';
    if (/Aufhebungs|Erstattungsbescheid|Rücknahme|(?:wird|werden)[^.\n]{0,80}\b(?:aufgehoben|zurückgenommen)/i.test(t) || erstattenEcht(t)) return 'aufhebung';
    if (/Ablehnungsbescheid|(?:wird|werden)[^.\n]{0,80}\babgelehnt|lehne[n]?\b[^.\n]{0,60}\bab\b/i.test(t)) return 'ablehnung';
    return null;
  }
  // Lesbare Anzeige der gefundenen Frist: „innerhalb eines Monats“ liefert nur „Monats“ (das Wort „eines“ steckt im Anfang),
  // „innerhalb einer Woche“ ggf. nur „Woche“. Angezeigt wird dann „1 Monat“ bzw. „1 Woche“; der Rohwert bleibt für die Fristrechnung.
  function fristLesbar(f) {
    const x = String(f == null ? '' : f).trim();
    if (/^Monats$/i.test(x)) return '1 Monat';
    if (/^Woche$/i.test(x)) return '1 Woche';
    const m = /^(einem|einer)\s+(Monat|Woche|Tag)$/i.exec(x);
    return m ? '1 ' + m[2].charAt(0).toUpperCase() + m[2].slice(1).toLowerCase() : x;
  }

  // Anderer Brief: Frist nur mit Beleg (die Zeile aus dem Brief, in der sie steht), dazu Hinweise auf Mahnbescheid oder Inkasso.
  // Ergebnis: { fristen: [{ frist, zeile }], mahnbescheid, vollstreckungsbescheid, inkasso, art (erkannte Art aus erkenne oder null) }
  // Prüfung Schulden 24.11.2026: auch „bis 15.12.2026“ (mit Frist-Wort, siehe bisOhneZum), „innerhalb einer Woche“, „Frist: 4 Wochen“,
  // „Frist von einem Monat“ und Monatsnamen (mitZahlMonat). Die Rechnung selbst steht in src/fristen.js (§ 26 SGB X, §§ 187–193 BGB).
  const FRIST = /(?:bis zum|bis spätestens(?: zum)?|spätestens bis zum?|spätestens am|bis einschließlich(?: zum)?|innerhalb von|innerhalb eines|innerhalb einer|binnen|Frist(?: von)?:?|Termin:|bis(?=\s*\d{1,2}\.\d{1,2}\.20\d{2}))\s*(\d{1,2}\.\d{1,2}\.20\d{2}|(?:zwei|drei|vier|sechs|einem|einer|\d{1,2})\s+(?:Wochen?|Tagen?|Monats?|Monaten)|Monats|Woche)/i;
  function andere(text) {
    const t = String(text || ''), fristen = [];
    const zl = zeilen(t), alle = [];
    for (const z of zl) { const zz = datumNorm(z), m = zz.match(FRIST); if (m && !bisOhneZum(zz, m) && !keinFristende(zz, m)) alle.push({ frist: m[1], zeile: z.length > 160 ? z.slice(0, 157) + '…' : z }); }
    // Fristen für Widerspruch, Einspruch oder Klage zuerst (stabil sortiert), höchstens 3
    const rf = (x) => (/Widerspruch|Einspruch|Klage/i.test(x.zeile) ? 0 : 1);
    alle.map((x, i) => [x, i]).sort((a, b) => rf(a[0]) - rf(b[0]) || a[1] - b[1]).slice(0, 3).forEach((x) => fristen.push(x[0]));
    // Mahnbescheid: als Überschrift (eigene Zeile, auch „Amtsgericht … – Mahnbescheid“) oder zusammen mit Widerspruch und Zustellung;
    // nicht in Drohsätzen („… werden wir einen Mahnbescheid beantragen“)
    const mbZ = zl.filter((z) => /Mahn\s?b[ec]scheid/i.test(z) && !/beantrag|werden wir/i.test(z)); // „Mahn bescheid“, „Mahnbcscheid“: Lesefehler (G8, Generator-Testsatz)
    const mbKopf = mbZ.some((z) => /(^|[–—-]\s*)Mahn\s?b[ec]scheid(?:\s+vom\b.*)?\s*$/i.test(z.trim()));
    // Ohne lesbare Überschrift (große, gesperrte Schrift liest die Texterkennung oft nicht, Fototest 03.12.2026): Mahngericht, Antragsgegner,
    // Widerspruch und zwei Wochen bzw. Zustellung zusammen; kein Einspruch (das wäre ein Vollstreckungsbescheid, § 700 ZPO)
    // auch ohne gelesenes „Mahngericht“: Amtsgericht, Antragsteller und Hinweis auf den Vollstreckungsbescheid (Generator-Testsatz 07.12.2026, Schatten)
    const mbMerk = (/Mahn\s?gericht/i.test(t) || (/Amtsgericht/i.test(t) && /Antragsteller/i.test(t) && /Vollstreckungsbescheid/i.test(t))) && /Antragsgegner/i.test(t) && /Widerspruch/i.test(t) && /(?:zwei|2) Wochen|Zustellung/i.test(t) && !/Einspruch/i.test(t);
    // Nur Seite 2 fotografiert (Widerspruchsvordruck „Widerspruch gegen den Mahnbescheid“, Musterbrief M06, Fototest m06/f2 03.12.2026): „Geschäftsnummer
    // des Mahnbescheids“ (auch mit Lesefehlern) und „widerspreche“ – Formular zum Mahnbescheid (§ 692 Abs. 1 Nr. 5 ZPO, gesetze-im-internet.de, Abruf 06.12.2026), kein Antrag
    const mbVordruck = /Gesch\S{0,3}fts\s?nummer\s+des\s+Mahn\s?be\s?scheids/i.test(t) && /[lI1]ch\s+widerspreche|Umfang des Widerspruchs/i.test(t)
      && !/Vollstreckungsbescheid|Inkasso|erhoben|abgegeben|Abgabe|Mandant/i.test(t); // nicht: Inkasso-, Abgabe- oder Anwaltsbrief (unabhängige Prüfung PR #305)
    const mb = mbKopf || mbMerk || mbVordruck || (mbZ.length > 0 && /Widerspruch/i.test(t) && /Zustellung|zugestellt/i.test(t));
    // Vollstreckungsbescheid: Wort und (Einspruch oder „auf der Grundlage des Mahnbescheids“); ein Mahnbescheid mit eigener
    // Überschrift erwähnt ihn oft nur als Folge, dann zählt er nur mit eigener Überschrift
    const vbKopf = zl.some((z) => /(^|[–—-]\s*)Vollstreckungsbescheid\s*$/i.test(z.trim()));
    const vb = /Vollstreckungsbescheid/i.test(t) && (/Einspruch/i.test(t) || /auf der Grundlage des Mahnbescheids/i.test(t)) && (vbKopf || !(mbKopf || mbMerk));
    const e = erkenne(t);
    // bescheid/datum: Bescheid mit Monatsfrist (Rente, Krankenkasse …): SoLo rechnet das Ende ab dem Bescheiddatum (Prüfung Brief 02.12.2026, G10)
    return { fristen, mahnbescheid: !vb && mb && (mbVordruck || /Amtsgericht|Mahn\s?gericht/i.test(t)), vollstreckungsbescheid: vb, inkasso: /Inkasso/i.test(t), art: e.art,
      bescheid: e.bescheid, datum: bescheidDatum(zl) };
  }

  // ---------- Aufforderung zur Senkung der Unterkunfts- oder Heizkosten (§ 22 Abs. 1 SGB II, § 35 SGB XII) ----------
  // Eigene Prüfung statt Eintrag in ARTEN: ein solcher Brief vom Jobcenter gewönne in erkenne() sonst als Bescheid „jc“.
  // Ergebnis: { ist, punkte, traeger: 'jc'|'sa'|null, heiz, kostenIst, grenze, frist, fristZeile, stichtag, datum,
  //   anhoerung, rechtsbehelf, keinVA, eineinhalb }. Nichts davon ist sicher; die App nennt Unsicheres nur „möglich“.
  const KS_KERN = /Kostensenkung|Senkung (der|Ihrer) (Unterkunfts|Wohn|Heiz)?(kosten|Aufwendungen)|(kosten|Aufwendungen)[^.\n]{0,30}zu senken/i;
  const KS_UNANG = /unangemessen/i;
  const KS_ANG = /Angemessenheitsgrenze|Mietobergrenze|angemessene[nr]? (Aufwendungen|Kosten|Miete|Bruttokaltmiete|Heizkosten)|Richtwert/i;
  const KS = [
    [KS_KERN, 6], [KS_UNANG, 3], [KS_ANG, 3],
    [/Kosten der Unterkunft|Unterkunftskosten|Unterkunft und Heizung|Bruttokaltmiete/i, 2],
    [/§\s*22 Abs(?:atz|\.)?\s*1\b[^\n]{0,20}SGB II|§\s*35 Abs(?:atz|\.)?\s*[13]\b[^\n]{0,20}SGB XII/i, 4],
    [/(sechs|6) Monate/i, 2],
    [/Wohnungssuche|Bemühungen|Wohnungsangebote|Untervermietung/i, 2],
    [/Karenzzeit/i, 1]
  ];
  const KS_BESCHEID = [/Bewilligungszeitraum/i, /Berechnungsbogen|Berechnung der Leistung/i, /Zahlbetrag|Auszahlungsbetrag|Gesamtanspruch/i,
    /Rechtsbehelfsbelehrung/i, /hiermit (bewillige|bewilligt)|werden .{0,40}bewilligt/i];
  const KS_KEIN_VA = /kein Verwaltungsakt|kein Bescheid|Widerspruch (ist )?nicht (zulässig|möglich|statthaft)/i;
  function ksTraeger(t) {
    if (/§\s*35\b[^\n]{0,30}SGB XII/i.test(t)) return 'sa';
    if (/§\s*22\b[^\n]{0,30}SGB II\b/i.test(t)) return 'jc';
    if (/Jobcenter/i.test(t)) return 'jc';
    if (/Sozialamt|Amt für Soziales|Grundsicherung im Alter|SGB XII\b|Zwölfte[sn]? Buch/i.test(t)) return 'sa';
    if (/SGB II\b|Zweite[sn]? Buch/i.test(t)) return 'jc';
    return null;
  }
  function kostensenkung(text) {
    const t = String(text || ''), z = zeilen(t);
    const punkte = KS.reduce((s, [re, g]) => s + (re.test(t) ? g : 0), 0);
    const keinVA = KS_KEIN_VA.test(t);
    const bescheid = keinVA ? 0 : KS_BESCHEID.filter((re) => re.test(t)).length;
    const ist = KS_KERN.test(t) && (KS_UNANG.test(t) || KS_ANG.test(t)) && punkte >= 9 && bescheid < 2;
    const anhP = ARTEN.anh.w.reduce((s, [re, g]) => s + (re.test(t) ? g : 0), 0);
    const rechtsbehelf = /Rechtsbehelfsbelehrung|Widerspruch (erheben|einlegen|erhoben werden)/i.test(t)
      && !/kein(en)? Widerspruch|Widerspruch (ist )?nicht (zulässig|möglich|statthaft)|kein Verwaltungsakt/i.test(t);
    const heiz = /Heizkosten/.test(t) && !/Bruttokaltmiete|Kaltmiete|Mietobergrenze|Unterkunftskosten/i.test(t);
    // Beträge: eigene Kosten (erster Betrag) und Grenze des Amts (letzter Betrag), nur aus passenden Zeilen
    let kostenIst = null, grenze = null;
    // Zeilen zur Grenze des Amts („Die angemessenen Aufwendungen betragen 540 €“) sind nicht die eigenen Kosten;
    // „Ihre Miete von 610 € übersteigt die angemessene …“ nennt die eigenen Kosten zuerst
    const istGrenzZeile = (zl) => /angemessen|Angemessenheitsgrenze|Mietobergrenze|Richtwert/i.test(zl) && !/unangemessen|tatsächlich|übersteigt/i.test(zl);
    for (const zl of z) {
      if (!/tatsächlich|Ihre (Brutto)?kaltmiete|betr(a|ä)gt|betragen/i.test(zl) || istGrenzZeile(zl)) continue;
      const b = betraege(zl); if (b.length) { kostenIst = b[0]; break; }
    }
    for (const zl of z) {
      if (!/angemessen|Angemessenheitsgrenze|Mietobergrenze/i.test(zl) || /unangemessen|übersteigt|tatsächlich/i.test(zl)) continue;
      const b = betraege(zl); if (b.length) { grenze = b[b.length - 1]; break; }
    }
    if (grenze == null) for (const zl of z) { if (/übersteigt die angemessene/i.test(zl)) { const b = betraege(zl); if (b.length) { grenze = b[b.length - 1]; break; } } }
    // Frist: nur ein Datum, mit der Zeile als Beleg; Zeilen zur Senkung oder zu Nachweisen zuerst
    const FD = /(?:bis zum|bis spätestens(?: zum)?|spätestens bis zum?|spätestens am)\s*(\d{1,2}\.\d{1,2}\.20\d{2})/i;
    const kand = z.filter((zl) => FD.test(zl));
    const best = kand.find((zl) => /senk|Bemühung|Nachweis|Unterkunft|Heiz|äußern/i.test(zl)) || kand[0] || null;
    const frist = best ? best.match(FD)[1] : null;
    const fristZeile = best ? (best.length > 160 ? best.slice(0, 157) + '…' : best) : null;
    const st = t.match(/ab (?:dem )?(\d{1,2}\.\d{1,2}\.20\d{2})[^\n]{0,80}(nur noch|angemessen)/i);
    return {
      ist, punkte, traeger: ksTraeger(t), heiz, kostenIst, grenze, frist, fristZeile, stichtag: st ? st[1] : null,
      datum: bescheidDatum(z), anhoerung: anhP >= 9, rechtsbehelf, keinVA,
      eineinhalb: /eineinhalb|anderthalb|1,5[- ]?fach|150\s*(%|Prozent)/i.test(t)
    };
  }

  // ---------- Vorschlag für den Bestätigungsschritt (Entscheidung David 02.12.2026: „Scan zuerst“, danach „Stimmt das?“) ----------
  // vorschlag(text, kachel) → { absender, art, sicher }. absender: 'jc'|'sa'|'wg'|'fk'|'pk'|'vm'|'an' (andere Stelle)|'af' (Antragsformular);
  // art: 'bescheid'|'anh'|'mit'|'termin'|'kg'|'ks'|'pflege'|'abrechnung'|'mb'|'vb'|'inkasso'|'anderes'|'af'. kachel: gewählter Absender oder null.
  // sicher false: SoLo weiß es nicht, die App fragt gleich nach Absender und Art (nie raten).
  const ABSENDER = ['jc', 'sa', 'wg', 'fk', 'pk', 'vm'];
  function absenderAus(t) {
    if (/Jobcenter/i.test(t)) return 'jc';
    if (/Familienkasse/i.test(t)) return 'fk';
    if (/Pflegekasse|Pflege-?pflichtversicherung|private[nr]?\s+Pflegeversicherung|Medicproof/i.test(t)) return 'pk'; // auch private Pflegeversicherung (Medicproof)
    if (/Wohngeld(?:stelle|behörde|amt)/i.test(t)) return 'wg';
    if (/Sozialamt|Amt für Soziales|Sozialhilfe|SGB XII\b|Grundsicherung im Alter/i.test(t)) return 'sa';
    if (/Hausverwaltung|Vermieter/i.test(t)) return 'vm';
    return null;
  }
  function vorschlag(text, kachel) {
    const t = verbinde(text), k = ABSENDER.indexOf(kachel) >= 0 ? kachel : null;
    if (!t.trim()) return { absender: k || 'an', art: 'anderes', sicher: false };
    const e = erkenne(t), a = andere(t), ks = kostensenkung(t);
    if (ks.ist && !ks.anhoerung) return { absender: ks.traeger || k || 'an', art: 'ks', sicher: true };
    // Mahnbescheid, Vollstreckungsbescheid und Inkasso vor dem Formular: Ihr Widerspruchsvordruck oder Rückantwortbogen ist kein Antrag
    if (a.vollstreckungsbescheid) return { absender: 'an', art: 'vb', sicher: true };
    if (a.mahnbescheid) return { absender: 'an', art: 'mb', sicher: true };
    if (e.art === 'af' && a.inkasso && !/^\s*Antrag auf\b/im.test(t)) return { absender: 'an', art: 'inkasso', sicher: true };
    if (e.art === 'af') return { absender: 'af', art: 'af', sicher: true };
    if (begutachtung(t)) return { absender: 'pk', art: 'termin', sicher: true }; // Termin zur Pflegebegutachtung: nie in die Gutachten-Prüfung
    if (OHNE_BESCHEID.indexOf(e.art) >= 0) return { absender: k || absenderAus(t) || 'an', art: e.art, sicher: true };
    if (e.art === 'kg') return { absender: 'fk', art: 'kg', sicher: true };
    const artVon = (x) => (x === 'pk' ? 'pflege' : x === 'vm' ? 'abrechnung' : 'bescheid');
    if (ABSENDER.indexOf(e.art) >= 0) return { absender: e.art, art: artVon(e.art), sicher: true };
    if (a.inkasso) return { absender: 'an', art: 'inkasso', sicher: true };
    if (k) return { absender: k, art: k === 'pk' || k === 'vm' ? artVon(k) : e.bescheid ? 'bescheid' : 'anderes', sicher: true };
    if (e.bescheid) return { absender: absenderAus(t) || 'an', art: 'bescheid', sicher: true };
    return { absender: absenderAus(t) || 'an', art: 'anderes', sicher: !!(a.fristen.length || absenderAus(t)) };
  }

  return { zeilenNachLage, zweiDurchlaeufe, einDurchlauf, vorschlag, erkenne, lies, betraege, ERKLAERUNG, frist, fristLesbar, fristMitZeile, fristFuer, terminMitZeile, begutachtung, telefonisch, privatPflege, unterart, bescheidMerkmale, ohneBelehrung, OHNE_BESCHEID, datumNorm, andere, ARTEN, kostensenkung, kennungen: (text) => kennungen(zeilen(text), String(text || '')) };
})();
if (typeof module !== 'undefined') module.exports = BriefLesen;
