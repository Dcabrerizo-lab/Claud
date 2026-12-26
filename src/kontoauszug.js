// Werte vom Kontoauszug übernehmen (vorgemerkt von David am 20.11.2026; Doku: docs/KONTOAUSZUG.md).
// Die Person scannt einen Kontoauszug (App: Texterkennung des Geräts, ML Kit / Vision), wählt ein Foto oder PDF (Browser: Tesseract bzw.
// pdf.js, wie beim Brief-Scan in src/app.js) oder fügt den Text ein. SoLo sucht Eingänge (Lohn/Gehalt, Rente, Kindergeld, Unterhalt,
// Unterhaltsvorschuss, Wohngeld, Kinderzuschlag, Arbeitslosengeld, Grundsicherungsgeld …) und typische Ausgaben (Miete, Heizung, Strom)
// und zeigt sie auf der Seite „Das haben wir gefunden“. Übernommen wird nur, was die Person dort ankreuzt.
// Regeln (Auftrag 20.11.2026):
//  - alles auf dem Gerät; Foto und Text werden nach der Erkennung verworfen (Eingabefeld geleert, nichts gespeichert). Gespeichert wird nur,
//    was die Person übernimmt, und zwar als normale Angabe im Check (state der App).
//  - Beträge vom Konto sind Zahlbeträge (netto). Sie gehen nur in die Felder „Was im Monat auf dem Konto ankommt“ / „Betrag im Monat“,
//    nie in ein Brutto-Feld.
//  - Mehrere Monate: Durchschnitt, immer mit Hinweis und den einzelnen Monatsbeträgen.
//  - IBAN, Kontonummern, BIC und lange Ziffernfolgen (Mandats-, Kunden-, Kartennummern) werden nie angezeigt (maskieren()).
//  - Unsichere Zuordnung → Art „unklar“ (kein Haken möglich, bis die Person eine Art wählt). Nichts wird geraten.
//  - Jede Zeile zeigt ihre Herkunft („Vom Kontoauszug: Buchung am …“); nichts ist vorab angehakt (Bestätigung je Zeile).
//  - Art. 9 DSGVO (Gesundheit, Religion, Gewerkschaft, Partei, Sexualleben): solche Buchungen nie anzeigen, nie speichern (art9(), ART9).
//  - Rückbuchungen zählen nicht; die zurückgebuchte Zahlung auch nicht (Hinweis). Mehrere Mieten: Hinweis vor dem Zusammenzählen.
// Schalter: scripts/build.js UMFAENGE[..].kontoauszug (SoLo Start: an, Entscheidung David 13.12.2026; Pflege & Rente: aus) → src/app.js KONTOAUSZUG.
// Sprache: Deutsch und Einfache Sprache (Texte unten in UI, ARTEN). Die 12 anderen App-Sprachen: src/lang/kontoauszug/<Sprache>.json,
// Schlüssel kto.ui.* und kto.art.* (Liste: texte(); kommen mit der Sprache, erst bei Bedarf, src/sprachladen.js; Prüfung
// test/test-kontoauszug-sprachen.js). Fehlt die Übersetzung: deutscher Text (lang="de") mit Hinweis pu.nurDe.
// Die Suchwörter der Erkennung (deutsche Buchungstexte) bleiben in jeder Sprache deutsch.
// Keine eigenen Zahlen oder Rechtsaussagen: nur Zuordnung von Beträgen zu vorhandenen Feldern des Checks.
var Kontoauszug = (function () {
  'use strict';

  // ---------- Texte (Deutsch, Einfache Sprache) ----------
  var UI = {
    knopf: ['Werte vom Kontoauszug übernehmen', 'Werte vom Konto-Auszug nehmen'],
    h: ['Werte vom Kontoauszug übernehmen', 'Werte vom Konto-Auszug nehmen'],
    intro: ['SoLo liest den Kontoauszug auf deinem Gerät und schlägt Beträge vor. Der Kontoauszug wird nicht gesendet und nicht gespeichert. Foto und Text verwirft SoLo nach dem Lesen. Du entscheidest, was in den Check übernommen wird.',
      'SoLo liest den Konto-Auszug auf deinem Gerät. SoLo schickt den Konto-Auszug nicht weg. SoLo speichert den Konto-Auszug nicht. Du entscheidest, was SoLo in den Check übernimmt.'],
    tipp: ['Am besten den Kontoauszug der letzten 1 bis 3 Monate nehmen. IBAN und Kontonummern zeigt SoLo nicht an.',
      'Nimm am besten die letzten 1 bis 3 Monate. SoLo zeigt keine Konto-Nummern.'],
    foto: ['Foto aufnehmen', 'Foto machen'],
    bild: ['Foto wählen', 'Foto wählen'],
    pdf: ['PDF wählen', 'PDF wählen'],
    text: ['Text einfügen', 'Text einfügen'],
    textLab: ['Text vom Kontoauszug (zum Beispiel aus dem Online-Banking kopiert)', 'Text vom Konto-Auszug'],
    suchen: ['Beträge suchen', 'Beträge suchen'],
    lese: ['SoLo liest den Kontoauszug …', 'SoLo liest …'],
    seite: ['Seite {n} von {m} …', 'Seite {n} von {m} …'],
    fehler: ['Das hat nicht geklappt. Füge den Text des Kontoauszugs ein.', 'Das hat nicht geklappt. Füge den Text ein.'],
    // Kontoauszug ließ sich nicht laden (erst bei Bedarf, src/kontoauszug-lader.js zeigt den Text am Knopf; gleicher Text dort, Prüfung test/test-kontoauszug-dom.js)
    ladeFehler: ['Das hat nicht geklappt. Bitte öffne SoLo neu und versuche es noch einmal. Du kannst die Werte auch selbst eintragen.', 'Das hat nicht geklappt. Bitte öffne SoLo neu. Du kannst die Werte auch selbst eintragen.'],
    leer: ['Bitte zuerst Text einfügen.', 'Bitte zuerst Text einfügen.'],
    nichts: ['SoLo hat keine passenden Beträge gefunden. Bitte trage die Werte selbst ein.', 'SoLo hat nichts gefunden. Bitte trag die Werte selbst ein.'],
    gefunden: ['Das haben wir gefunden', 'Das haben wir gefunden'],
    gefundenT: ['Bitte prüfe jede Zeile. Setze einen Haken bei dem, was stimmt. Betrag und Art kannst du ändern. Ohne Haken wird nichts übernommen.',
      'Prüf jede Zeile. Mach einen Haken, wenn es stimmt. Du kannst Betrag und Art ändern. Ohne Haken übernimmt SoLo nichts.'],
    weitere: ['Weitere Eingänge, die SoLo nicht zuordnen kann ({n})', 'Weitere Eingänge ({n})'],
    betrag: ['Betrag im Monat', 'Betrag im Monat'],
    art: ['Art', 'Was ist das?'],
    person: ['Für wen?', 'Für wen?'],
    personFrage: ['Für wen ist dieses Geld? Bitte wähle zuerst die Person. Dann kannst du den Haken setzen.', 'Für wen ist das Geld? Wähl zuerst die Person. Dann kannst du den Haken machen.'],
    p1: ['Person 1', 'Person 1'],
    p2: ['Person 2', 'Person 2'],
    an: ['Übernehmen', 'Übernehmen'],
    aus: ['Gefunden in: {text}', 'Gefunden: {text}'],
    bisher: ['Jetzt im Check eingetragen: {v}', 'Jetzt steht da: {v}'],
    ok: ['Ausgewählte übernehmen', 'Übernehmen'],
    abbrechen: ['Abbrechen', 'Abbrechen'],
    wegFrage: ['Die gefundenen Beträge sind noch nicht übernommen. Trotzdem schließen?', 'SoLo hat die Beträge noch nicht übernommen. Trotzdem schließen?'],
    neu: ['Anderen Kontoauszug lesen', 'Anderen Auszug lesen'],
    keinHaken: ['Bitte setze mindestens einen Haken.', 'Mach mindestens einen Haken.'],
    fertig: ['{n} Werte übernommen. Bitte prüfe sie im Check.', 'SoLo hat {n} Werte übernommen. Prüf sie bitte.'],
    fertig1: ['1 Wert übernommen. Bitte prüfe ihn im Check.', 'SoLo hat 1 Wert übernommen. Prüf ihn bitte.'],
    // Hinweise je Zeile
    durchschnitt: ['Durchschnitt aus {n} Monaten ({liste}). Bitte prüfen.', 'SoLo hat {n} Monate gefunden ({liste}). SoLo hat daraus einen mittleren Betrag gerechnet. Bitte prüfen.'],
    sonder: ['Hier ist wahrscheinlich eine Sonderzahlung dabei (zum Beispiel Weihnachtsgeld oder Urlaubsgeld). Trage den Betrag eines normalen Monats ein.', 'Hier ist wahrscheinlich eine Sonder-Zahlung dabei, zum Beispiel Weihnachts-Geld. Trag den Betrag von einem normalen Monat ein.'],
    mehrfach: ['In einem Monat gab es mehrere Zahlungen. SoLo hat sie zusammengezählt. Bitte prüfen, ob das der Betrag für einen Monat ist.', 'In einem Monat gab es mehrere Zahlungen. SoLo hat sie zusammengezählt. Ist das der Betrag für einen Monat? Bitte prüfen.'],
    schwankt: ['Die Beträge sind unterschiedlich hoch. Einmalige Zahlungen (zum Beispiel Weihnachtsgeld) bitte nicht mitzählen.', 'Die Beträge sind verschieden. Zähl einmalige Zahlungen nicht mit, zum Beispiel Weihnachts-Geld.'],
    // Prüfrunde 8, Zusatzrunde (19.12.2026): Ohne Hinweis nur, wenn der Text genau einen Monat nennt oder die Zahlung regelmäßig kommt (monatSicher)
    einMonat: ['Ist das der Betrag für genau einen Monat? Das war nicht sicher zu erkennen. Gilt er für mehrere Monate, für einen Teil des Monats oder nur einmal, trage den Betrag eines normalen Monats ein.', 'Ist das der Betrag für einen Monat? SoLo weiß es nicht sicher. Vielleicht ist er für mehrere Monate oder nur einmal. Trag dann den Betrag von einem normalen Monat ein.'],
    nichtJeden: ['Nicht in jedem Monat gezahlt. Vielleicht ein Betrag für mehrere Monate oder eine einmalige Zahlung. Bitte prüfen.', 'Nicht in jedem Monat. Vielleicht für mehrere Monate oder nur einmal. Bitte prüfen.'],
    ohneDatum: ['Kein Datum erkannt. SoLo hat die Beträge zusammengezählt. Bitte prüfen, ob das der Betrag für einen Monat ist.', 'SoLo hat kein Datum gefunden. Ist das der Betrag für einen Monat? Bitte prüfen.'],
    richtung: ['Ob Eingang oder Ausgabe, war nicht sicher zu erkennen.', 'SoLo weiß nicht sicher: Geld bekommen oder bezahlt?'],
    netto: ['Betrag, der auf dem Konto ankommt (netto). Kommt ins Feld „Was im Monat auf dem Konto ankommt“.', 'Das Geld, das auf dem Konto ankommt.'],
    nettoBetrag: ['Betrag, der auf dem Konto ankommt. Kommt ins Feld „Betrag im Monat“.', 'Das Geld, das auf dem Konto ankommt.'],
    haken: ['Wird angekreuzt bei „Das bekomme ich schon“. Den Betrag braucht der Check nicht.', 'SoLo macht einen Haken bei „Das bekomme ich schon“.'],
    uvg: ['Unterhaltsvorschuss gibt es, wenn der andere Elternteil keinen oder zu wenig Unterhalt zahlt oder gestorben ist. SoLo kreuzt darum an: „Der andere Elternteil zahlt keinen oder zu wenig Unterhalt oder ist gestorben“. Den Betrag trägt SoLo nicht als Unterhalt ein. Bekommst du den Unterhaltsvorschuss nicht mehr? Dann setze hier keinen Haken.',
      'Unterhalts-Vorschuss gibt es, wenn der andere Eltern-Teil nichts oder zu wenig zahlt oder gestorben ist. SoLo macht darum einen Haken bei: „Der andere Elternteil zahlt keinen oder zu wenig Unterhalt oder ist gestorben“. Den Betrag trägt SoLo nicht als Unterhalt ein. Bekommst du den Unterhalts-Vorschuss nicht mehr? Dann mach hier keinen Haken.'],
    heizung: ['Die Miete im Check zählt mit Nebenkosten und Heizung. Übernimmst du auch die Miete, zählt SoLo beides zusammen. Bitte prüfe danach im Check, ob in „Miete im Monat“ die Heizung genau einmal enthalten ist.',
      'Im Check gehört die Heizung zur Miete. Nimmst du auch die Miete, zählt SoLo beides zusammen. Prüf danach im Check: Ist die Heizung genau einmal in der Miete?'],
    strom: ['Strom fragt der Leistungs-Check nicht ab. Darum kann SoLo ihn nicht übernehmen.', 'Nach Strom fragt der Check nicht. SoLo nimmt ihn nicht.'],
    unklar: ['SoLo ist nicht sicher, was das ist. Wähle die Art, wenn du es weißt.', 'SoLo weiß nicht, was das ist. Wähl die Art, wenn du es weißt.'],
    vUnterhalt: ['Wahrscheinlich Unterhalt. Für die Kinder oder für dich selbst?', 'Wahrscheinlich Unterhalt. Für die Kinder oder für dich?'],
    vFamilienkasse: ['Von der Familienkasse: Kindergeld oder Kinderzuschlag?', 'Von der Familien-Kasse: Kinder-Geld oder Kinder-Zuschlag?'],
    vAgentur: ['Von der Agentur für Arbeit: Arbeitslosengeld, Kindergeld oder Grundsicherungsgeld?', 'Von der Agentur für Arbeit. Was ist es genau?'],
    vLohnRente: ['Lohn oder Rente? Das war nicht sicher zu erkennen.', 'Lohn oder Rente? SoLo weiß es nicht sicher.'],
    vGrundsicherung: ['Grundsicherung vom Jobcenter oder vom Sozialamt?', 'Grundsicherung vom Jobcenter oder vom Sozialamt?'],
    vAusbildung: ['Ausbildungsvergütung: Lohn einer erwachsenen Person oder Einkommen eines Kindes?', 'Geld aus der Ausbildung: von dir oder von einem Kind?'],
    vStromGas: ['Strom und Gas zusammen? Dann den Anteil für die Heizung selbst eintragen.', 'Strom und Gas zusammen? Dann trag die Heizung selbst ein.'],
    vEinmal: ['Das sieht nach einer einmaligen Zahlung aus (Nachzahlung, Erstattung oder Sonderzahlung). Einmalige Zahlungen bitte nicht als Betrag im Monat eintragen.', 'Das ist wahrscheinlich eine einmalige Zahlung. Trag einmalige Zahlungen nicht als Betrag im Monat ein.'],
    vWeg: ['„Wohngeld“ heißt auch das Hausgeld für eine Eigentumswohnung. Das ist keine Leistung vom Amt.', 'Wohn-Geld vom Amt oder Haus-Geld für eine eigene Wohnung?'],
    vMiete: ['Wohnkosten? Zum Beispiel Garage, Kaution oder Erstattung zählen nicht als Miete.', 'Garage oder Kaution sind keine Miete.'],
    vRueck: ['Diese Zahlung wurde zurückgebucht. Bitte prüfe, ob sie wirklich jeden Monat gezahlt wird.', 'Diese Zahlung kam zurück. Prüf bitte, ob sie jeden Monat gezahlt wird.'],
    // Herkunft je Zeile (Auftrag David 13.12.2026: jeder Wert mit Herkunft)
    herkunft: ['Vom Kontoauszug: Buchung am {datum}', 'Vom Konto-Auszug: Buchung am {datum}'],
    herkunftN: ['Vom Kontoauszug: Buchungen am {liste}', 'Vom Konto-Auszug: Buchungen am {liste}'],
    herkunftOhne: ['Vom Kontoauszug: Buchung ohne erkanntes Datum', 'Vom Konto-Auszug: Buchung ohne Datum'],
    geschuetzt: ['Buchungstext ausgeblendet (Schutz besonderer Daten).', 'SoLo zeigt den Text nicht. Er ist besonders geschützt.'],
    betragPruefen: ['Der Betrag war nicht sicher zu lesen oder es standen mehrere Beträge bei dieser Buchung. Bitte mit dem Kontoauszug vergleichen.', 'SoLo konnte den Betrag nicht sicher lesen. Vergleich ihn bitte mit dem Konto-Auszug.'],
    mieteTeile: ['Im Check zählt die Miete mit Nebenkosten und Heizung. Ist beides in diesem Betrag enthalten? Sonst trage den ganzen Betrag ein.', 'Im Check gehören Neben-Kosten und Heizung zur Miete. Ist beides in diesem Betrag drin? Sonst trag den ganzen Betrag ein.'],
    mieteStrom: ['Im Buchungstext steht auch „Strom“. Steht im Mietvertrag ein eigener Betrag für Strom? Dann zieh ihn ab. Sonst lass die Miete so.', 'Da steht auch „Strom“. Steht im Miet-Vertrag extra Geld für Strom? Dann zieh es ab. Sonst lass die Miete so.'],
    zweiMieten: ['SoLo hat mehr als eine Zahlung als Miete erkannt. Setze nur dann bei beiden einen Haken, wenn beide zu deiner Wohnung gehören (zum Beispiel Miete und Nebenkosten getrennt). Mit beiden Haken zählt SoLo die Beträge zusammen.',
      'SoLo hat mehr als eine Miete gefunden. Mach nur bei beiden einen Haken, wenn beide für deine Wohnung sind. Dann zählt SoLo beide zusammen.'],
    rueck: ['Eine dieser Zahlungen wurde zurückgebucht. SoLo hat sie nicht mitgezählt. Bitte prüfen.', 'Eine Zahlung kam zurück. SoLo hat sie nicht mitgezählt. Bitte prüfen.'],
    art9: ['Einige Buchungen zeigt SoLo bewusst nicht an, zum Beispiel zu Gesundheit, Religion, Gewerkschaft oder Partei. Trage solche Beträge bei Bedarf selbst ein.',
      'Manche Buchungen zeigt SoLo nicht. Zum Beispiel zu Gesundheit, Religion, Gewerkschaft oder Partei. Trag so etwas bei Bedarf selbst ein.'],
    // nicht übernommen
    nVoll: ['{art}: Für {wer} sind schon zwei andere Einkommen eingetragen. Bitte selbst prüfen.', '{art}: Für {wer} stehen schon zwei Einkommen da. Bitte selbst prüfen.'],
    nKinder: ['{art}: Im Check sind keine Kinder angegeben. Bitte zuerst die Kinder eintragen.', '{art}: Im Check stehen keine Kinder. Trag zuerst die Kinder ein.'],
    nBetrag: ['{art}: Kein gültiger Betrag.', '{art}: Der Betrag stimmt nicht.']
  };
  var ARTEN = {
    // Einkommen (Feld „Was im Monat auf dem Konto ankommt“ bzw. „Betrag im Monat“; Art wie in src/app.js ekArtListe)
    lohn: ['Lohn oder Gehalt', 'Lohn oder Gehalt'],
    rente: ['Rente oder Pension', 'Rente oder Pension'],
    alg: ['Arbeitslosengeld I', 'Arbeitslosen-Geld 1'],
    kg: ['Krankengeld', 'Kranken-Geld'],
    eg: ['Elterngeld', 'Eltern-Geld'],
    unt: ['Unterhalt für dich selbst', 'Unterhalt für dich'],
    unterhaltKind: ['Unterhalt für die Kinder', 'Unterhalt für die Kinder'],
    waisen: ['Waisenrente der Kinder', 'Waisen-Rente der Kinder'],
    uvg: ['Unterhaltsvorschuss', 'Unterhalts-Vorschuss'],
    // Leistungen, die nur angekreuzt werden („Das bekomme ich schon“)
    kindergeld: ['Kindergeld', 'Kinder-Geld'],
    kiz: ['Kinderzuschlag', 'Kinder-Zuschlag'],
    wohngeld: ['Wohngeld', 'Wohn-Geld'],
    ggeld: ['Grundsicherungsgeld (Jobcenter)', 'Grundsicherungs-Geld vom Jobcenter'],
    sozialamt: ['Grundsicherung oder Sozialhilfe (Sozialamt)', 'Grundsicherung oder Sozial-Hilfe vom Sozialamt'],
    // Ausgaben
    miete: ['Miete', 'Miete'],
    heizung: ['Heizung (Gas, Fernwärme, Öl)', 'Heizung (Gas, Fern-Wärme, Öl)'],
    strom: ['Strom', 'Strom'],
    uz: ['Unterhalt, den du zahlst', 'Unterhalt, den du zahlst'],
    unklar: ['Unklar – bitte wählen', 'Unklar – bitte wählen']
  };
  var EINKOMMEN = ['lohn', 'rente', 'alg', 'kg', 'eg', 'unt'];
  var EK_ZWEIT = ['lohn', 'selbst', 'rente', 'alg', 'kg', 'eg', 'wfbm', 'unt']; // wie src/app.js EK_ZWEIT
  var BEZUG_VON = { kindergeld: 'kindergeld', kiz: 'kiz', wohngeld: 'wohngeld', ggeld: 'grundsicherungsgeld', sozialamt: 'sozialamt' };
  var EINGANG = ['lohn', 'rente', 'alg', 'kg', 'eg', 'unt', 'unterhaltKind', 'waisen', 'uvg', 'kindergeld', 'kiz', 'wohngeld', 'ggeld', 'sozialamt'];
  var AUSGANG = ['miete', 'heizung', 'strom', 'uz'];
  var REIHE = EINGANG.concat(AUSGANG, ['unklar']);
  // Arten, die man im Auswahlfeld wählen kann (Strom nicht: kein Feld im Check)
  var WAHL = REIHE.filter(function (a) { return a !== 'strom'; });

  // ---------- Erkennung (reine Funktionen, getestet in test/test-kontoauszug.js) ----------
  function klein(s) { return String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss'); }
  function rund(x) { return Math.round(x * 100) / 100; }
  function euro(x) { var s = rund(x).toFixed(2).split('.'); return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + s[1] + ' €'; }

  // IBAN, BIC, Konto-, Karten-, Mandats- und Kundennummern unkenntlich machen. Datum und Beträge bleiben stehen.
  var IBAN = /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?(?![A-Za-z0-9])/g;
  var BIC = /\b[A-Z]{4}(?:DE|AT|CH|LU|NL|FR|BE|IT|ES)[A-Z0-9]{2}(?:[A-Z0-9]{3})?\b/g;
  var MASKE = '•••';
  function maskieren(text) {
    return String(text || '')
      .replace(IBAN, function (m) { return /\d{2}.*\d{4}/.test(m.replace(/\s/g, '')) ? MASKE : m; })
      .replace(BIC, MASKE)
      .replace(/\S+/g, function (w) {
        if (/^[+\-−–]?\d{1,3}(?:\.\d{3})*,\d{2}[-€]?$/.test(w) || /^\d+,\d{2}$/.test(w)) return w; // Betrag
        if (/^\d{1,2}\/(\d{2}|\d{4})$/.test(w)) return w; // Monat wie 12/2025
        if (/^\d{1,2}[-–]\d{1,2}\/(\d{2}|\d{4})$/.test(w) || /^\d{1,2}\.\d{1,2}\.(\d{2}|\d{4})?[-–]\d{1,2}\.\d{1,2}\.(\d{2}|\d{4})?[,;]?$/.test(w)) return w; // Zeitraum 01-03/2026, 15.01.-31.01.2026
        if (/^\d{1,2}\.\d{1,2}\.(\d{2}|\d{4})?[,;]?$/.test(w) || /^\d{4}-\d{2}-\d{2}$/.test(w)) return w; // Datum
        return (w.match(/\d/g) || []).length >= 5 ? MASKE : w;
      })
      .replace(/(\d[\d ]{6,}\d)/g, MASKE) // Ziffern in Blöcken mit Leerzeichen (z. B. Kontonummer „1234 5678 90“)
      .replace(/(^|[^A-Za-z0-9])[A-Za-z]{2}\d{2}\s*•••/g, '$1' + MASKE); // Rest einer IBAN vor der Maske (klein geschrieben oder umbrochen: „de89 •••“)
  }

  // Betrag in einer Zeile: deutsches Format mit Komma und zwei Nachkommastellen; Vorzeichen davor, Minus dahinter oder S/H (Soll/Haben)
  var BETRAG = /(^|[\s;"'(:])([+\-−–]\s?)?(\d{1,3}(?:[.']\d{3})+|\d+),(\d{2})(?!\d)(\s?(?:€|EUR)(?![A-Za-z]))?(\s?-(?!\d)|\s(?:S|H)\b)?/;
  // Alle Beträge einer Zeile. Runde 8 (19.12.2026, Fehlerart „falscher Betrag ohne Hinweis“): Ist die Wahl nicht eindeutig, wird der Betrag nie
  // stillschweigend genommen: pruef = Hinweis „mit dem Kontoauszug vergleichen“, offen = Zeile bleibt „unklar“, bis die Person die Art wählt.
  // Steht direkt vor dem Betrag ein kurzer Rest aus Ziffern, l/i/I/O und Satzzeichen („1 850,00“, „1: 850,00“, „18 50,00“), fehlt vielleicht der Tausender.
  function restDavor(vorher) {
    if (/\d{1,2}\.\s?\d{1,2}\.\s?(\d{2}|\d{4})?\s*$/.test(vorher)) return false; // Datum
    var m = /(?:^|[\s;(])[+\-−–]?\s?([\dlIiO|][\dlIiO|.,:;·'\s]{0,7})$/.exec(vorher); if (!m) return false;
    var x = m[1].replace(/[^\dlIiO|]/g, '');
    return x.length <= 3 && x.charAt(0) !== '0';
  }
  function betraege(zeile) {
    var re = new RegExp(BETRAG.source, 'g'), m, l = [];
    while ((m = re.exec(zeile))) {
      var wert = Number(m[3].replace(/[.']/g, '') + '.' + m[4]), vor = (m[2] || '').trim(), nach = (m[6] || '').trim(), r = '';
      if (vor === '+' || nach === 'H') r = 'ein';
      else if (vor || nach === '-' || nach === 'S') r = 'aus';
      var start = m.index + m[1].length;
      if (wert > 0) l.push({ wert: wert, richtung: r, start: start, ende: m.index + m[0].length, offen: !vor && /^\d{1,3}$/.test(m[3]) && restDavor(zeile.slice(0, start)) });
      if (re.lastIndex === m.index) re.lastIndex++;
    }
    return l;
  }
  function betragIn(zeile) {
    var l = betraege(zeile);
    if (!l.length) return null;
    if (l.length === 1) { l[0].pruef = l[0].offen; return l[0]; }
    // mehrere Beträge (Saldo-Spalte, Brutto/Netto, Teilbeträge): der einzige mit Vorzeichen oder S/H, immer mit Hinweis; sonst offen
    var mit = l.filter(function (x) { return x.richtung; }), gleich = l.every(function (x) { return x.wert === l[0].wert; });
    var w = mit.length === 1 ? mit[0] : l[0];
    if (!gleich) { w.pruef = w.mehr = true; if (l.indexOf(w) > 0) w.erster = l[l.indexOf(w) - 1].wert; /* Betrag direkt vor dem Saldo */ if (mit.length !== 1) w.offen = true; }
    return w;
  }
  // Tabellen mit Kopfzeile (CSV aus dem Online-Banking, getrennt mit ; oder Tab): Es zählt nur die Spalte „Betrag“/„Umsatz“, nie der Saldo
  function zellenVon(z, t) { // Trennzeichen in Anführungszeichen gehören zum Text
    var l = [], x = '', q = false;
    for (var i = 0; i < z.length; i++) { var c = z.charAt(i); if (c === '"') q = !q; else if (c === t && !q) { l.push(x); x = ''; } else x += c; }
    l.push(x); return l;
  }
  function csvBetrag(x) { // Zelle der Betragsspalte: 1.850,00 · -650 · -650.00
    var y = zeileVon(x).replace(/\s?(€|EUR)$/i, ''), l = betraege(y);
    if (l.length === 1 && !/[a-z]/i.test(y)) return { wert: l[0].wert, richtung: l[0].richtung, offen: l[0].offen };
    var m = /^([+\-−–])?\s?(\d+)(\.\d{2})?$/.exec(y); return m && Number(m[2] + (m[3] || '')) > 0 ? { wert: Number(m[2] + (m[3] || '')), richtung: m[1] ? (m[1] === '+' ? 'ein' : 'aus') : '', offen: false } : null;
  }
  function csvSpalte(z) {
    var t = z.indexOf(';') >= 0 ? ';' : z.indexOf('\t') >= 0 ? '\t' : ''; if (!t) return null;
    var sp = zellenVon(z, t).map(function (x) { return klein(x).replace(/"/g, '').trim(); }); if (sp.length < 3) return null;
    var i = sp.map(function (x) { return /^(betrag|umsatz)\b/.test(x); }).indexOf(true);
    return i >= 0 && sp.some(function (x) { return /datum|buchung|valuta|wertstellung/.test(x); }) ? { t: t, i: i, n: sp.length } : null;
  }
  function datumIn(zeile) {
    var m = /(?:^|[^\d.])(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2}(?!\d))?/.exec(zeile), iso = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(zeile);
    var t, mo, j;
    if (m) { t = Number(m[1]); mo = Number(m[2]); j = m[3] ? Number(m[3].length === 2 ? '20' + m[3] : m[3]) : 0; }
    else if (iso) { j = Number(iso[1]); mo = Number(iso[2]); t = Number(iso[3]); }
    else return null;
    if (!(t >= 1 && t <= 31 && mo >= 1 && mo <= 12)) return null;
    return { t: t, m: mo, j: j };
  }
  // Zeilen, die keine Buchung sind (Kontostand, Saldo, Summen, Rahmen); sie beenden auch die laufende Buchung
  var KEINE = /kontostand|saldo|uebertrag(?!\s*\/?\s*ueberw)|zwischensumme|summe (der )?(soll|haben|umsaetze|gutschriften|lastschriften)|kreditrahmen|verfuegungsrahmen|dispositionskredit|dispo-?rahmen|zinssatz|^summe\b|^gesamt\b|umsaetze gesamt|guthaben am|stand am|\bverfuegbar|^(mein |ihr )?girokonto\b/;
  var EIN_HINWEIS = /gutschrift|gutschr\b|zahlungseingang|\beingang\b|\bhaben\b/;
  var AUS_HINWEIS = /lastschrift|dauerauftrag|abbuchung|kartenzahlung|online-ueberweisung|ueberweisung an|ueberweisungsauftrag|belastung|\bausgang\b|\bsoll\b|kartenumsatz|bargeldauszahlung/;

  // Eine Buchung zuordnen: Art und ggf. ein Hinweis, was es sein könnte (bei „unklar“). Reihenfolge wichtig (genaue Begriffe zuerst).
  // Einmalige Zahlungen (Nachzahlung, Erstattung, Sonderzahlung) sind kein Betrag im Monat: Arten mit Betrag werden dann „unklar“.
  var EINMAL = /nachzahlung|nachzahl\b|erstattung|rueckzahlung|rueckerstattung|rueckueberweisung|einmalzahlung|einmalig|abfindung|jahresabrechnung|endabrechnung|schlussrechnung|abrechnung (20)?\d\d\b|guthaben|darlehen|vorschuss|korrektur|nachforderung|nachberechnung|rueckstaend|rueckstand|differenz|anzahlung|restzahlung|restbetrag|kapital(auszahlung|leistung|abfindung)|jahresrechnung|verbrauchsabrechnung|uebergangsgeld|nachzlg|nachzhlg|nachz\b/;
  // Abrechnung oder Rechnung bei Wohnkosten und Unterhalt: nie ein Abschlag im Monat (Zusatzrunde 19.12.2026). Beim Lohn heißt die monatliche
  // Gehaltsabrechnung auch „Abrechnung“, dort entscheidet monatSicher.
  var RECHNUNG = /abrechnung(?!skonto)|abrechn\b|abr\.|abr\b/, NUR_RECHNUNG = /\brechnung(?!s-? ?n)/;
  // Kein Entgelt für die Wohnung bzw. keine laufende Heizung
  var KEINE_WOHNUNG = /anteil|\brate\b|ratenzahlung|reparatur|handwerker|parkplatz|parkhaus|carport|rauchmelder|rauchwarnmelder|router|ferien|lagerraum|lagerbox|self ?storage|geraet|zaehler|anhaenger|transporter|fahrzeug|maschine|werkzeug|umzug|musikinstrument|klavier/;
  var VIELLEICHT_NAME = /notar|makler|hotel|\bauto\b/; // „Nebenkosten Notar“, aber auch Vermieter „Notar Dr. Huber“: nur ohne das Wort Miete
  var KEINE_HEIZUNG = /installat|wartung|reparatur|handwerk|kundendienst|montage|schornstein|kaminkehrer|sanitaer|badsanierung|ersatzteil/;
  var MONATE = ['jan', 'feb', 'mrz|maer', 'apr', 'mai', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dez'];
  // Wörter, neben denen ein Monatsname wirklich der Monat ist („Miete Januar“, nicht „August Maier“ oder „Jan Huber“)
  var NEBEN = '(?:miete|\\w*miete|gehalt|\\w*gehalt|lohn|\\w*lohn|rente|\\w*rente|\\w*unterhalt|\\w*geld|alg|abschlag|\\w*abschlag|monat|fuer|bezuege|verguetung|besoldung|entgelt|erdgas|gas|fernwaerme|waerme|heizung|nebenkosten|strom|abrechnung|pension|zahlung|dauerauftrag)';
  // Gilt der Betrag sicher für genau einen Monat? 'ja' = der Text sagt es (ein Monat, Abschlag, Dauerauftrag, monatlich), 'nein' = der Text spricht
  // dagegen (mehrere Monate, Teilmonat, Rest, Quartal, Jahr), '' = offen. 'ja' nur bei klarem Text; im Zweifel bleibt die Frage auf der Seite.
  // „Abschlag“ heißt bei Heizung und Nebenkosten „jeden Monat“, beim Lohn aber Vorschuss. Fehlerart „falscher Monatsbetrag ohne Hinweis“, Test [kto-r8b]
  function monatSicher(text, art) {
    var k = klein(text).replace(/[–−]/g, '-'), m, einkommen = art && AUSGANG.indexOf(art) < 0;
    if (/quartal|\bq ?[1-4]\b|[1-4]\. ?q\b|halbjahr|viertelj|jaehrl|jahres|\bjahr\b|(\d|\bzwei|\bdrei|\bvier|\bsechs|mehrere)[.\- ]*(monat|wochen|tage)|\bwoche|\d ?wo\b|\bkw ?\d|lebensmonate|tagessatz|\btage\b|doppelt|\bab \d|anteil|\bteil|\brest|\bhalb|haelfte|\brate\b/.test(k)) return 'nein';
    if (einkommen && /abschlag|vorab|\binkl|\bzzgl|\bplus\b|zusaetzlich/.test(k)) return 'nein';
    if (/(nebenkosten|betriebskosten|heizkosten|\bnk\b) ?(20)\d\d\b/.test(k)) return 'nein'; // Jahr ohne Monat: Abrechnung
    if (/\d{1,2}\.? ?(?:[-+&\/,]|u\.?|und|bis| ) ?\d{1,2}\.? ?lebensmonat/.test(k)) return 'nein';
    if ((m = /(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})?\s?(?:-|bis)\s?(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})?/.exec(k))) {
      var j = Number(m[6] || m[3] || 2025); if (j < 100) j += 2000;
      return Number(m[1]) === 1 && Number(m[2]) === Number(m[5]) && Number(m[4]) === new Date(Date.UTC(j, Number(m[5]), 0)).getUTCDate() ? 'ja' : 'nein';
    }
    var o = k.replace(/\d{1,2}\.\d{1,2}\.(\d{4}|\d{2}(?!\d))?/g, ' | '); // ohne Buchungsdatum
    // zwei Monatszahlen vor einem Jahr: 1-2/2026, 01 bis 03/2026, 11 u. 12/2026, 11.+12.2026, 11 12/2026
    if (/(?:^|[^\d])(?:0?[1-9]|1[0-2])\.?\s*(?:[-+&\/,]|u\.?|und|bis|\s)\s*(?:0?[1-9]|1[0-2])\.?\s?[\/.\-]?\s?(?:20\d\d|2\d)(?!\d)/.test(o)) return 'nein';
    var alle = {}, sicher = false;
    MONATE.forEach(function (n, i) {
      var re = new RegExp('(?:^|[^a-z])(?:' + n + ')(?:uar|ruar|z|il|i|y|e|ust|t|tember|ober|ember)?(?![a-z])', 'g'), x;
      while ((x = re.exec(o))) {
        alle[i + 1] = true;
        var vor = o.slice(0, x.index + (/^[a-z]/.test(x[0]) ? 0 : 1)), nach = o.slice(x.index + x[0].length);
        if (/^[.\s]*(20\d\d|2\d)(?!\d)/.test(nach) || (new RegExp('(?:^|[^a-z])' + NEBEN + '[\\s:,.\\-\\/]*$').test(vor) && new RegExp('^[\\s.]*(?:$|[^a-z\\s.]|' + NEBEN + '(?![a-z])|(?:inkl|und|whg|wohnung|kd|knr|ref|vertrag)(?![a-z]))').test(nach)) || new RegExp('^[\\s]*' + NEBEN + '(?![a-z])').test(nach) && /(?:^|[|\d])\s*$/.test(vor)) sicher = true;
      }
    });
    var rz = /(?:^|[^\d.\/])(0?[1-9]|1[0-2])([\/.\-])(20\d\d|\d\d)(?![\d.\/])/g, n;
    while ((n = rz.exec(o))) {
      var davor = o.slice(0, n.index + 1), neben = new RegExp('(?:^|[^a-z])' + NEBEN + '[\\s:,.\\-]*$').test(davor);
      if (/(?:nr|nummer|whg|wohnung|vertrag|str|strasse|haus|kd|top|app)[\s.:]*$/.test(davor)) continue; // Nummern, keine Monate
      var kurzJahr = n[2] !== '-' && Number(n[3]) >= 20 && Number(n[3]) <= 40; // 11/26: zählt immer als Monat, „sicher“ nur neben einem passenden Wort
      if (n[3].length === 4 || kurzJahr) { alle[Number(n[1])] = true; if (n[3].length === 4 || neben) sicher = true; }
      rz.lastIndex = n.index + 1;
    }
    var anz = Object.keys(alle).length;
    if (anz > 1) return 'nein';
    return (anz === 1 && sicher) || /dauerauftrag|monatlich|\bmtl\b|(?:^|[^\d])\d{1,2}\. ?lebensmonat/.test(k) || (!einkommen && /abschlag/.test(k)) ? 'ja' : '';
  }
  // Sonderzahlung im Lohn (Weihnachtsgeld, Urlaubsgeld, Prämie): bleibt Lohn, aber immer mit Hinweis
  var SONDER = /sonder(zahlung|zuwendung|verguetung|leistung|bonus)|weihnachts|weihn\b|urlaubs(geld|abgeltung|zuwendung)|abgeltung|praemie|bonus(?!markt)|\b1[34]\.? ?(monats)?(gehalt|lohn|einkommen|bezug|bezuege)|jahres(sonder|leistung|zuwendung)|zuwendung|gratifikation|tantieme|provision|inflationsausgleich|jubilaeum|ueberstunden|mehrarbeit|erholungsbeihilfe|einmalbetrag/;
  // „Miete inkl. Strom“: Strom für den Haushalt ist nicht Teil der Miete im Check (Wohngeld: § 9 Abs. 2 Nr. 3 WoGG, gesetze-im-internet.de/wogg/__9.html,
  // abgerufen 25.12.2026). Nie still als ganze Miete vorschlagen, sondern mit Hinweis; „ohne Strom“, „Stromstr.“ nicht. Test [kl-konto]
  var MIT_STROM = /(?:\binkl(?:usive)?|\bincl|\beinschl(?:iesslich)?|\bmit|\bund|\bu|\bzzgl|\bplus|\+|&|,|\/|\()[.\s]*(?:(?:nebenkosten|nk|bk|heizung|heizkosten|wasser|internet)[\s,.+&\/]*(?:und |u\. ?)?)*(?:strom|stromkosten|stromabschlag|haushaltsstrom)(?![a-z])|\bstrom(?:kosten|abschlag)?\s*\(?(?:inkl|incl|einschl|enthalten\b|inbegriffen\b)|\bstrom(?:kosten|abschlag)?\s*(?:\bund\b|\bu\b\.?|\+|&|,|\/)\s*(?:\w*miete|nebenkosten|nk)\b/;
  function mitStrom(k) { return MIT_STROM.test(k.replace(/\b(?:ohne|exkl(?:usive)?\.?) ?(?:haushalts)?strom\w*/g, ' ')); } // „ohne Strom inkl. Nebenkosten“ ist kein Strom
  var MIT_BETRAG = ['lohn', 'rente', 'alg', 'kg', 'eg', 'unt', 'unterhaltKind', 'waisen', 'miete', 'heizung', 'uz'];
  function zuordnen(text, richtung) {
    var z = zuordnenRoh(text, richtung), k = klein(text).replace(/(gehalts?|lohn|entgelt|bezuege|verdienst)-?abrechnung/g, '$1'); // die monatliche Gehaltsabrechnung ist keine Abrechnung im Sinn von EINMAL
    if (z && z.art === 'miete' && /hausgeld|\bweg\b|eigentuemer/.test(k) && !/\bmiete|mietzahlung|warmmiete|kaltmiete/.test(k)) return { art: 'unklar', v: 'vWeg', ausgabe: true }; // Hausgeld der eigenen Wohnung
    if (z && (z.art === 'miete' && (KEINE_WOHNUNG.test(k) || (VIELLEICHT_NAME.test(k) && !/\bmiete|warmmiete|kaltmiete/.test(k))) || z.art === 'heizung' && KEINE_HEIZUNG.test(k))) return { art: 'unklar', v: 'vMiete', ausgabe: true };
    if (z && MIT_BETRAG.indexOf(z.art) >= 0 && (EINMAL.test(k) || (z.art !== 'lohn' && /(reise|fahrt)kosten/.test(k)) || (AUSGANG.indexOf(z.art) >= 0 && (RECHNUNG.test(k) || (NUR_RECHNUNG.test(k) && !/abschlag/.test(k)))))) return { art: 'unklar', v: 'vEinmal', ausgabe: AUSGANG.indexOf(z.art) >= 0 };
    if (z && MIT_BETRAG.indexOf(z.art) >= 0 && SONDER.test(k)) z.sonder = true;
    if (z && z.art === 'miete' && mitStrom(k)) z.strom = true;
    return z;
  }
  var WEG = /\bweg\b|hausgeld|eigentuemer|hausverwaltung|verwalter|\bhv\b/;
  function zuordnenRoh(text, richtung) {
    var k = klein(text);
    k = k.replace(/unterhaltung\w*|unterhaltsreinigung|unterhaltskosten|bauunterhalt|unterhaltsam\w*|instandhaltung/g, ' '); // kein Unterhalt für Personen
    var aus = richtung === 'aus', ein = richtung === 'ein';
    var gehalt = /\bgehalt|\blohn\b|\bbezuege/.test(k.replace(/lohn\s*[,/]?\s*gehalt\s*[,/]?\s*rente|gehalt\s*[,/]\s*rente|lohn\s*[,/]\s*rente/g, ' '));
    // Gehalt von einer Stelle, deren Name nach Leistung oder Wohnkosten klingt (Jobcenter, Wohnungsbau GmbH): nie als Leistung oder Miete werten
    if (gehalt && !aus && /jobcenter|sozialamt|familienkasse|wohngeldstelle|wohnungsbau|wohnbau|hausverwaltung|wohnungsgenossenschaft|heizung|\bwaerme|\bstrom|\bgas\b/.test(k)) return ein && !/jobcenter|sozialamt|familienkasse|wohngeldstelle/.test(k) ? { art: 'lohn' } : { art: 'unklar' };
    // Ausgaben (nur bei Ausgang oder unbekannter Richtung)
    if (!ein) {
      if (/unterhalt/.test(k) && !/unterhaltsvorschuss/.test(k) && aus) return { art: 'uz' }; // auch „Kindesunterhalt“, „Trennungsunterhalt“
      var strom = /\bstrom|stromabschlag|stromlieferung|oekostrom|\bstromkosten/.test(k);
      var heiz = /\bgas\b|gasabschlag|erdgas|fernwaerme|\bwaerme|heizoel|heizung|heizkosten|pellets|nahwaerme/.test(k);
      if (strom && heiz && !(/\bmiete\b|warmmiete|kaltmiete/.test(k) && mitStrom(k))) return { art: 'unklar', v: 'vStromGas', ausgabe: true };
      if (/wohngeld/.test(k) && WEG.test(k)) return { art: 'unklar', v: 'vWeg', ausgabe: true }; // Hausgeld einer Eigentumswohnung
      if (/mietkaution|\bkaution|garage|stellplatz|mietwagen|autovermietung|carsharing|leihwagen/.test(k)) return { art: 'unklar', v: 'vMiete', ausgabe: true };
      if (/\bmiete\b|\bmiete[ \-/]|mietzahlung|kaltmiete|warmmiete|grundmiete|nutzungsentgelt|nebenkostenvorauszahlung|nk-vorauszahlung|betriebskostenvorauszahlung|\bnebenkosten|\bbetriebskosten|wohnungsgenossenschaft|wohnungsbau|hausverwaltung|wohnbau/.test(k)) return { art: 'miete' };
      if (heiz) return { art: 'heizung' };
      if (strom) return { art: 'strom' };
      if (aus) return null; // andere Ausgaben interessieren nicht
    }
    // Eingänge
    if (/unterhaltsvorschuss|\buvg\b/.test(k)) return { art: 'uvg' };
    if (/kinderzuschlag|\bkiz\b/.test(k)) return { art: 'kiz' };
    if (/wohngeld/.test(k)) return WEG.test(k) ? { art: 'unklar', v: 'vWeg' } : { art: 'wohngeld' };
    if (/grundsicherungsgeld|buergergeld|jobcenter|arbeitslosengeld ?(ii|2)\b|\balg ?(ii|2)\b|\bsgb ?ii\b/.test(k)) return { art: 'ggeld' };
    if (/sozialhilfe|hilfe zum lebensunterhalt|\bsgb ?xii\b|grundsicherung im alter|grundsicherung bei erwerbsminderung|grundsicherung.*sozialamt|sozialamt.*grundsicherung/.test(k)) return { art: 'sozialamt' };
    if (/grundsicherung/.test(k)) return { art: 'unklar', v: 'vGrundsicherung' };
    if (/kindergeld/.test(k)) return { art: 'kindergeld' };
    if (/familienkasse/.test(k)) return { art: 'unklar', v: 'vFamilienkasse' };
    if (/elterngeld/.test(k)) return { art: 'eg' };
    if (/krankengeld/.test(k)) return { art: 'kg' };
    if (/arbeitslosengeld|\balg ?(i|1)\b|\balg\b/.test(k)) return { art: 'alg' };
    if (/agentur fuer arbeit|bundesagentur/.test(k)) return { art: 'unklar', v: 'vAgentur' };
    if (/waisenrente/.test(k)) return { art: 'waisen' };
    if (/kindesunterhalt|kinderunterhalt|unterhalt (fuer )?(das |die )?kind/.test(k)) return { art: 'unterhaltKind' };
    if (/trennungsunterhalt|ehegattenunterhalt|nachehelich|betreuungsunterhalt/.test(k)) return { art: 'unt' };
    if (/\bunterhalt/.test(k)) return { art: 'unklar', v: 'vUnterhalt' };
    if (/verdienstausfall/.test(k)) return { art: 'unklar' }; // Entschädigung, kein Lohn ([p4-konto])
    if (/ausbildungsverguetung|azubi/.test(k)) return { art: 'unklar', v: 'vAusbildung' };
    // Buchungsart „Lohn, Gehalt, Rente“ / „Gehalt/Rente“ (Sparkasse, ING, Volksbank) sagt allein nicht, was es ist
    var rest = k.replace(/lohn\s*[,/]?\s*gehalt\s*[,/]?\s*rente|gehalt\s*[,/]\s*rente|lohn\s*[,/]\s*rente/g, ' ');
    var gemischt = rest !== k;
    var rente = /\brente\b|\brenten|rentenversicherung|rentenservice|renten service|\bdrv\b|knappschaft|altersrente|witwenrente|witwerrente|erwerbsminderungsrente|pension|versorgungsbezuege|versorgungsbezug|ruhegehalt|betriebsrente/.test(rest);
    var lohn = /\blohn|\bgehalt|entgelt|\bbezuege|besoldung|verdienst|minijob|\bsala\b|\bloehne|lohnzahlung|gehaltszahlung|arbeitslohn/.test(rest) && !/lohnsteuer|steuererstattung|finanzamt|entgeltabschluss|entgeltabrechnung|kontofuehrung|nutzungsentgelt|entgelt fuer|kartenentgelt/.test(rest);
    if (rente && !lohn) return { art: 'rente' };
    if (lohn && !rente) return { art: 'lohn' };
    if (gemischt || (lohn && rente)) return { art: 'unklar', v: 'vLohnRente' };
    return null;
  }

  // Besondere Kategorien personenbezogener Daten (Art. 9 DSGVO; Auftrag David 13.12.2026): Buchungen zu Gesundheit, Religion, Gewerkschaft,
  // Partei/politischer Meinung und Sexualleben werden nie angezeigt und nie gespeichert. Ausgaben und nicht zugeordnete Eingänge mit solchen
  // Wörtern fallen ganz weg (die Seite sagt nur allgemein, dass SoLo einige Buchungen nicht zeigt). Ein Eingang, der eindeutig eine Art des
  // Checks ist (z. B. Gehalt von einem Klinikum oder Bistum), bleibt als Betrag, aber ohne Buchungstext. Krankengeld zeigt nie den Buchungstext.
  // Lieber zu viel ausblenden als zu wenig: Fehlt ein Wert, trägt die Person ihn selbst ein.
  var ART9_LISTE = [
    // Gesundheit
    'apotheke', '\\barzt', 'aerzt', 'zahnarzt', 'arztpraxis', 'praxis dr', '\\bdr\\.? med', 'klinik', 'krankenhaus', 'therapie', 'therapeut', 'psycho', 'psychiat',
    'physio', 'ergothera', 'logopaed', 'hoergeraet', 'hoerakustik', 'sanitaetshaus', 'optiker', 'pflegedienst', 'pflegeheim', 'tagespflege', 'dialyse', 'hospiz',
    '\\breha\\b', 'rehaklinik', '\\bsucht', 'aidshilfe', '\\bhiv\\b', 'frauenarzt', 'gynaek', 'pro familia', 'schwangerschaftsabbruch', 'medikament', 'rezeptgebuehr',
    'zuzahlung', 'heilpraktik', 'krankengeld', 'labor dr', 'blutspende',
    // Pflege, Behinderung, Kassen und Ämter mit Gesundheitsbezug (Prüfer-Fund 13.12.2026); Knappschaft nicht (zahlt auch Renten)
    'pflegegeld', 'pflegekasse', 'pflegegrad', 'pflegeversicherung', 'krankenkasse', 'krankenversicherung', '\\baok\\b', '\\btk\\b', 'techniker',
    '\\bbarmer', '\\bdak\\b', '\\bikk\\b', '\\bbkk\\b', '\\bkkh\\b', '\\bhkk\\b', 'versorgungsamt', 'blindengeld', 'blindenhilfe', 'eingliederungshilfe',
    '\\bbeihilfe', 'gesundheitsamt', 'schwerbehindert', 'sozialstation',
    // Prüfrunde 4, F2 (14.12.2026): Werkstatt, Erwerbsminderung, Hilfe zur Pflege, Unfallversicherung, private Krankenversicherung, Inklusionsamt
    'werkstatt fuer behinderte', 'werkstaetten fuer behinderte', '\\bwfbm\\b', 'erwerbsminder', 'hilfe zur pflege', 'verletztengeld', 'verletztenrente', '\\bverletzten',
    'krankentagegeld', 'krankenhaustagegeld', 'integrationsamt', 'inklusionsamt', 'versorgungsaemter', 'lebenshilfe', 'grindr', 'joyclub',
    // Fable-Prüfung PR #366 (klein 9): EM-Rente, Unfallversicherung, Versorgungsverwaltung Bayern, Sozial- und Behindertenverbände, Hilfsmittel, Reha;
    // private Krankenversicherer nur im Zusammenhang mit Kranken-/Pflegeversicherung (nicht Kfz, Haftpflicht, Hausrat desselben Versicherers)
    '\\bem-?rente', 'erwerbsunfaehig', 'unfallkasse', 'berufsgenossenschaft', '\\bzbfs\\b', '\\bvdk\\b', '\\bsovd\\b', 'blindenverein', 'blindenbund', 'sehbehindert',
    'gehoerlos', 'schwerhoerig', 'hausnotruf', 'pflegehilfsmittel', '\\bsbk\\b', 'mhplus', 'viactiv', 'novitas', '\\bpvs\\b', 'medizinisches versorgungszentrum', 'krebshilfe', '\\baids', 'verhinderungspflege', 'juedische kultus', 'rehabilitation', 'reha-?zentrum', 'reha zentrum', 'pflegepflicht', 'zahnzusatz', 'krankheitskosten',
    '(?:debeka|signal ?iduna|barmenia|huk|allianz|\\bdkv|\\baxa|\\bergo|continentale|gothaer|hallesche|hanse ?merkur|\\binter\\b|\\blkh\\b|muenchener verein|nuernberger|\\br ?\\+ ?v\\b|\\bukv\\b|uelzener|\\bsdk\\b|concordia|central|bayerische beamten|\\blvm\\b|wuerttembergische|provinzial|union)[^0-9]{0,40}(?:kranken|pflege|tagegeld|beihilfe|zahn)',
    // Arzt-Komposita (Hausarzt, Facharzt, Kinderarzt …; nicht „Schwarztee“), Praxen und weitere Gesundheitsberufe (Nachprüfung 13.12.2026)
    '(?:^|[^w])arzt', '\\bpraxis', 'gemeinschaftspraxis', '\\bmvz\\b', 'orthopaed', '\\bhno\\b', 'hebamme', 'zahnklinik', 'kieferchirurg',
    '\\bev\\.?-? ?luth', 'dekanat',
    // Religion und Weltanschauung
    'kirche', 'kirchgeld', 'pfarr', 'bistum', 'dioezese', 'diozese', 'moschee', 'synagoge', 'juedische gemeinde', 'islamisch', 'kollekte', 'zakat', 'ditib',
    'evangelisch', 'katholisch', '\\bevang\\b', '\\bev\\.', '\\bkath\\b', 'caritas', 'diakonie', 'diakonisch', 'neuapostol', 'zeugen jehovas', 'freikirch', 'gemeindebeitrag', 'humanistischer verband',
    // Gewerkschaft
    'gewerkschaft', '\\bver\\.? ?di\\b', '\\big ?metall', '\\big ?bce\\b', '\\big ?bau\\b', '\\bgew\\b', '\\bngg\\b', '\\bevg\\b', '\\bdgb\\b', '\\bdbb\\b', '\\bgdl\\b',
    '\\bgdp\\b', 'komba', 'marburger bund',
    // Partei und politische Meinung
    '\\bpartei', '\\bspd\\b', '\\bcdu\\b', '\\bcsu\\b', '\\bfdp\\b', '\\bafd\\b', 'die linke', 'buendnis 90', 'die gruenen', '\\bbsw\\b', 'freie waehler', '\\boedp\\b',
    '\\bvolt\\b', 'piratenpartei', 'mandatstraeger',
    // Sexualleben und sexuelle Orientierung
    '\\blsvd\\b', 'queer', '\\bcsd\\b'
  ];
  var ART9 = new RegExp(ART9_LISTE.join('|'));
  // Straßennamen (Kirchenstraße, Klinikweg …) sagen nichts über die Person: vor der Prüfung entfernen
  // ae/oe/ue-Schreibweisen generell (Prüfrunde 4, F2): Umlaute werden zu ae/oe/ue; zusätzlich wird ohne e geprüft (OCR oder Tippen ohne Umlaut,
  // z. B. „Versorgungsamter“, „Arzte“), gegen eine Liste, in der ae/oe/ue ebenso zu a/o/u gekürzt sind
  // („aerzt“ nicht: gekürzt träfe es „Schwarztee“; Arzt ohne Umlaut deckt '(?:^|[^w])arzt' ab)
  var kurz = function (x) { return x.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u'); };
  var ART9_KURZ = new RegExp(ART9_LISTE.filter(function (x) { return /ae|oe|ue/.test(x) && x !== 'aerzt'; }).map(kurz).join('|'));
  function art9(text) {
    var k = klein(text).replace(/\b[a-z-]*(strasse|str\b|platz|weg|gasse|allee)\.?/g, ' ');
    return ART9.test(k) || ART9_KURZ.test(kurz(k));
  }
  // Rückbuchungen (Rücklastschrift, Storno …): zählen nicht; die zurückgebuchte Zahlung zählt auch nicht und bekommt einen Hinweis
  var RUECK = /ruecklastschrift|rueckbuchung|rueckbelastung|\bstorno|stornierung|lastschriftrueckgabe|rueckgabe (der )?lastschrift|lastschrift.{0,20}zurueck|zurueckgebucht|retoure/;

  // Wörter, die nichts über die zahlende Stelle sagen (für die Gruppierung gleicher Zahlungen)
  var FUELL = /^(lohn|gehalt|rente|loehne|gehaelter|gutschr|gutschrift|ueberweisung|ueberw|sepa|dauerauftrag|lastschrift|basislastschrift|basis|eingang|ausgang|gebucht|online|kartenzahlung|zahlung|abschlag|monat|monatlich|januar|februar|maerz|april|mai|juni|juli|august|september|oktober|november|dezember|jan|feb|mrz|apr|jun|jul|aug|sep|sept|okt|nov|dez|fuer|und|der|die|das|von|an|vom|zum|im|in|ref|end|to|end-to-end|mandat|mref|cred|kref|eref|svwz|abwa|iban|bic|kd|nr|kunden|kundennr|vertrag|wert|valuta|buchung|haben|soll|eur|euro|ihre|ihr|lohn\/gehalt|gehalt\/rente|miete|zahlungseingang|ueberweisungsgutschrift)$/;
  function zahler(text) {
    var w = klein(maskieren(text)).replace(/[^a-z\- ]/g, ' ').split(/\s+/).filter(function (x) { return x.length >= 2 && !FUELL.test(x) && x !== '-'; });
    return w.slice(0, 2).join(' ');
  }

  // Welche Zahlung wurde zurückgebucht? (Runde 8) Gleicher Zahler vor allem anderen, dann die letzte Zahlung vor der Rückbuchung. Nennt die
  // Rückbuchung einen anderen Namen oder passen mehrere Zahler, wird nichts gepaart (die Rückbuchung bleibt als „unklar“ stehen).
  var RUECK_FUELL = /^(ruecklastschrift|rueckbuchung|rueckbelastung|storno\w*|stornierung|lastschriftrueckgabe|rueckgabe|zurueck|zurueckgebucht|retoure|mangels|mangelnde\w*|deckung|widerspruch|grund|gebuehr|entgelt|wegen|konto|nicht|sonstige|gruende|zahler|keine|kein|konto|kontos|kto|unbekannt|erloschen|gesperrt|aufgeloest|falsch|angabe\w*|ungueltig|fehlt|vorhanden|einreich\w*|zahlungspflichtig\w*|schuldner\w*|kunde|kunden|bank|institut|instituts|abbuchung|belastung|betrag|mit|durch|des|dem|wurde|ist|sepa\w*|gmbh|mbh|ohg|und|co|ag|eg|kg|ev|gbr|deutsche|stadt)$/;
  function namenIn(text) { return klein(maskieren(text)).replace(/[^a-z ]/g, ' ').split(/\s+/).filter(function (x) { return x.length >= 3 && !FUELL.test(x) && !RUECK_FUELL.test(x); }); }
  function tagZahl(d) { return d ? d.j * 10000 + d.m * 100 + d.t : 0; }
  function rueckPaar(b, l) {
    if (!l.length) return null;
    var w = namenIn(b.text), k = l;
    if (w.length) {
      // mehr als die Hälfte der Namen aus der Rückbuchung (ein gemeinsamer Ort reicht nicht), davon die beste Übereinstimmung
      var treffer = function (x) { var n = namenIn(x.text); return w.filter(function (y) { return n.indexOf(y) >= 0; }).length; };
      var max = Math.max.apply(null, l.map(treffer)); if (max * 2 <= w.length) return null;
      k = l.filter(function (x) { return treffer(x) === max; });
    }
    if (k.some(function (x) { return namenIn(x.text)[0] !== namenIn(k[0].text)[0]; })) return null;
    if (b.datum) k = k.filter(function (x) { return !x.datum || !x.datum.j !== !b.datum.j || tagZahl(x.datum) <= tagZahl(b.datum); });
    return k.reduce(function (a, x) { return !a || tagZahl(x.datum) >= tagZahl(a.datum) ? x : a; }, null);
  }

  // Text → Buchungen. Eine Buchung beginnt mit einer Zeile, die einen Betrag hat; die folgenden Zeilen ohne Betrag (höchstens 4) gehören dazu.
  // Runde 8: Stehen die Beträge allein in ihren Zeilen, sagt erst der Aufbau, ob der Text darüber oder darunter gehört (nurBetraege).
  var TEILBETRAG = /kaltmiete|grundmiete|\bnk\b|nebenkosten|betriebskosten|heizkosten|brutto|\bnetto|\bdavon\b|\binkl|\bzzgl|\banteil|abzug|steuer/;
  function zeileVon(z) { return z.replace(/[\s ]+/g, ' ').replace(/"/g, ' ').trim(); }
  function alleinBetrag(roh) { var l = betraege(roh); return l.length === 1 && !/[a-z]/i.test((roh.slice(0, l[0].start) + roh.slice(l[0].ende)).replace(/€|\beuro?\b/gi, '')); }
  function nurBetraege(zeilen) {
    var art = []; // T = Text, A = Betrag allein; gleiche hintereinander nur einmal (Datumszeilen zählen nicht)
    for (var i = 0; i < zeilen.length; i++) {
      var roh = zeilen[i], x = '';
      if (KEINE.test(klein(roh))) continue;
      if (betragIn(roh)) { if (!alleinBetrag(roh)) return ''; x = 'A'; } else if (/[a-z]{2}/i.test(roh)) x = 'T';
      if (x && (x === 'A' || art[art.length - 1] !== x)) art.push(x);
    }
    if (art.indexOf('A') < 0) return '';
    if (art[0] === 'T' && art[art.length - 1] === 'A') return 'darueber';
    return art[0] === 'A' && art[art.length - 1] === 'T' ? 'darunter' : 'offen';
  }
  function buchungenDarueber(zeilen) {
    var liste = [], teile = [], d = null;
    zeilen.forEach(function (roh) {
      if (KEINE.test(klein(roh))) { teile = []; d = null; return; }
      var b = betragIn(roh);
      if (b) { d = datumIn(roh) || d; liste.push({ datum: d, betrag: b.wert, richtung: b.richtung, vz: !!b.richtung, pruef: true, offen: b.offen || !teile.length, teile: teile.slice(-5) }); teile = []; d = null; return; }
      var x = datumIn(roh); if (x && !d) d = x;
      if (/[a-z]{2}/i.test(roh)) teile.push(roh);
    });
    return liste;
  }
  // Buchung über mehrere Zeilen mit dem Betrag erst am Ende („02.12.2026 Dauerauftrag“ / „Huber Miete Dezember -650,00“): Die Zeile mit dem Datum gehört
  // zum Betrag darunter, nicht zur Buchung darüber (früher falsches Datum, fremder Text, ein Lohn verschwand). Ist der ganze Auszug so aufgebaut, ist das
  // eindeutig; sonst bleibt die Buchung „unklar“ (offen). S = Datum und Text ohne Betrag, A = Betrag und Text ohne Datum, B = beides. Test [kl3-konto]
  function zeilenVerbinden(roh) {
    var l = roh.map(function (z) { return { z: z, offen: false }; }); if (roh.some(csvSpalte)) return l;
    var art = roh.map(function (z) {
      var r = zeileVon(z), b; if (!r) return ''; if (KEINE.test(klein(r))) return 'K';
      b = betragIn(r); if (!b) return /^(\d{1,2}\.\s?\d{1,2}\.|\d{4}-\d{2}-\d{2})/.test(r) && datumIn(r) && /[a-z]{2}/i.test(r) && !/^[\d.\-\s]*(wert|valuta|wertstellung|buchungstag)\b/.test(klein(r)) ? 'S' : 'T';
      if (datumIn(r)) return 'B'; return alleinBetrag(r) || (TEILBETRAG.test(klein(r)) && !b.richtung) ? 'X' : 'A';
    });
    var folge = art.filter(function (x) { return /[SABX]/.test(x); }).join(''), paare = [];
    if (/^(AS)+$/.test(folge)) return l; // Datum steht immer unter dem Betrag
    art.forEach(function (x, i) {
      if (x !== 'S') return; var j = i + 1, n = 0;
      while (j < art.length && (art[j] === '' || (art[j] === 'T' && ++n <= 3))) j++;
      if (art[j] === 'A') paare.push([i, j]);
    });
    var klar = /^(SA)+$/.test(folge) && paare.length * 2 === folge.length && paare.every(function (p) { var j = p[1] + 1; while (art[j] === '') j++; return j >= art.length || art[j] === 'S' || art[j] === 'K'; });
    // Oben und unten abgeschnittener Auszug, bei dem das Datum UNTER dem Betrag steht, sieht genauso aus: ohne Hinweis nur, wenn eine Kopf- oder Kontostand-Zeile direkt am Rand liegt (Prüfer 26.12.2026)
    if (klar) { var a0 = paare[0][0] - 1, z0 = paare[paare.length - 1][1] + 1; while (art[a0] === '') a0--; while (art[z0] === '') z0++; klar = art[a0] === 'K' || art[z0] === 'K'; }
    paare.forEach(function (p) {
      var i = p[0], v = i - 1; while (v >= 0 && !/[ABK]/.test(art[v])) v--;
      if (!klar && v >= 0 && art[v] === 'B' && tagZahl(datumIn(zeileVon(roh[v]))) === tagZahl(datumIn(zeileVon(roh[i])))) return; // gleicher Tag: wohl Text zur Buchung darüber
      l[p[1]] = { z: roh.slice(i, p[1] + 1).map(zeileVon).filter(Boolean).join(' '), offen: !klar };
      for (var x = i; x < p[1]; x++) l[x].z = '';
    });
    return l;
  }
  function buchungen(text) {
    var liste = [], akt = null, rest = 0, datumVorher = null, csv = null, csvMinus = false;
    var rohzeilen = String(text || '').split(/\r?\n/), aufbau = nurBetraege(rohzeilen.map(zeileVon).filter(Boolean));
    if (aufbau === 'darueber') liste = buchungenDarueber(rohzeilen.map(zeileVon).filter(Boolean));
    else zeilenVerbinden(rohzeilen).forEach(function (zeile) {
      var z = zeile.z, roh = zeileVon(z);
      if (!roh) return;
      var kopf = csvSpalte(z); if (kopf) { csv = kopf; akt = null; rest = 0; return; }
      var k = klein(roh), zellen = csv ? zellenVon(z, csv.t) : [], b = null;
      if (csv && zellen.length > 2) {
        b = csvBetrag(zellen[csv.i] || ''); if (b && b.richtung === 'aus') csvMinus = true;
        var ohneB = zeileVon(zellen.filter(function (x, i) { return i !== csv.i && !csvBetrag(x); }).join(' '));
        if (!b) { b = betragIn(roh); if (b) b.offen = true; } // Spalte nicht lesbar: nie den Saldo als sicheren Betrag nehmen
        akt = null; rest = 0; datumVorher = null;
        if (b) liste.push({ datum: datumIn(roh), betrag: b.wert, richtung: b.richtung, vz: !!b.richtung, csv: true, pruef: b.offen, offen: b.offen, teile: [ohneB] });
        return;
      }
      if (KEINE.test(k)) { akt = null; rest = 0; return; }
      b = betragIn(roh);
      // Teilbetrag („Kaltmiete 500,00 NK 150,00“, „Lohn Brutto 2.600,00“) unter einer Buchung mit sicherem Betrag (Vorzeichen, S/H): Text, keine eigene
      // Buchung. Ist das nicht sicher, bleibt die Zeile eine eigene Buchung, aber offen. Wörter wie „Gutschrift“ beginnen immer eine neue Buchung.
      var eigen = b ? datumIn(roh) : null, teil = b && TEILBETRAG.test(k) && !(eigen && !/\bdavon\b/.test(k) && /\bmiete\b[^\d]{0,20}\b(?:inkl|incl|einschl|mit|und|u\.|\+)[^\d]{0,6}(?:nebenkosten|betriebskosten|nk\b|heiz)|warmmiete|gesamtmiete/.test(k) && !/kaltmiete|grundmiete/.test(k)), neuB = b && (EIN_HINWEIS.test(k) || AUS_HINWEIS.test(k) || betraege(roh).some(function (x) { return x.richtung; }));
      if (teil && !neuB && akt && akt.vz && rest > 0 && (!eigen || (akt.datum && tagZahl(eigen) === tagZahl(akt.datum)))) { akt.pruef = true; akt.teile.push(roh); rest--; return; }
      if (b) {
        var ohne = (roh.slice(0, b.start) + ' ' + roh.slice(b.ende)).replace(/\s+/g, ' ').trim();
        // Zeile nur mit Betrag (auch mit Datum): Gehört der Text darunter dazu? Nie ganz sicher, auch nicht bei gleichmäßigem Aufbau: Bei einem
        // abgeschnittenen Foto rutschen alle Beträge um eine Buchung (Zusatzrunde 19.12.2026). Immer Hinweis, bei unklarem Aufbau ohne Datum offen.
        var allein = alleinBetrag(roh), unklarWo = allein && aufbau !== 'darunter';
        akt = { datum: eigen || datumVorher, betrag: b.wert, richtung: b.richtung, vz: !!b.richtung, mehr: b.mehr, erster: b.erster, pruef: !!b.pruef || allein, offen: !!b.offen || zeile.offen || (unklarWo && !eigen) || (!!akt && teil && !neuB) || (/brutto/.test(k) && !b.richtung), teile: [ohne] }; // vz: Richtung aus Vorzeichen/S/H (sicher)
        datumVorher = null; liste.push(akt); rest = 4;
        return;
      }
      var d = datumIn(roh), nurDatum = d && roh.replace(/[\d./\-]/g, '').trim().length < 3;
      if (nurDatum && (!akt || akt.datum)) { datumVorher = d; akt = null; rest = 0; return; }
      if (akt && rest > 0) { if (!akt.datum && d) akt.datum = d; akt.teile.push(roh); rest--; }
    });
    if (liste.some(function (b) { return b.datum; })) liste.forEach(function (b) { if (!b.datum) b.pruef = true; }); // einzelne Buchung ohne Datum: nicht sicher
    if (csvMinus) liste.forEach(function (b) { if (b.csv && !b.richtung) { b.richtung = 'ein'; b.vz = true; } }); // Spalte mit Minuszeichen: ohne Zeichen = Eingang
    liste.forEach(function (b) {
      b.text = b.teile.join(' ');
      var k = klein(b.text);
      if (!b.richtung) b.richtung = EIN_HINWEIS.test(k) && !AUS_HINWEIS.test(k) ? 'ein' : AUS_HINWEIS.test(k) && !EIN_HINWEIS.test(k) ? 'aus' : '';
      delete b.teile;
    });
    return liste;
  }

  // Hauptfunktion: Text → Vorschläge (je Art und zahlender Stelle eine Zeile, Betrag im Monat). Der Text wird nicht aufbewahrt.
  // Jede Zeile trägt ihre Herkunft (Buchungsdaten, daten), Art.-9-Buchungen fallen weg bzw. zeigen keinen Text (geschuetzt),
  // Rückbuchungen zählen nicht (die zurückgebuchte Zahlung auch nicht; Hinweis „rueck“), mehrere Mieten bekommen den Hinweis „zweiMieten“.
  function datumText(d) { return d ? (d.t < 10 ? '0' : '') + d.t + '.' + (d.m < 10 ? '0' : '') + d.m + '.' + (d.j ? String(d.j) : '') : ''; }
  function lesen(text) {
    var bs = buchungen(text), gruppen = {}, reihe = [], alleMonate = {}, mitJahr = bs.some(function (b) { return b.datum && b.datum.j; });
    var ohneJahr = bs.some(function (b) { return b.datum && !b.datum.j; }), ausgeblendet = false, rueckGruppen = [];
    var monat = function (d) { return d ? (mitJahr && !ohneJahr ? d.j + '-' : '') + (d.m < 10 ? '0' : '') + d.m : ''; };
    bs.forEach(function (b) { if (b.datum) alleMonate[monat(b.datum)] = true; });
    // Rückbuchungen paaren: gleicher Betrag, andere (oder unbekannte) Richtung
    bs.forEach(function (b) { b.rueck = RUECK.test(klein(b.text)); });
    bs.forEach(function (b) {
      if (!b.rueck) return;
      var l = bs.filter(function (x) { return x !== b && !x.rueck && !x.storniert && Math.abs(x.betrag - b.betrag) < 0.005 && (!x.richtung || !b.vz || x.richtung !== b.richtung); }); // Richtung der Rückbuchung nur aus dem Vorzeichen (das Wort „Rücklastschrift“ enthält „Lastschrift“)
      var p = rueckPaar(b, l);
      if (p) { p.storniert = true; b.paar = p; }
    });
    // Zuordnung mit Prüfung der Richtung (null = nicht zeigen)
    var zuord = function (b) {
      var z = zuordnen(b.text, b.richtung);
      // mehrere Beträge, das Minus gehört vielleicht zum Saldo: Eingang nicht verschwinden lassen
      if (!z && b.mehr && b.richtung === 'aus') { var y = zuordnen(b.text, ''); if (y && EINGANG.indexOf(y.art) >= 0) { if (b.erster) b.betrag = b.erster; /* der Betrag vor dem Saldo, zum Prüfen ([p4-konto]) */ return { art: 'unklar', v: 'betragPruefen', ausgabe: true }; } }
      if (!z && b.richtung === 'ein') z = { art: 'unklar' }; // anderer Eingang: zeigen, aber nicht zuordnen
      if (!z) return null;
      // Leistungen als Ausgang (z. B. Rückzahlung) zählen nicht; Ausgaben als Eingang (z. B. Erstattung) sind unklar
      if (b.richtung === 'aus' && EINGANG.indexOf(z.art) >= 0) return null;
      if (b.richtung === 'aus' && z.art === 'unklar' && !z.ausgabe) return null;
      if (b.offen && MIT_BETRAG.indexOf(z.art) >= 0) return { art: 'unklar', v: 'betragPruefen', ausgabe: AUSGANG.indexOf(z.art) >= 0 }; // Betrag nicht eindeutig
      if (b.richtung === 'ein' && AUSGANG.indexOf(z.art) >= 0) z = { art: 'unklar', v: z.art === 'miete' ? 'vMiete' : '' };
      return z;
    };
    var gruppe = function (z, b, geschuetzt) {
      var key = z.art + '|' + (z.v || '') + '|' + zahler(b.text);
      var g = gruppen[key];
      if (!g) { g = gruppen[key] = { art: z.art, vermutung: z.v || '', text: '', monate: {}, proMonat: {}, ohneDatum: 0, anzahl: 0, summe: 0, richtungGeraten: false, sonder: false, daten: [], geschuetzt: false, rueck: false }; reihe.push(g); }
      if (geschuetzt) { g.geschuetzt = true; g.text = ''; } else if (!g.geschuetzt && !g.text) g.text = maskieren(b.text).slice(0, 90);
      return g;
    };
    var zaehle = function (g, b, z) {
      g.anzahl++; g.summe = rund(g.summe + b.betrag);
      if (!b.richtung) g.richtungGeraten = true;
      if (z.sonder) g.sonder = true;
      if (z.strom) g.strom = true;
      // Krankengeld wird nach Tagen gezahlt; nur der Name der Rentenversicherung sagt nicht, dass es die Rente ist
      var ms = z.art === 'kg' ? 'nein' : monatSicher(b.text, z.art); if (z.art === 'rente' && ms === 'ja' && !/\brente(?!nv)|rente\b|pension|versorgungsbezu|ruhegehalt/.test(klein(b.text))) ms = '';
      if (ms === 'nein') g.zeitraum = true; else if (ms !== 'ja') g.monatOffen = true;
      if (b.pruef && z.v !== 'betragPruefen') g.pruef = true;
      g.daten.push(b.datum ? datumText(b.datum) : '');
      if (b.datum) { var m = monat(b.datum); g.monate[m] = rund((g.monate[m] || 0) + b.betrag); g.proMonat[m] = (g.proMonat[m] || 0) + 1; } else { g.ohneDatum++; g.ohneSumme = rund((g.ohneSumme || 0) + b.betrag); }
    };
    bs.forEach(function (b) {
      if (b.rueck && b.paar) return; // Rückbuchung mit Gegenstück: beide zählen nicht
      var a9 = art9(b.text), z;
      if (b.rueck) z = { art: 'unklar', v: 'vRueck', ausgabe: b.richtung !== 'ein' }; // Rückbuchung ohne Gegenstück
      else z = zuord(b);
      if (!z) return;
      // Art. 9: nur ein eindeutig zugeordneter Eingang bleibt (ohne Text); alles andere fällt weg. Krankengeld nie mit Text.
      var geschuetzt = a9 || z.art === 'kg';
      // Art. 9: Ausgaben fallen ganz weg; ein Eingang ohne eindeutige Art (z. B. Pflegegeld, Erstattung der Krankenkasse) bleibt als „unklar“
      // mit Betrag und Datum, ohne Buchungstext und ohne Vermutung (Prüfer-Fund 13.12.2026: „Betrag ja, Text nein“)
      if (a9 && (b.richtung === 'aus' || AUSGANG.indexOf(z.art) >= 0 || z.ausgabe)) { ausgeblendet = true; return; }
      if (a9) { ausgeblendet = true; if (z.art === 'unklar') z = { art: 'unklar' }; }
      var g = gruppe(z, b, geschuetzt);
      if (b.storniert) { if (rueckGruppen.indexOf(g) < 0) rueckGruppen.push(g); g.rueckBetrag = b.betrag; g.rueckDatum = b.datum; return; } // zurückgebuchte Zahlung: nicht zählen
      zaehle(g, b, z);
    });
    rueckGruppen.forEach(function (g) {
      g.rueck = true;
      // Nur zurückgebuchte Zahlungen dieser Art: als „unklar“ zeigen (Betrag zum Prüfen, kein Haken bis zur Wahl)
      if (!g.anzahl) { g.art = 'unklar'; g.vermutung = 'vRueck'; g.anzahl = 1; g.summe = g.rueckBetrag; g.daten.push(g.rueckDatum ? datumText(g.rueckDatum) : ''); g.ohneDatum = 1; }
    });
    var nMonate = Object.keys(alleMonate).length;
    var vorschlaege = reihe.map(function (g) {
      var ms = Object.keys(g.monate).sort(), werte = ms.map(function (m) { return g.monate[m]; });
      var daten = g.daten.filter(function (x, i, a) { return x && a.indexOf(x) === i; });
      var v = { art: g.art, vorschlag: g.art, vermutung: g.vermutung, text: g.text, hinweise: [], monate: ms.length, werte: werte, daten: daten, geschuetzt: g.geschuetzt };
      if (g.ohneDatum && !ms.length) { v.betrag = g.summe; if (g.anzahl > 1) v.hinweise.push('ohneDatum'); }
      else {
        v.betrag = rund((g.summe - (g.ohneSumme || 0)) / ms.length); // Buchungen ohne Datum nicht in den Monat rechnen
        if (g.ohneDatum) v.hinweise.push('betragPruefen');
        if (ms.length > 1) v.hinweise.push('durchschnitt');
        var mi = Math.min.apply(null, werte), ma = Math.max.apply(null, werte);
        if (ms.length > 1 && ma > mi * 1.15) v.hinweise.push('schwankt');
        // unklar auch (Prüfrunde 4, F3): verschiedene Zahlungen desselben Zahlers in einem Monat nie stumm zusammenzählen
        if ((MIT_BETRAG.indexOf(g.art) >= 0 || g.art === 'unklar') && ms.some(function (m) { return g.proMonat[m] > 1; })) v.hinweise.push('mehrfach');
        if (g.art !== 'unklar' && nMonate > ms.length) v.hinweise.push('nichtJeden');
      }
      // Betrag für einen Monat? Ohne Hinweis nur bei klarem Text oder gleich hoher Zahlung in mindestens zwei Monaten, je Monat einmal
      var gleichmaessig = ms.length > 1 && !g.ohneDatum && v.hinweise.indexOf('schwankt') < 0 && v.hinweise.indexOf('mehrfach') < 0 && v.hinweise.indexOf('nichtJeden') < 0;
      if (MIT_BETRAG.indexOf(g.art) >= 0 && (g.zeitraum || (g.monatOffen && !gleichmaessig)) && v.hinweise.indexOf('nichtJeden') < 0) v.hinweise.push('einMonat');
      if (g.sonder) v.hinweise.push('sonder');
      if (g.strom && g.art === 'miete') v.hinweise.push('mieteStrom');
      if (g.pruef && !BEZUG_VON[g.art] && v.hinweise.indexOf('betragPruefen') < 0) v.hinweise.push('betragPruefen');
      if (g.rueck && g.art !== 'unklar') v.hinweise.push('rueck');
      if (g.richtungGeraten && g.art !== 'unklar') v.hinweise.push('richtung');
      return v;
    });
    var mieten = vorschlaege.filter(function (v) { return v.art === 'miete'; });
    if (mieten.length > 1) mieten.forEach(function (v) { v.hinweise.push('zweiMieten'); });
    vorschlaege.forEach(function (v) { v.unsicher = v.art === 'unklar' || v.hinweise.length > 0; });
    vorschlaege.sort(function (a, b) { return REIHE.indexOf(a.art) - REIHE.indexOf(b.art) || b.betrag - a.betrag; });
    return { vorschlaege: vorschlaege, buchungen: bs.length, monate: nMonate, ausgeblendet: ausgeblendet };
  }

  // Übernahme (rein): ausgewählte Zeilen [{ art, betrag, person }] + aktueller Zustand → Änderungen am Zustand und nicht Übernommenes.
  // Beträge vom Konto sind netto: nur Netto-/Betragsfelder. Hauptfeld frei oder gleiche Art → Hauptfeld; sonst zweites Einkommen der Person.
  function aenderungen(zeilen, s) {
    s = s || {};
    var w = {}, bezug = {}, nicht = [], n = 0;
    var get = function (k) { return Object.prototype.hasOwnProperty.call(w, k) ? w[k] : s[k]; };
    var kids = (function () { try { if (typeof Rules !== 'undefined' && Rules.haushaltZahlen) return Rules.haushaltZahlen(s).kids; } catch (e) {} return Number(s.kids) || 0; })(), zwei = Number(s.adults) === 2; // wie der Check: „Baby ist da“ zählt als Kind (Prüfrunde 5 F3)
    var ok = zeilen.filter(function (z) {
      if (!z || !z.art || z.art === 'unklar' || z.art === 'strom') return false;
      if (!(Number(z.betrag) > 0) && !BEZUG_VON[z.art] && z.art !== 'uvg') { nicht.push({ art: z.art, grund: 'nBetrag' }); return false; }
      return true;
    });
    // gleiche Art (und Person) zusammenzählen, größere Einkommen zuerst (Hauptfeld = größeres Einkommen, wie ek.art.hint)
    var sum = {}, folge = [];
    ok.forEach(function (z) {
      var p = zwei && Number(z.person) === 2 ? 2 : 1, key = z.art + '|' + (EINKOMMEN.indexOf(z.art) >= 0 ? p : 1);
      if (!sum[key]) { sum[key] = { art: z.art, p: p, betrag: 0 }; folge.push(sum[key]); }
      sum[key].betrag = rund(sum[key].betrag + (Number(z.betrag) || 0));
    });
    folge.sort(function (a, b) { return (EINKOMMEN.indexOf(a.art) >= 0 ? 0 : 1) - (EINKOMMEN.indexOf(b.art) >= 0 ? 0 : 1) || b.betrag - a.betrag; });
    var heiz = folge.filter(function (x) { return x.art === 'heizung'; })[0], miete = folge.filter(function (x) { return x.art === 'miete'; })[0];
    folge.forEach(function (x) {
      var a = x.art, b = x.betrag;
      if (EINKOMMEN.indexOf(a) >= 0) {
        var i = x.p, A = get('ek' + i + 'Art'), B = get('ek' + i + 'bArt');
        if (!A || A === 'ohne' || A === a) { w['ek' + i + 'Art'] = a; w['ek' + i + 'Netto'] = b; n++; }
        else if (A !== 'asylblg' && EK_ZWEIT.indexOf(a) >= 0 && (!B || B === a)) { w['ek' + i + 'bArt'] = a; w['ek' + i + 'bBetrag'] = b; n++; }
        else nicht.push({ art: a, grund: 'nVoll', p: i });
      } else if (a === 'unterhaltKind' || a === 'waisen' || a === 'uvg') {
        if (!kids) { nicht.push({ art: a, grund: 'nKinder' }); return; }
        if (a === 'uvg') w.unterhaltFehlt = true; else w[a === 'waisen' ? 'waisen' : 'unterhalt'] = b;
        n++;
      } else if (BEZUG_VON[a]) { bezug[BEZUG_VON[a]] = true; n++; }
      else if (a === 'uz') { w.uzBetrag = b; n++; }
      else if (a === 'miete') { w.miete = rund(b + (heiz ? heiz.betrag : 0)); n++; }
      else if (a === 'heizung') { w.heizkosten = b; if (!miete) { /* Miete bleibt; Hinweis auf der Seite */ } n++; }
    });
    return { setze: w, bezug: bezug, nicht: nicht, anzahl: n };
  }

  // ---------- Oberfläche ----------
  var ctx = null, sek = null, ergebnis = null, ausgeblendet = false, busy = false, meldung = '', status = '', vgId = null, laufNr = 0;
  // Vorgang, in dem das Blatt geöffnet wurde (Prüfer-Fund 13.12.2026, Fehlerart „Offene Blätter beim Vorgangswechsel“): Anzeige und
  // Übernahme nur im selben Vorgang, sonst Blatt zu und nichts übernehmen
  function vorgang() { try { return ctx && ctx.vorgang ? String(ctx.vorgang() || '') : ''; } catch (e) { return ''; } }
  function fremd() { return vgId !== null && vorgang() !== vgId; }
  function einfach() { return !!(ctx && ctx.einfach && ctx.einfach()); }
  function sprache() { return ctx && ctx.lang ? ctx.lang() : 'de'; }
  // Übersetzung zum Schlüssel k (kto.*) in der App-Sprache, sonst Deutsch bzw. Einfache Sprache
  function tk(k, x) { var l = sprache(), d = l !== 'de' && typeof I18N !== 'undefined' && I18N[l]; return d && typeof d[k] === 'string' ? d[k] : x ? x[einfach() ? 1 : 0] : k; }
  function uebersetzt() { var l = sprache(); return l === 'de' || (typeof I18N !== 'undefined' && !!I18N[l] && typeof I18N[l]['kto.ui.h'] === 'string'); }
  function ui(k, p) { var s = tk('kto.ui.' + k, UI[k]); if (p) Object.keys(p).forEach(function (n) { s = s.split('{' + n + '}').join(String(p[n])); }); return s; }
  function artName(a) { return ARTEN[a] ? tk('kto.art.' + a, ARTEN[a]) : a; }
  // Alle sichtbaren Texte mit Schlüssel: { 'kto.…': [Deutsch, Einfach] } (Prüfung der Übersetzungen: test/test-kontoauszug-sprachen.js)
  function texte() {
    var o = {};
    Object.keys(UI).forEach(function (k) { o['kto.ui.' + k] = UI[k]; });
    Object.keys(ARTEN).forEach(function (k) { o['kto.art.' + k] = ARTEN[k]; });
    return o;
  }
  function t(k, p) { return ctx && ctx.t ? ctx.t(k, p) : k; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
  // Eingabe im Betragsfeld: 1850 · 1.850 · 1 850 · 1.850,00 · 1850,5 · 1850.50 · 1,850.00. Punkt mit genau drei Ziffern dahinter = Tausender (Runde 8:
  // „1.850“ wurde 1,85 €). Alles andere (1,850 · 1.85.0 · Buchstaben) ist ungültig statt geraten.
  function zahl(v) {
    var s = String(v == null ? '' : v).replace(/[\s  €]/g, '');
    if (/^[1-9]\d{0,2}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^[1-9]\d{0,2}(,\d{3})+\.\d{1,2}$/.test(s)) s = s.replace(/,/g, '');
    else if (/^\d+([.,]\d{1,2})?$/.test(s)) s = s.replace(',', '.');
    else return NaN;
    return Number(s);
  }
  function zahlText(x) { return rund(x).toFixed(2).replace('.', ','); }

  function blatt() {
    if (sek && sek.isConnected) return sek;
    sek = document.getElementById('ka');
    if (!sek) {
      sek = el('section', 'ka'); sek.id = 'ka'; sek.hidden = true; sek.setAttribute('aria-labelledby', 'h-ka');
      var m = document.getElementById('mappe'), app = document.getElementById('inhalt') || document.getElementById('app') || document.body;
      if (m && m.parentNode) m.parentNode.insertBefore(sek, m.nextSibling); else app.appendChild(sek);
    }
    return sek;
  }
  function render(fokus) {
    if (fremd()) { zuruecksetzen(); return; }
    var s = blatt(); s.textContent = '';
    var kopf = typeof Navigation !== 'undefined' && Navigation.kopf ? Navigation.kopf(document, t, { id: 'kaClose' }) : knopf('linkbtn', '← ' + t('nav.zurueck'), zumachen); // Klick auf Navigation.kopf: src/navigation.js geht eine Ebene hoch und schließt damit genau dieses Blatt (ein eigener Klick-Helfer ginge zwei)
    kopf.classList.add('no-print'); s.appendChild(kopf);
    var nurDe = !uebersetzt();
    if (nurDe) s.appendChild(el('p', 'small ka-nurde', t('pu.nurDe')));
    var box = el('div', 'ka-inhalt'); if (nurDe) { box.setAttribute('lang', 'de'); box.setAttribute('dir', 'ltr'); } s.appendChild(box);
    if (ergebnis) ergebnisRender(box); else eingabeRender(box);
    if (fokus) { var h = s.querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); } } }
  }
  function eingabeRender(box) {
    var h = el('h2', '', ui('h')); h.id = 'h-ka'; box.appendChild(h);
    box.appendChild(el('p', '', ui('intro')));
    box.appendChild(el('p', 'hint', ui('tipp')));
    var btns = el('div', 'btns ka-wege');
    var nativ = !!(ctx && ctx.nativ);
    if (nativ) btns.appendChild(knopf('btn primary', ui('foto'), function () { lies('foto'); }));
    else {
      var fi = el('input'); fi.type = 'file'; fi.accept = 'image/*'; fi.id = 'kaBild'; fi.hidden = true;
      fi.addEventListener('change', function () { var f = fi.files && fi.files[0]; fi.value = ''; if (f) lies('bild', f); });
      box.appendChild(fi);
      btns.appendChild(knopf('btn primary', ui('bild'), function () { fi.click(); }));
    }
    var pi = el('input'); pi.type = 'file'; pi.accept = 'application/pdf,.pdf'; pi.id = 'kaPdf'; pi.hidden = true;
    pi.addEventListener('change', function () { var f = pi.files && pi.files[0]; pi.value = ''; if (f) lies('pdf', f); });
    box.appendChild(pi);
    btns.appendChild(knopf('btn ghost', ui('pdf'), function () { pi.click(); }));
    var tb = knopf('btn ghost', ui('text')); tb.id = 'kaTextBtn'; tb.setAttribute('aria-expanded', 'false'); tb.setAttribute('aria-controls', 'kaTextBox');
    btns.appendChild(tb);
    box.appendChild(btns);
    var tbox = el('div', 'field ka-textbox'); tbox.id = 'kaTextBox'; tbox.hidden = true;
    var lab = el('label', '', ui('textLab')); lab.setAttribute('for', 'kaText'); tbox.appendChild(lab);
    var ta = el('textarea'); ta.id = 'kaText'; ta.rows = 8; ta.setAttribute('autocomplete', 'off'); ta.setAttribute('spellcheck', 'false'); tbox.appendChild(ta);
    var sb = knopf('btn primary', ui('suchen'), function () { if (!ta.value.trim()) { setMeldung(ui('leer')); return; } var x = ta.value; ta.value = ''; fertig(x); });
    sb.id = 'kaSuchen'; var p = el('p', 'btns'); p.appendChild(sb); tbox.appendChild(p);
    box.appendChild(tbox);
    tb.addEventListener('click', function () { tbox.hidden = !tbox.hidden; tb.setAttribute('aria-expanded', String(!tbox.hidden)); if (!tbox.hidden) ta.focus(); });
    var msg = el('p', 'ka-msg', meldung); msg.id = 'kaMsg'; msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite'); box.appendChild(msg);
    box.querySelectorAll('button').forEach(function (b) { if (b !== tb && b.closest('.ka-wege')) b.disabled = busy; });
  }
  function setMeldung(m) { meldung = m || ''; var x = document.getElementById('kaMsg'); if (x) x.textContent = meldung; }
  function lies(weg, datei) {
    if (busy || !ctx) return;
    busy = true; setMeldung(ui('lese')); render(false);
    // Lauf merken: Wird das Blatt inzwischen zurückgesetzt (Vorgangswechsel) oder neu geöffnet, gehört das Ergebnis zum vorigen Vorgang und
    // wird verworfen (Fehlerart „Daten anderer Vorgänge sichtbar“, Mutationstest Abläufe 15.12.2026, Test [kette-kontoauszug-lauf])
    var nr = laufNr, aktuell = function () { return nr === laufNr; };
    var p;
    try {
      if (weg === 'foto') p = ctx.foto();
      else if (weg === 'pdf') p = ctx.pdf(datei, function (i, n) { if (aktuell()) setMeldung(ui('seite', { n: i, m: n })); });
      else p = ctx.ocr(datei);
    } catch (e) { p = Promise.reject(e); }
    datei = null; // Datei nicht aufbewahren
    Promise.resolve(p).then(function (text) { if (!aktuell()) return; busy = false; fertig(text); }, function (e) {
      if (!aktuell()) return; busy = false; setMeldung(/cancel/i.test(String(e && (e.message || e) || '')) ? '' : ui('fehler')); render(false);
    });
  }
  // Text erkannt: Vorschläge bilden, Text sofort verwerfen
  function fertig(text) {
    var r = lesen(text); text = null;
    ausgeblendet = r.ausgeblendet;
    if (!r.vorschlaege.length) { ergebnis = null; setMeldung(ui('nichts') + (r.ausgeblendet ? ' ' + ui('art9') : '')); render(false); var m = document.getElementById('kaMsg'); if (m) m.focus && m.setAttribute('tabindex', '-1'); return; }
    meldung = '';
    ergebnis = r.vorschlaege.map(function (v, i) { return { id: i, v: v, art: v.art, betrag: v.betrag, person: 1, an: false }; });
    personVorbelegen(ergebnis, ctx && ctx.state ? ctx.state() : null);
    render(true);
  }
  // Paar: Für wen? Nur nach dem Check, nie geraten (Entscheidung 26.12.2026). Steht diese Art dort bei beiden, zählt nur deutliche Nähe zu einem ihrer Beträge (Haupt- und zweites
  // Einkommen): höchstens 10 % daneben und bei der anderen Person mindestens dreimal so weit weg. Sonst fragt SoLo (person 0, kein Haken möglich).
  // Sonderzahlungen und fehlende Beträge: auch fragen. Steht sie nur bei einer Person oder bei keiner: auch fragen (die Angabe der anderen kann noch fehlen),
  // außer genau die andere hat ausdrücklich kein Einkommen. Tests [p4-konto], [kl-konto]
  function personVorbelegen(liste, s) {
    if (!s || Number(s.adults) !== 2) return;
    EINKOMMEN.forEach(function (a) {
      var l = liste.filter(function (z) { return z.art === a; });
      var werte = function (p) { return [['Art', 'Netto'], ['bArt', 'bBetrag']].filter(function (f) { return s['ek' + p + f[0]] === a; }).map(function (f) { return Number(s['ek' + p + f[1]]) || 0; }); };
      var w1 = werte(1), w2 = werte(2);
      if (!l.length) return;
      if (!w2.length) { if (s.ek2Art !== 'ohne' || s.ek1Art === 'ohne') l.forEach(function (z) { z.person = 0; }); return; } // nur bei Person 1 oder bei niemandem eingetragen: Bei Person 2 kann sie im Check fehlen → fragen (26.12.2026); nur Person 2 ausdrücklich ohne Einkommen: Person 1
      if (!w1.length) { l.forEach(function (z) { z.person = s.ek1Art === 'ohne' ? 2 : 0; }); return; } // nur bei Person 2: ebenso fragen; Person 1 ausdrücklich ohne Einkommen: Person 2
      var offen = w1.concat(w2).some(function (x) { return !(x > 0); });
      l.forEach(function (z) {
        var nah = function (w) { return Math.min.apply(null, w.map(function (x) { return Math.abs(z.betrag - x) / x; })); };
        var d1 = offen ? 1 : nah(w1), d2 = offen ? 1 : nah(w2), klar = function (d, e) { return d <= 0.1 && e > 0.03 && e >= 3 * d; };
        z.person = z.v.hinweise.indexOf('sonder') >= 0 ? 0 : klar(d1, d2) ? 1 : klar(d2, d1) ? 2 : 0;
      });
    });
  }
  // Beim Paar noch keine Person gewählt: Zeile gesperrt, bis die Person wählt
  function personFehlt(z, s) { return Number(s.adults) === 2 && EINKOMMEN.indexOf(z.art) >= 0 && z.person === 0; }
  function bisherWert(z, s) {
    if (personFehlt(z, s)) return '';
    var a = z.art, p = Number(s.adults) === 2 && z.person === 2 ? 2 : 1, v = '';
    if (EINKOMMEN.indexOf(a) >= 0) { if (s['ek' + p + 'Art'] === a) v = s['ek' + p + 'Netto']; else if (s['ek' + p + 'bArt'] === a) v = s['ek' + p + 'bBetrag']; }
    else if (a === 'unterhaltKind') v = s.unterhalt; else if (a === 'waisen') v = s.waisen; else if (a === 'uz') v = s.uzBetrag;
    else if (a === 'miete') v = s.miete; else if (a === 'heizung') v = s.heizkosten;
    return v === '' || v == null || !(Number(v) > 0) ? '' : euro(Number(v));
  }
  function hinweisText(z) {
    var a = z.art, v = z.v, h = [];
    if (a === 'unklar') h.push(v.vermutung ? ui(v.vermutung) + ' ' + ui('unklar') : ui('unklar'));
    v.hinweise.forEach(function (k) { h.push(k === 'durchschnitt' ? ui(k, { n: v.monate, liste: v.werte.map(euro).join(', ') }) : ui(k)); });
    if (EINKOMMEN.indexOf(a) >= 0) h.push(ui(a === 'lohn' || a === 'rente' ? 'netto' : 'nettoBetrag'));
    if (BEZUG_VON[a]) h.push(ui('haken'));
    if (a === 'uvg') h.push(ui('uvg'));
    if (a === 'miete') h.push(ui('mieteTeile'));
    if (a === 'heizung') h.push(ui('heizung'));
    if (a === 'strom') h.push(ui('strom'));
    return h;
  }
  function zeileEl(z, s) {
    var li = el('li', 'ka-zeile' + (z.art === 'unklar' ? ' ka-unklar' : '')); li.setAttribute('data-ka', String(z.id)); li.setAttribute('data-art', z.art);
    var kopfz = el('div', 'ka-kopf');
    var cb = el('input'); cb.type = 'checkbox'; cb.id = 'kaAn' + z.id; cb.checked = z.an; cb.setAttribute('data-ka-an', String(z.id));
    var fest = z.art === 'strom', gesperrt = z.art === 'unklar' || fest || personFehlt(z, s);
    cb.disabled = gesperrt; if (gesperrt) cb.checked = z.an = false;
    var cl = el('label', 'check ka-an'); cl.setAttribute('for', cb.id); cl.appendChild(cb); cl.appendChild(el('span', '', ui('an')));
    var name = el('strong', 'ka-name', artName(z.art) + (z.art !== 'unklar' ? ': ' + euro(Number(z.betrag) || 0) : ''));
    kopfz.appendChild(name); kopfz.appendChild(cl); li.appendChild(kopfz);
    // Herkunft (Buchungsdaten) immer; Buchungstext nur, wenn er nicht besonders geschützt ist (Art. 9, Krankengeld)
    var dt = z.v.daten || [];
    li.appendChild(el('p', 'small ka-herkunft', dt.length > 1 ? ui('herkunftN', { liste: dt.slice(0, 4).join(', ') + (dt.length > 4 ? ' …' : '') }) : dt.length ? ui('herkunft', { datum: dt[0] }) : ui('herkunftOhne')));
    li.appendChild(el('p', 'small muted ka-text', z.v.geschuetzt ? ui('geschuetzt') : ui('aus', { text: z.v.text })));
    var felder = el('div', 'ka-felder');
    if (!fest) {
      var fa = el('div', 'field'), la = el('label', '', ui('art')); la.setAttribute('for', 'kaArt' + z.id); fa.appendChild(la);
      var sel = el('select'); sel.id = 'kaArt' + z.id; sel.setAttribute('data-ka-art', String(z.id));
      WAHL.forEach(function (a) { var o = el('option', '', artName(a)); o.value = a; if (a === z.art) o.selected = true; sel.appendChild(o); });
      sel.addEventListener('change', function () { var vorher = z.art; z.art = sel.value; if (z.art === 'unklar') z.an = false; else if (vorher === 'unklar') z.an = true; render(false); var n = document.getElementById('kaArt' + z.id); if (n) n.focus(); });
      fa.appendChild(sel); felder.appendChild(fa);
      if (!BEZUG_VON[z.art] && z.art !== 'uvg') {
        var fb = el('div', 'field'), lb = el('label', '', ui('betrag')); lb.setAttribute('for', 'kaBetrag' + z.id); fb.appendChild(lb);
        var mw = el('div', 'money'), inp = el('input'); inp.type = 'text'; inp.id = 'kaBetrag' + z.id; inp.setAttribute('inputmode', 'decimal'); inp.setAttribute('autocomplete', 'off'); inp.setAttribute('data-ka-betrag', String(z.id));
        inp.value = zahlText(Number(z.betrag) || 0);
        inp.addEventListener('input', function () { var x = zahl(inp.value); z.betrag = isNaN(x) ? '' : x; inp.setAttribute('aria-invalid', isNaN(x) || !(x > 0) ? 'true' : 'false'); name.textContent = artName(z.art) + (z.art !== 'unklar' ? ': ' + (isNaN(x) ? '–' : euro(x)) : ''); });
        mw.appendChild(inp); var eu = el('span', '', '€'); eu.setAttribute('aria-hidden', 'true'); mw.appendChild(eu); fb.appendChild(mw); felder.appendChild(fb);
      }
      if (Number(s.adults) === 2 && EINKOMMEN.indexOf(z.art) >= 0) {
        var fp = el('div', 'field'), lp = el('label', '', ui('person')); lp.setAttribute('for', 'kaPers' + z.id); fp.appendChild(lp);
        var ps = el('select'); ps.id = 'kaPers' + z.id; ps.setAttribute('data-ka-person', String(z.id));
        if (z.person === 0) { var o0 = el('option', '', '–'); o0.value = '0'; o0.selected = true; ps.appendChild(o0); }
        [1, 2].forEach(function (p) { var o = el('option', '', ui('p' + p)); o.value = String(p); if (p === z.person) o.selected = true; ps.appendChild(o); });
        ps.addEventListener('change', function () { z.person = Number(ps.value); render(false); var n = document.getElementById('kaPers' + z.id); if (n) n.focus(); });
        fp.appendChild(ps); felder.appendChild(fp);
      }
    }
    li.appendChild(felder);
    var hw = hinweisText(z), bis = bisherWert(z, s);
    if (personFehlt(z, s)) hw.unshift(ui('personFrage'));
    if (bis) hw.push(ui('bisher', { v: bis }));
    if (hw.length) { var ul = el('ul', 'small ka-hinweise'); hw.forEach(function (x) { ul.appendChild(el('li', '', x)); }); li.appendChild(ul); }
    cb.addEventListener('change', function () { z.an = cb.checked; });
    return li;
  }
  function ergebnisRender(box) {
    var s = ctx && ctx.state ? ctx.state() : {};
    var h = el('h2', '', ui('gefunden')); h.id = 'h-ka'; box.appendChild(h);
    box.appendChild(el('p', '', ui('gefundenT')));
    if (ausgeblendet) box.appendChild(el('p', 'hint ka-art9', ui('art9')));
    // Zeilen, die SoLo zugeordnet hat (oder die Person schon zugeordnet hat), oben; unklare Eingänge darunter zum Aufklappen
    var oben = ergebnis.filter(function (z) { return z.v.art !== 'unklar' || z.art !== 'unklar' || z.v.vermutung; });
    var unten = ergebnis.filter(function (z) { return oben.indexOf(z) < 0; });
    var ul = el('ul', 'ka-liste'); oben.forEach(function (z) { ul.appendChild(zeileEl(z, s)); }); box.appendChild(ul);
    if (unten.length) {
      var d = el('details', 'mehr ka-weitere'); d.appendChild(el('summary', '', ui('weitere', { n: unten.length })));
      var ul2 = el('ul', 'ka-liste'); unten.forEach(function (z) { ul2.appendChild(zeileEl(z, s)); }); d.appendChild(ul2); box.appendChild(d);
    }
    var msg = el('p', 'ka-msg', meldung); msg.id = 'kaMsg'; msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite'); box.appendChild(msg);
    var b = el('p', 'btns');
    var ok = knopf('btn primary', ui('ok'), uebernehmen); ok.id = 'kaOk'; b.appendChild(ok);
    var ab = knopf('btn ghost', ui('abbrechen'), zumachen); ab.id = 'kaAbbrechen'; b.appendChild(ab);
    box.appendChild(b);
    var neu = el('p'); neu.appendChild(knopf('linkbtn', ui('neu'), function () { ergebnis = null; meldung = ''; render(true); })); box.appendChild(neu);
  }
  function uebernehmen() {
    if (!ergebnis || !ctx) return;
    if (fremd()) { zuruecksetzen(); return; } // anderer Vorgang geöffnet: nichts übernehmen
    var gew = ergebnis.filter(function (z) { return z.an && !personFehlt(z, ctx.state()) && z.art !== 'unklar' && z.art !== 'strom'; }).map(function (z) { return { art: z.art, betrag: z.betrag, person: z.person }; });
    if (!gew.length) { setMeldung(ui('keinHaken')); return; }
    var r = aenderungen(gew, ctx.state());
    if (r.anzahl) ctx.uebernehmen(r.setze, r.bezug);
    var teile = [];
    if (r.anzahl) teile.push(r.anzahl === 1 ? ui('fertig1') : ui('fertig', { n: r.anzahl }));
    r.nicht.forEach(function (x) { teile.push(ui(x.grund, { art: artName(x.art), wer: ui('p' + (x.p || 1)) })); });
    var heizOhneMiete = gew.some(function (z) { return z.art === 'heizung'; }) && !gew.some(function (z) { return z.art === 'miete'; });
    if (heizOhneMiete && r.setze.heizkosten) teile.push(ui('heizung'));
    status = teile.join(' ');
    ergebnis = null; meldung = '';
    schliessen(true);
  }

  function offen() { return !!(sek && !sek.hidden); }
  var vorher = null;
  function oeffnen() {
    if (!ctx) return;
    vorher = document.activeElement;
    ergebnis = null; ausgeblendet = false; meldung = ''; status = ''; busy = false; vgId = vorgang(); laufNr++;
    statusZeigen();
    var s = blatt(), app = document.getElementById('app');
    s.hidden = false; if (app) app.classList.add('pm');
    render(true);
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  // Beträge gefunden, aber noch nicht übernommen, und jemand will weg (Zurück, Abbrechen, Zurück-Taste, Menü): einmal nachfragen. true: bleiben. Test [konto-weg]
  function bleibt() {
    if (!offen() || !ergebnis || !ergebnis.length || fremd()) return false;
    if (typeof window.confirm === 'function' && !window.confirm(ui('wegFrage'))) return true;
    ergebnis = null; return false; // „Ja“: verworfen, im selben Zug nicht noch einmal fragen
  }
  function zumachen() { if (!bleibt()) schliessen(); }
  function schliessen(nachUebernahme) {
    if (!sek || sek.hidden) return;
    sek.hidden = true; sek.textContent = ''; // Inhalt (auch erkannte Zeilen) verwerfen
    // laufNr++: ein noch laufendes Einlesen gehört zum geschlossenen Blatt (sonst erschiene sein Ergebnis beim nächsten Öffnen; Prüferfund #376)
    ergebnis = null; ausgeblendet = false; meldung = ''; busy = false; laufNr++;
    var app = document.getElementById('app'), m = document.getElementById('mappe');
    if (app && (!m || m.hidden)) app.classList.remove('pm');
    if (ctx && ctx.geschlossen) ctx.geschlossen();
    statusZeigen();
    var z = document.querySelector('[data-ka-einstieg]:not([hidden])');
    var ziel = nachUebernahme === true && document.querySelector('.ka-status:not([hidden])') ? document.querySelector('.ka-status:not([hidden])') : (vorher && vorher.isConnected ? vorher : z);
    if (ziel) { if (!ziel.hasAttribute('tabindex') && ziel.tagName === 'P') ziel.setAttribute('tabindex', '-1'); try { ziel.focus({ preventScroll: false }); } catch (e) {} }
    vorher = null;
  }
  function statusZeigen() {
    document.querySelectorAll('.ka-status').forEach(function (p) { p.textContent = status; p.hidden = !status; });
  }
  function neuZeichnen() {
    document.querySelectorAll('[data-ka-einstieg]').forEach(function (b) { b.textContent = ui('knopf'); if (!uebersetzt()) b.setAttribute('lang', 'de'); else b.removeAttribute('lang'); });
    if (offen()) render(false);
  }
  // Einstieg: dezenter Knopf „Werte vom Kontoauszug übernehmen“ (im Formular unter der Einleitung zum Einkommen; Frage für Frage auf der Einkommensfrage)
  function einstieg(nach) {
    if (!nach || !nach.parentNode) return null;
    var vorh = nach.parentNode.querySelector('.ka-einstieg-box');
    if (vorh) return vorh;
    var box = el('div', 'ka-einstieg-box');
    var b = knopf('btn ghost ka-einstieg', ui('knopf'), oeffnen); b.setAttribute('data-ka-einstieg', '');
    if (!uebersetzt()) b.setAttribute('lang', 'de');
    box.appendChild(b);
    var st = el('p', 'small ka-status'); st.setAttribute('role', 'status'); st.hidden = !status; st.textContent = status; box.appendChild(st);
    nach.parentNode.insertBefore(box, nach.nextSibling);
    return box;
  }
  // Vorgangswechsel, neuer Vorgang, Löschen, Sperre, Ansichtswechsel: Blatt zu, erkannte Zeilen und Meldung („2 Werte übernommen“) verwerfen
  function zuruecksetzen() {
    var war = offen();
    if (sek) { sek.hidden = true; sek.textContent = ''; }
    ergebnis = null; ausgeblendet = false; meldung = ''; busy = false; status = ''; vgId = null; vorher = null; laufNr++;
    var app = document.getElementById('app'), m = document.getElementById('mappe');
    if (war && app && (!m || m.hidden)) app.classList.remove('pm');
    statusZeigen();
  }
  function init(c) { ctx = c; }

  // liest: gerade läuft ein Einlesen (für den Hinweis „Einlesen abgebrochen“ beim Vorgangswechsel, src/app.js einleseResteLeeren)
  function liest() { return busy; }
  // Läuft gerade ein Einlesen oder liegt ein gelesenes, noch nicht übernommenes Ergebnis vor? Für die Leer-Prüfung des Vorgangs (App vgLeer):
  // dann zählt der Vorgang nicht als leer, sonst landete das Ergebnis nach „Neuer Fall“ im umbenannten Fall (Nachprüfung Fable PR #375, A2)
  function beschaeftigt() { return !!busy || !!ergebnis; }
  return { beschaeftigt: beschaeftigt, bleibt: bleibt, init: init, oeffnen: oeffnen, schliessen: schliessen, zuruecksetzen: zuruecksetzen, offen: offen, liest: liest, sprache: neuZeichnen, einstieg: einstieg,
    lesen: lesen, buchungen: buchungen, zuordnen: zuordnen, monatSicher: monatSicher, maskieren: maskieren, art9: art9, betragIn: betragIn, zahl: zahl, datumIn: datumIn, aenderungen: aenderungen,
    texte: texte, UI: UI, ARTEN: ARTEN };
})();
if (typeof module !== 'undefined') module.exports = Kontoauszug;
