// PDF direkt ausfüllen (docs/ERWEITERUNGEN-PLAN.md Punkt 10; Doku: docs/AUSFUELLHILFE.md, Abschnitt „PDF direkt ausfüllen“).
// Die Person lädt das amtliche PDF selbst von der Amtsseite und öffnet es in SoLo (keine mitgelieferten Vordrucke). SoLo erkennt die
// Fassung am Fingerabdruck der Feldnamen, zeigt alle Einträge zur Kontrolle (jeder Wert änderbar oder leer) und speichert eine NEUE Datei.
// Grundsätze (Entscheidung David 02.12.2026):
//  - unbekannte Fassung → nichts eintragen, klarer Hinweis; nur Textfelder aus der Liste SICHER der erkannten Fassung
//  - nie Datum der Unterschrift oder Unterschrift; aus dem Check nur Stammdaten („Meine Angaben“). Weitere Textfelder,
//    Ankreuzfelder und Ja/Nein-Knöpfe nur mit einer eigenen Antwort aus der Haushaltsakte (src/akte.js; Entscheidung David 25.12.2026).
//    Keine Beträge und keine Zahlen aus dem Check (Prüfung 03.12.2026, docs/AUSFUELLHILFE.md „Prüfvermerk“): Heizkosten, Personenzahl und
//    Auto-Wert meinen im Vordruck etwas anderes als im Check oder hängen an einem Ankreuzfeld. Dafür bleiben die Kopier-Knöpfe.
//  - offline, nichts verlässt das Gerät; das Original bleibt unverändert (gelesen wird eine Kopie der Bytes)
// Werte: Ausfuellhilfe.pdfFelder() (src/ausfuellhilfe.js, Feldnamen in src/ausfuellhilfe-daten.js) und KOPF (Kopfzeile aller BA-Vordrucke).
// pdf-lib: nur in der App (app/pdf/pdf-entry.js → www/pdf.js, LotsePdf.pdfLib, wird erst bei Bedarf geladen). Die Browser-Fassung hat
// kein pdf-lib (eine HTML-Datei, Größe): dort erscheint die Karte nicht. Schalter: scripts/build.js UMFAENGE[..].pdfAusfuellen
// (Start-Version: aus) → src/app.js PDF_AUSFUELLEN. Sprache wie die Ausfüllhilfe: Deutsch und Einfache Sprache.
var PdfAusfuellen = (function () {
  'use strict';
  var A = function () { return typeof Ausfuellhilfe !== 'undefined' ? Ausfuellhilfe : (typeof require === 'function' ? require('./ausfuellhilfe.js') : null); };

  // Kopfzeile, gleich in HA, KDU, EK, VM (Feldhilfe im PDF: „1 - Vorname der antragstellenden Person“, „2 - Nachname …“,
  // „3 - Geburtsdatum (TT.MM.JJJJ) der antragstellenden Person“; ausgelesen am 03.12.2026 aus den Vordrucken 10/2026)
  var KOPF = [{ w: 'vorname', pdf: 'txtfPersonVorname' }, { w: 'nachname', pdf: 'txtfPersonNachname' }, { w: 'geb', pdf: 'datePersonGebDatum' }];
  var ANSCHRIFT = ['txtfPersonStr', 'txtfPersonHausNr', 'txtfPersonPlz', 'txtfPersonOrt'];

  // Anlage EK Nr. 23, Reihenfolge wie im Vordruck
  var EINNAHMEN = ['Wohngeld', 'Arbeitslosengeld', 'Krankengeld', 'Übergangsgeld', 'Kurzarbeitergeld', 'Insolvenzgeld', 'Elterngeld', 'Kindergeld', 'Kinderzuschlag', 'Unterhalt', 'Unterhaltsvorschuss', 'BAfoeG', 'BAB',
    'Ausbildungsgeld', 'Renten', 'Vermietung', 'Sozialhilfe', 'Sachbezuege', 'Digital', 'Sonstige', 'Keine'].map(function (x) { return 'chbxEinnahme' + x; });

  // Bekannte Fassungen. anzahl/hash: Fingerabdruck aller Formularfelder (Name und Art, siehe fingerabdruck()), berechnet mit
  // tools/pdf-fingerabdruck.js aus den amtlichen PDFs, abgerufen am 03.12.2026 von arbeitsagentur.de (Quelle: src/ausfuellhilfe-daten.js QUELLEN[q]).
  // Feldlisten für die Tests: test/daten/pdf-feldnamen-ba.json. Die PDFs selbst liegen nicht im Repo.
  // sicher: die einzigen Felder, die SoLo in dieser Fassung beschreiben darf (nur Textfelder mit Stammdaten; Feldhilfe im PDF je Feld geprüft).
  // Bewusst NICHT in sicher (Prüfung 03.12.2026 an den amtlichen PDFs, Feldhilfen wörtlich in docs/AUSFUELLHILFE.md):
  //  - KDU numfBedarfHeizkosten („monatlicher Bedarf für Heizkosten“, Nr. 20, Abschnitt „Wohnen zur Miete“): gehört zum Ankreuzfeld
  //    chbxBedarfHeizkosten; der Check fragt freiwillig einen Abschlag „davon Heizkosten“ (auch bei Eigentum, dort gilt Abschnitt D);
  //    die Ausfüllhinweise der BA erklären das Feld nicht → nicht eindeutig.
  //  - KDU numfUnterkunftAnzahlPersonen („Wie viele Personen wohnen in der Unterkunft?“): der Check kennt nur die Familie, nicht Mitbewohner.
  //  - VM numfKfZWertZ1: der Check fragt den Wert nur „ungefähr“; das Feld gehört zur Ja/Nein-Frage Nr. 12 und zur Zeile mit
  //    Eigentümer, Modell, Baujahr, Kilometerstand; verlangt wird ein Nachweis (Wertermittlung). Angaben müssen stimmen (§ 60 Abs. 1 SGB I).
  // Kinderzuschlag (KiZ 1, KiZ 1-AnA, KiZ 1-AnK): die PDFs der Familienkasse sind verschlüsselt (Rechteschutz, geprüft 03.12.2026);
  // pdf-lib kann sie nicht beschreiben → keine Fassung, Hinweis auf Kopier-Knöpfe und kiz-digital.de.
  var FASSUNGEN = [
    { id: 'HA-2026-10', antrag: 'ggeld', vordruck: 'HA', name: 'Hauptantrag HA', stand: '10/2026', q: 'baHA', abgerufen: '03.12.2026', anzahl: 116, hash: '1460d9c2e4def8',
      sicher: ['txtfPersonVorname', 'txtfPersonNachname', 'datePersonGebDatum'].concat(ANSCHRIFT, ['txtfPersonTel']),
      akte: ['txtfPersonGebName', 'txtfPersonGebOrt', 'txtfPersonGebLand', 'txtfPersonStaat', 'dateGetrennt', 'dateBUEGSpaeter', 'txtfKV'],
      kreuze: ['chbxFamStandLedig', 'chbxFamStandVerheiratet', 'chbxFamStandVerwitwet', 'chbxFamStandEingetragen', 'chbxFamStandGetrennt', 'chbxFamStandGeschieden', 'chbxFamStandAufgehoben',
        'chbxBUEGSofort', 'chbxBUEGSpaeter', 'chbxWohnenEhegatte', 'chbxWohnenKind', 'chbxWohnenKindU15'],
      knoepfe: ['rbtnWohnsitz', 'rbtnBetreuer', 'rbtnAufenthalt', 'rbtnAsylbLG', 'rbtnKostenUebernahme', 'rtbnErwerbsfaehig', 'rbtnAlleinerziehend', 'rbtnSchwanger', 'rbtnElternAusserhalb', 'rbtnSchueler',
        'rbtnLeistungAndere', 'rbtnMEB', 'rbtnBehinderung', 'rbtnLeistungTeilhabe', 'rbtnBB', 'rbtnStationaer', 'rbtnBUEG', 'rbtnAngestellt', 'rbtnLohnanspruch', 'rbtnSelbstaendig', 'rbtnEntgeltersatz',
        'rbtnWehrdienst', 'rbtnPflege', 'rbtnAnspruchDritte', 'rbtnSchadenDritte', 'rbtnKVPV', 'rbtnPKV', 'rbtnWohnsituation', 'rbtnBedarfUnterkunft'] },
    { id: 'KDU-2026-10', antrag: 'ggeld', vordruck: 'KDU', name: 'Anlage KDU', stand: '10/2026', q: 'baKDU', abgerufen: '03.12.2026', anzahl: 77, hash: '1599c25526145a',
      sicher: ['txtfPersonVorname', 'txtfPersonNachname', 'datePersonGebDatum'].concat(ANSCHRIFT),
      akte: ['txtfBGNr', 'numfUnterkunftAnzahlPersonen', 'numfBedarfGrundmiete', 'numfBedarfNebenkosten', 'numfBedarfHeizkosten', 'numfBedarfPauschalmiete', 'numfBedarfSonstiges', 'numfUnterkunftGesamt', 'txtfEnergiequellenSonstiges', 'txtfVermieterName', 'txtfVermieterStr', 'txtfVermieterHausNr', 'txtfVermieterPlz', 'txtfVermieterOrt'],
      kreuze: ['chbxEnergiequellenStrom', 'chbxEnergiequellenGas', 'chbxEnergiequellenOel', 'chbxEnergiequellenFernwaerme', 'chbxEnergiequellenHolz', 'chbxEnergiequellenSonstiges', 'chbxWohnenMiete', 'chbxWohnenEigentum', 'chbxBedarfGrundmiete', 'chbxBedarfNebenkosten', 'chbxBedarfHeizkosten', 'chbxBedarfPauschalmiete', 'chbxBedarfSonstiges', 'chbxWasserZentral', 'chbxWasserDezentral'], knoepfe: ['rbtnMieteDirekt'] },
    { id: 'EK-2026-10', antrag: 'ggeld', vordruck: 'EK', name: 'Anlage EK', stand: '10/2026', q: 'baEK', abgerufen: '03.12.2026', anzahl: 68, hash: '5a60b04d7c673',
      sicher: ['txtfPersonVorname', 'txtfPersonNachname', 'datePersonGebDatum'],
      akte: ['txtfBGNr', 'txtfBGVorname', 'txtfBGNachname', 'dateBGGebDatum', 'txtfAGName', 'txtfAGStr', 'txtfAGHausNr', 'txtfAGPlz', 'txtfAGOrt', 'txtfArbeitsstaetteStr', 'txtfArbeitsstaetteHausNr', 'txtfArbeitsstaettePlz', 'txtfArbeitsstaetteOrt', 'numfArbeitsstaetteStrecke', 'numfArbeitsstaetteFahrtWoche', 'txtfArbeitsstaetteFahrtSonstiges'],
      kreuze: ['chbxEinkommenMonat', 'chbxEinkommenFolgemonat', 'chbxArbeitsstaetteFahrtKFZ', 'chbxArbeitsstaetteFahrtOeffis', 'chbxArbeitsstaetteFahrtSonstiges', 'chbxVersicherungKfz', 'chbxVersicherungGesetzlich', 'chbxVersicherungAltersvorsorge', 'chbxVersicherungPrivat'].concat(EINNAHMEN),
      knoepfe: ['rbtnEinkommen', 'rbtnEinkommenFreiberuflich', 'rbtnAufwandEhrenamtlich', 'rbtnAusgabeFahrt', 'rbtnAusgabe', 'rbtnKind', 'rbtnUnterhaltszahlung', 'rbtnFahrkostenZuschuss'] },
    { id: 'VM-2026-10', antrag: 'ggeld', vordruck: 'VM', name: 'Anlage VM', stand: '10/2026', q: 'baVM', abgerufen: '03.12.2026', anzahl: 196, hash: '6fd0b9354dcf5',
      sicher: ['txtfPersonVorname', 'txtfPersonNachname', 'datePersonGebDatum'],
      akte: ['txtfBGNr'].concat([1, 2, 3, 4, 5, 6].reduce(function (l, i) { return l.concat(['txtfKfZNameZ' + i, 'txtfKfZModellZ' + i, 'numfKfZWertZ' + i, 'dateKfZBaujahrZ' + i, 'numfKfZKmStandZ' + i]); }, [])).concat([[7, 'txtfBargeldName', 'numfBargeldGesamt'], [10, 'txtfKontoName', 'txtfKontoNr', 'numfKontoStand'], [8, 'txtfSparEinlageName', 'txtfSparEinlageKontoNr', 'numfSparEinlageStand'], [5, 'txtfSparBriefName', 'txtfSparBriefKontoNr', 'numfSparBriefWert'], // Tabellen wie Akte.BESITZLISTE
        [5, 'txtfBausparName', 'txtfBausparKonto', 'numfBausparStand'], [5, 'txtfAltersvorsorgeName', 'txtfAltersvorsorgeVermoegenArt', 'numfAltersvorsorgeWert'], [4, 'txtfVersicherungName', 'txtfVersicherungArt', 'numfVersicherungWert'], [3, 'txtfVermoegenName', 'txtfVermoegenArt', 'numfVermoegenWert']].reduce(function (l, t) { for (var i = 1; i <= t[0]; i++) t.slice(1).forEach(function (f) { l.push(f + 'Z' + i); }); return l; }, [])), kreuze: [],
      knoepfe: ['rbtnBGImmobBewohnt', 'rbtnBGImmobWeitere', 'rbtnBGGrund', 'rbtnBGKfZ', 'rbtnSchenkung', 'rbtnBargeld', 'rbtnKonto', 'rbtnSparEinlagen', 'rbtnSparBrief', 'rbtnBauspar', 'rbtnAltersvorsorge',
        'rbtnVersicherung', 'rbtnVermoegen', 'rbtnSelbstaendig'] },
    { id: 'KI-2026-10', antrag: 'ggeld', vordruck: 'KI', name: 'Anlage KI', stand: '10/2026', q: 'baKI', abgerufen: '25.12.2026', anzahl: 63, hash: 'f53246e0912ce',
      sicher: ['txtfPersonVorname', 'txtfPersonNachname', 'datePersonGebDatum'],
      akte: ['txtfBGNr', 'txtfKindVorname', 'txtfKindNachname', 'dateKindGebDatum', 'txtfKindGebName', 'txtfKindGebOrt', 'txtfKindGebLand', 'txtfKindStaatsangehoerigkeit', 'txtfKV'],
      kreuze: ['chbxBeziehungAdoptiv', 'chbxBeziehungPartner', 'chbxBeziehungBruder', 'chbxBeziehungSonstiges'],
      knoepfe: ['rbtnKindVormund', 'rbtnAufenthalt', 'rbtnAsylbLG', 'rbtnKostenUebernahme', 'rbtnBGElternAusserhalb', 'rbtnElternHaushalt', 'rbtnSchueler', 'rbtnMEB', 'rbtnBB', 'rbtnStationaer', 'rbtnBUEG',
        'rbtnAnspruchDritte', 'rbtnSchadenDritte', 'rbtnKVPV', 'rbtnPKV'] },
    { id: 'WEP-2026-10', antrag: 'ggeld', vordruck: 'WEP', name: 'Anlage WEP', stand: '10/2026', q: 'baWEP', abgerufen: '25.12.2026', anzahl: 104, hash: 'd2b38d6a8e476',
      sicher: ['txtfPersonVorname', 'txtfPersonNachname', 'datePersonGebDatum'],
      akte: ['txtfBGNr', 'txtfBGVorname', 'txtfBGNachname', 'dateBGGebDatum', 'txtfBGGebName', 'txtfBGGebOrt', 'txtfBGGebLand', 'txtfBGStaatsangehoerigkeit', 'dateGetrennt', 'txtfKV'],
      kreuze: ['chbxAdoptiv', 'chbxEhegatte', 'chbxPartner', 'chbxFamStandLedig', 'chbxFamStandVerheiratet', 'chbxFamStandVerwitwet', 'chbxFamStandEingetragen', 'chbxFamStandGetrennt', 'chbxFamStandGeschieden', 'chbxFamStandAufgehoben'],
      knoepfe: ['rbtnBGBetreuer', 'rbtnAufenthalt', 'rbtnAsylbLG', 'rbtnKostenUebernahme', 'rbtnErwerbsfaehig', 'rbtnSchwanger', 'rbtnElternHaushalt', 'rbtnBGElternAusserhalb', 'rbtnSchueler', 'rbtnLeistungAndere',
        'rbtnMEB', 'rbtnMEBBehinderung', 'rbtnBehinderung', 'rbtnLeistungTeilhabe', 'rbtnBB', 'rbtnStationaer', 'rbtnBUEG', 'rbtnAngestellt', 'rbtnLohnanspruch', 'rbtnSelbstaendig', 'rbtnEntgeltersatz', 'rbtnWehrdienst', 'rbtnPflege',
        'rbtnAnspruchDritte', 'rbtnSchadenDritte', 'rbtnKVPV', 'rbtnPKV'] }
  ].concat(anlagen());
  // Weiterbewilligung und Anlagen (Werte: src/akte-anlagen.js; Feldhilfen gelesen und am Seitenbild geprüft 25.12.2026). url statt q: SoLo verlinkt sie noch nirgends
  function anlagen() {
    var kopf = ['txtfPersonVorname', 'txtfPersonNachname', 'datePersonGebDatum'];
    var z = function (felder, von, n) { var l = []; for (var i = von; i < von + n; i++) felder.forEach(function (f) { l.push(f + 'Z' + i); }); return l; };
    var aussen = function (f, geb) { return ['Vorname', 'Nachname', 'GebName', 'Str', 'HausNr', 'Plz', 'Ort', 'Land'].map(function (x) { return 'txtf' + f + x; }).concat(geb, 'txtarea' + f + 'Anschrift'); };
    var vertr = ['Name', 'Str', 'HausNr', 'Plz', 'Ort'].map(function (x) { return 'txtfVertretung' + x; }), durch = ['chbxVertretungRechtsanwalt', 'chbxVertretungBetreuer', 'chbxVertretungSonstigeStelle'];
    var fa = function (v, name, datei, anzahl, hash, akte, kreuze, knoepfe) { return { id: v + '-2026-10', antrag: 'ggeld', vordruck: v, name: name, stand: '10/2026', url: 'https://www.arbeitsagentur.de/datei/' + datei + '.pdf', abgerufen: '25.12.2026', anzahl: anzahl, hash: hash, sicher: kopf, akte: ['txtfBGNr'].concat(akte), kreuze: kreuze, knoepfe: knoepfe }; };
    return [
      fa('WBA', 'Weiterbewilligungsantrag WBA', 'weiterbewilligung-sgb2_ba042699', 135, 'f9e019513403e',
        ['txtfWBAZeitraum'].concat(ANSCHRIFT, z(['txtfWohnenVorname', 'txtfWohnenName', 'dateWohnenGeb', 'txtfWohnenVerwandt'], 1, 7), ['numfBedarfGrundmiete', 'numfBedarfNebenkosten', 'numfBedarfHeizkosten', 'numfBedarfSonstiges', 'numfBedarfPauschalmiete'],
          z(['txtfEinkName', 'txtfEinkAG', 'numfEinkEuro'], 1, 4), z(['txtfAusgabenName', 'txtfAusgabenArt', 'numfAusgabenEuro', 'dateAusgabenAenderung'], 1, 4), z(['txtfAufwandName', 'txtfAufwandArt', 'dateAufwandZahlung'], 1, 2),
          z(['txtfEKSozialName', 'txtfEKSozialArt', 'txtfEKSozialStelle', 'numfEKSozialEuro'], 2, 4), ['txtfBGEinkommenAndere', 'txtfAenderungSonstiges'], z(['txtfAenderungName', 'txtfAenderungArt', 'dateAenderungTag'], 2, 4)),
        ['chbxBedarfGrundmiete', 'chbxBedarfNebenkosten', 'chbxBedarfHeizkosten', 'chbxBedarfSonstiges', 'chbxBedarfPauschalmiete', 'chbxEigentumZinsen', 'chbxEigentumNebenkosten', 'chbxEigentumHeizkosten',
          'chbxAenderungFamilie', 'chbxAenderungUmzug', 'chbxAenderungAuzug', 'chbxAenderungKV', 'chbxAenderungErwerb', 'chbxAenderungSonstiges'],
        ['rbtnWohnsituation', 'rbtnBedarfUnterkunft', 'rbtnMiete', 'rbtnEigentum', 'rbtnBGEinkommen', 'rbtnAusgaben', 'rbtnBGEinkommenFreiberuf', 'rbtnBGEinkommenEhrenamt', 'rbtnBGEinkommenSozial', 'rbtnBGEinkommenAndere',
          'rbtnBGAenderungAnspruch', 'rbtnBGAenderungUnfall', 'rbtnAenderungVergangen']),
      fa('UH3', 'Anlage UH3', 'anlageuh3_ba033050', 66, '1561125b6dd0b5',
        ['txtfUHBVorname', 'txtfUHBNachname', 'dateUHBGebDatum'].concat(aussen('Eltern', 'dateElternGebDatum'), aussen('Eltern2', 'dateEltern2GebDatum'), ['dateUHBVaterschaft', 'txtfUHBVerfahrenGericht', 'txtfUHBVerfahrenJugendamt', 'numfUHZahlung', 'numfUHZahlungVereinbart'], vertr,
          ['txtfSchuleName', 'txtfAusbildungsberuf', 'txtfSchuleEnde', 'txtfAusbildungBeginn']),
        ['chbxElternUnbekannt', 'chbxElternBekannt', 'chbxElternVerstorben', 'chbxEltern2Unbekannt', 'chbxEltern2Bekannt', 'chbxEltern2Verstorben', 'chbxVertretungJugendamt'].concat(durch),
        ['rbtnUHBElternVerheiratet', 'rbtnUHBVaterschaft', 'rbtnUHBVerfahren', 'rbtnWechselmodell', 'rbtnUH', 'rbtnUHVereinbarung', 'rbtnUHVS', 'rbtnUHVSBeantragt', 'rbtnUHVSEingestellt', 'rbtnVertretung', 'rbtnBerufsausbildung', 'rbtnAusbildung']),
      fa('VE', 'Anlage VE', 'anlageve_ba033130', 15, '6df4c4b983dc0', ['txtfVerwandterVorname', 'txtfVerwandterNachname', 'dateVerwandterGebDatum', 'txtfEinstehensgemeinschaft'], [],
        ['rbtnPartner', 'rbtnGleicherHaushalt', 'rbtnGemeinsamesKind', 'rbtnAngehoeriger', 'rbtnVermoegen']),
      fa('HG', 'Anlage HG', 'anlagehg_ba032950', 22, '629894903563f', ['txtfDritteVorname', 'txtfDritteNachname', 'txtfBGVorname', 'txtfBGNachname', 'txtfVerwandschaftsverhaeltnis', 'txtfUnterstuetzterVorname', 'txtfUnterstuetzterNachname', 'numfUnterstuetzung',
        'txtfZahlungsrhythmus', 'numfUnterkunftKostenBeteiligung', 'numfUnterkunftKosten', 'numfUnterkunftGesamtzahlung'], [], ['rbtnUnterstuetzung', 'rbtnUnterkunftEigentuemer', 'rbtnUnterkunftKostenlos', 'rbtnBGUnterkunftKostenlos']),
      fa('UH1', 'Anlage UH1', 'anlageuh1_ba032990', 41, '15fdeca7e93bdd',
        ['txtfUHBVorname', 'txtfUHBNachname', 'dateUHBGebDatum', 'dateUHBVerheiratet', 'dateUHBGetrennt', 'dateUHBScheidungAntrag', 'dateUHBScheidung'].concat(aussen('UHBEhe', 'dataUHBEheGebDatum'), ['numfUHZahlung', 'numfUHZahlungVereinbart'], vertr),
        ['chbxUHBVerheiratet', 'chbxUHBScheidungAntrag', 'chbxUHBScheidung', 'chbxUHBEheVerstorben'].concat(durch), ['rbtnUH', 'rbtnUHVereinbarung', 'rbtnVertretung']),
      fa('SV', 'Anlage SV', 'anlagesv_ba033005', 14, 'f262e65404ad8', ['txtfBGVorname', 'txtfBGNachname', 'dateBGGebDatum'], [], ['rbtnPKV', 'rbtnSelbstaendig', 'rbtnBeihilfe', 'rbtnVersFrei', 'rbtnKVPVZuschuss']),
      // UH2 und BB: Feldhilfen gelesen und am Seitenbild geprüft 27.12.2026
      fa('UH2', 'Anlage UH2', 'anlageuh2_ba032995', 41, '1143f3980e5b53', ['txtfBGVorname', 'txtfBGNachname', 'dateBGGebDatum', 'dateBGEntbindung'].concat(aussen('Kindsvater', 'dateKindsvaterGebDatum'), ['dateVaterschaft', 'numfUHBarunterhalt'], vertr),
        ['chbxKindsvaterUnbekannt', 'chbxKindsvaterBekannt', 'chbxKindsvaterVerstorben', 'chbxUHBarunterhalt', 'chbxUHAusstattung', 'chbxUHBekleidung', 'chbxVertretungJugendamt'].concat(durch), ['rbtnVaterschaft', 'rbtnUH', 'rbtnVertretung']),
      fa('BB', 'Anlage BB', 'anlagebb_ba032985', 25, '1a1c6b402922c2', ['txtfBGVorname', 'txtfBGNachname', 'dateBGGebDatum', 'txtAreaBGBedarf', 'dateBedarfEinmalig', 'dateBedarfMonatlich', 'dateBedarfVierteljaehrlich', 'dateBedarfHalbjaehrlich', 'txtfBedarfZahlungsrhythmus', 'txtAreaBedarfGrund', 'txtfBedarfHoehe', 'txtfBedarfVorschussHoehe'],
        ['chbxBedarfEinmalig', 'chbxBedarfMonatlich', 'chbxBedarfVierteljaehrlich', 'chbxBedarfHalbjaehrlich', 'chbxBedarfZahlungsrhythmus'], ['rbtnBedarfHoeheFest', 'rbtnBedarfVorschuss'])
    ];
  }
  // privat (Entscheidung David 25.12.2026): Konto, Steuer-ID, Rentenversicherungsnummer, Geschlecht; nur mit aus: 'privat' (Akte.privatEintraege, wird nie gespeichert)
  var PRIVAT = { HA: ['txtfKonto', 'txtfKontoIBAN', 'numfStIDNr', 'txtfRVNr', 'chbxRVNrVorhanden', 'chbxMaennlich', 'chbxWeiblich', 'chbxDivers', 'chbxKeineAngabe'],
    WEP: ['numfStIDNr', 'txtfBGRVNr', 'chbxBGRVVorhanden', 'chbxBGMaennlich', 'chbxBGWeiblich', 'chbxBGDivers', 'chbxBGKeine'],
    KI: ['numfStIDNr', 'txtfKindRVNr', 'chbxKindRVVorhanden', 'chbxKindMaennlich', 'chbxKindWeiblich', 'chbxKindDivers', 'chbxKindKeine'] };
  // akte, kreuze (Entscheidung David 25.12.2026): Felder, die SoLo nur mit einer Antwort aus der Haushaltsakte beschreibt (src/akte.js, Eintrag mit
  // aus: 'akte'). Dort meint jede Frage genau das Formularfeld. Aus dem Check kommt weiterhin nur, was in „sicher“ steht. Kreuze setzt SoLo nur,
  // es entfernt keine. knoepfe: Ja/Nein-Knöpfe, auch nur mit eigener Antwort. Ihre Werte beginnen in allen sechs Vordrucken mit „ja“ bzw. „nein“
  // (ausgelesen am 25.12.2026 aus den amtlichen PDFs); passt das nicht genau einmal, trägt SoLo nichts ein. Frage im PDF je Feld gelesen.
  // Hinweis unter einem Feld in der Kontrollansicht (Vordruck:Feld → [Deutsch, Einfach]). Feldhilfe im PDF: HA Nr. 14 „Telefon der
  // antragstellenden Person (freiwillige Angabe für Rückfragen)“; KDU Nr. 5–8 „Straße/Hausnummer/Postleitzahl/Ort der Unterkunft“.
  var HINWEIS = {
    'HA:txtfPersonTel': ['Freiwillige Angabe. Du kannst das Feld leer lassen.', 'Das musst du nicht angeben. Du kannst das Feld leer machen.'],
    'KDU:txtfPersonStr': ['Gemeint ist die Adresse der Wohnung, für die du Kosten angibst. Ist das eine andere Adresse, ändere die vier Felder.', 'Hier ist die Adresse von der Wohnung gemeint. Ist das eine andere Adresse? Dann ändere sie.']
  };
  // Vor- und Nachname trägt SoLo nur ein, wenn die Trennung eindeutig ist: „Nachname, Vorname“ oder genau zwei Wörter.
  // Sonst (z. B. „Ana García López“, „Anna von der Heide“) wäre die Aufteilung geraten: Die Person trägt den Namen selbst ein.
  function nameEindeutig(name) {
    var t = String(name || '').trim().replace(/\s+/g, ' ');
    if (!t) return false;
    if (t.indexOf(',') >= 0) return /^[^,]+,[^,]+$/.test(t);
    return t.split(' ').length === 2;
  }
  var GESCHUETZT = { kiz: true }; // Anträge, deren amtliche PDFs SoLo nicht beschreiben kann (verschlüsselt)

  // ---------- Fingerabdruck ----------
  // Prüfwert über die sortierten Zeilen „Name<TAB>Art“ (cyrb53, 53 Bit, als Hex). Kein Schutz gegen Fälschung, nur Wiedererkennung.
  function cyrb53(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) { var ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }
  function fingerabdruck(felder) {
    var z = (felder || []).map(function (f) { return f.name + '\t' + f.art; }).sort();
    return { anzahl: z.length, hash: cyrb53(z.join('\n')) };
  }
  function erkennen(felder) {
    var fa = fingerabdruck(felder);
    return FASSUNGEN.filter(function (x) { return x.anzahl === fa.anzahl && x.hash === fa.hash; })[0] || null;
  }

  // ---------- PDF lesen und füllen (L = pdf-lib) ----------
  function art(f, L) {
    if (f instanceof L.PDFTextField) return 'T';
    if (f instanceof L.PDFCheckBox) return 'C';
    if (f instanceof L.PDFRadioGroup) return 'R';
    if (f instanceof L.PDFDropdown) return 'D';
    if (f instanceof L.PDFOptionList) return 'O';
    if (f instanceof L.PDFButton) return 'B';
    if (f instanceof L.PDFSignature) return 'S';
    return '?';
  }
  function kopie(bytes) { return new Uint8Array(bytes).slice(); } // nie das Original an pdf-lib geben
  function laden(L, bytes) {
    return Promise.resolve().then(function () { return L.PDFDocument.load(kopie(bytes), { updateMetadata: false }); });
  }
  function felderVon(form, L) {
    return form.getFields().map(function (f) {
      var a = art(f, L), x = { name: f.getName(), art: a };
      if (a === 'T') { x.wert = f.getText() || ''; x.maxLen = f.getMaxLength() || 0; }
      x.voll = a === 'T' ? !!x.wert : a === 'C' ? f.isChecked() : a === 'R' ? !!f.getSelected() : false; // schon benutzt? (src/antragsweg-app.js nimmt nur leere Vordrucke)
      return x;
    });
  }
  // → { felder: [{ name, art, wert?, maxLen? }] } oder { fehler: 'verschluesselt' | 'kaputt' | 'keinFormular' }
  function lesen(L, bytes) {
    return laden(L, bytes).then(function (doc) {
      var fl;
      try { fl = felderVon(doc.getForm(), L); } catch (e) { return { fehler: 'kaputt' }; }
      return fl.length ? { felder: fl } : { fehler: 'keinFormular' };
    }, function (e) {
      return { fehler: (L.EncryptedPDFError && e instanceof L.EncryptedPDFError) || /encrypt/i.test(String(e && e.message)) ? 'verschluesselt' : 'kaputt' };
    });
  }
  // Prüfung je Feldart: nur Werte in der Form, die das Feld verlangt (sonst nicht eintragen)
  function gueltig(feld, wert) {
    var v = String(wert == null ? '' : wert).trim();
    if (!v) return false;
    if (feld === 'dateBedarfEinmalig') return /^(0[1-9]|1[0-2])\.\d{4}$/.test(v); if (/^dateBedarf/.test(feld)) return /^\d{2}\.\d{2}$/.test(v); // BB Nr. 9: MM.JJJJ bzw. TT.MM
    if (/^dateKfZBaujahr/.test(feld)) return /^(19|20)\d{2}$/.test(v); // Feldhilfe: JJJJ
    if (/^numfKontoStand/.test(feld)) v = v.replace(/^-/, ''); // Konto im Minus
    if (/^dat[ea](?=[A-Z])/.test(feld)) /* FALLE: UH1 Nr. 11 heißt im PDF „data…“ */ return /^\d{2}\.\d{2}\.\d{4}$/.test(v);
    if (/StIDNr$/.test(feld)) return /^\d{11}$/.test(v);
    if (/^numf/.test(feld)) return /^(\d{1,3}(\.\d{3})*|\d+)(,\d{1,2})?$/.test(v);
    if (/Plz$/.test(feld)) return /^\d{5}$/.test(v);
    return v.length <= (/^txtarea|^txtArea|^txtfEinstehensgemeinschaft$/.test(feld) ? 2000 : 200); // mehrzeilige Felder: Platz prüft passt()
  }
  // Vorschläge für eine erkannte Fassung: [{ feld, w, wert, alt, vorschlag }] in der Reihenfolge von fassung.sicher.
  // alt = Wert, der schon im PDF steht. Steht dort schon etwas anderes, bleibt es (wert = alt) und SoLo zeigt den Vorschlag nur an.
  function vorschlag(fassung, felder, s, p) {
    var Au = A(); if (!Au || !fassung) return [];
    var w = Au.werte(s, p), quelle = {};
    var nameOk = nameEindeutig((p || {}).name);
    KOPF.forEach(function (k) { if (w[k.w]) quelle[k.pdf] = { w: k.w, wert: w[k.w] }; });
    Au.pdfFelder(fassung.antrag, s, p).forEach(function (x) { if (x.vordruck === fassung.vordruck) quelle[x.feld] = { w: x.w, wert: x.wert }; });
    if (!nameOk) Object.keys(quelle).forEach(function (k) { if (/^(vorname|nachname|famname)$/.test(quelle[k].w)) delete quelle[k]; });
    var aus = [];
    fassung.sicher.forEach(function (feld) {
      var q = quelle[feld], f = (felder || []).filter(function (x) { return x.name === feld && x.art === 'T'; })[0];
      if (!q || !f || !gueltig(feld, q.wert)) return;
      var alt = String(f.wert || '').trim();
      aus.push({ feld: feld, w: q.w, vorschlag: q.wert, alt: alt, wert: alt && alt !== q.wert ? alt : q.wert, hinweis: HINWEIS[fassung.vordruck + ':' + feld] || null });
    });
    return aus;
  }
  function fehler(code, feld) { var e = new Error(code + (feld ? ': ' + feld : '')); e.code = code; e.feld = feld || ''; return e; }
  // Passt der Text sichtbar ins Feld? Nur Felder mit fester Schriftgröße (die BA-Vordrucke haben keine Höchstlänge, zu lange Texte würden abgeschnitten)
  function passt(f, v, font) {
    var da = f.acroField.getDefaultAppearance && f.acroField.getDefaultAppearance(), m = /([\d.]+)\s+Tf/.exec(da || ''), g = m ? +m[1] : 0, w = f.acroField.getWidgets()[0];
    if (!g || !w) return true;
    var b = w.getRectangle().width - 2; if (!f.isMultiline()) return font.widthOfTextAtSize(v, g) <= b;
    var zeilen = 1, z = '', ok = true; // mehrzeilig: Umbruch an Wortgrenzen wie pdf-lib (Zeilenhöhe 1,2-fach), etwas Rand
    v.split(' ').forEach(function (x) { if (font.widthOfTextAtSize(x, g) > b - 4) ok = false; if (z && font.widthOfTextAtSize(z + ' ' + x, g) > b - 4) { zeilen++; z = x; } else z = z ? z + ' ' + x : x; });
    return ok && zeilen * font.heightAtSize(g) * 1.2 <= w.getRectangle().height - 2;
  }
  // Neue Datei mit den Einträgen [{ feld, wert }] (aus der Kontrollansicht). Prüft die Fassung erneut; schreibt nur Felder aus
  // fassung.sicher, nur Textfelder; leerer Wert = Feld leeren. opt: { fontkit, schrift } für Zeichen, die Helvetica nicht kennt.
  function fuellen(L, bytes, fassungId, eintraege, opt) {
    opt = opt || {};
    var fa = FASSUNGEN.filter(function (x) { return x.id === fassungId; })[0];
    if (!fa) return Promise.reject(fehler('fassung'));
    return laden(L, bytes).then(function (doc) {
      var form = doc.getForm(), bek = erkennen(felderVon(form, L));
      if (!bek || bek.id !== fa.id) throw fehler('fassung');
      var neu = [], kreuze = [], wahl = [];
      (eintraege || []).forEach(function (e) {
        var ausAkte = e.aus === 'akte', ausPrivat = e.aus === 'privat' && (PRIVAT[fa.vordruck] || []).indexOf(e.feld) >= 0;
        if (e.kreuz) {
          if (!ausPrivat && (!ausAkte || (fa.kreuze || []).indexOf(e.feld) < 0)) throw fehler('nichtErlaubt', e.feld);
          var k = form.getField(e.feld);
          if (!(k instanceof L.PDFCheckBox)) throw fehler('nichtErlaubt', e.feld);
          if (!k.isChecked()) kreuze.push(k);
          return;
        }
        if (typeof e.ja === 'boolean') {
          if (!ausAkte || (fa.knoepfe || []).indexOf(e.feld) < 0) throw fehler('nichtErlaubt', e.feld);
          var g = form.getField(e.feld);
          if (!(g instanceof L.PDFRadioGroup)) throw fehler('nichtErlaubt', e.feld);
          var opt1 = g.getOptions().filter(function (o) { return (e.ja ? /^ja\b/i : /^nein\b/i).test(o); });
          if (opt1.length !== 1) throw fehler('knopf', e.feld);
          if (g.getSelected() !== opt1[0]) wahl.push([g, opt1[0]]);
          return;
        }
        if (fa.sicher.indexOf(e.feld) < 0 && !ausPrivat && !(ausAkte && (fa.akte || []).indexOf(e.feld) >= 0)) throw fehler('nichtErlaubt', e.feld);
        if (ausAkte && !gueltig(e.feld, e.wert)) throw fehler('ungueltig', e.feld);
        var f = form.getField(e.feld);
        if (!(f instanceof L.PDFTextField)) throw fehler('nichtErlaubt', e.feld);
        var v = String(e.wert == null ? '' : e.wert).replace(/[\r\n\t]+/g, ' ').trim();
        if (v === (f.getText() || '')) return;
        var ml = f.getMaxLength();
        if (ml && v.length > ml) throw fehler('zuLang', e.feld);
        neu.push([f, v]);
      });
      // Einträge aus der Haushaltsakte nur in ein leeres Formular (Prüfer-Funde 25.12.2026): In einer schon benutzten Datei blieben sonst Angaben einer
      // anderen Person stehen, oder von Hand Eingetragenes ginge still verloren.
      if ((eintraege || []).some(function (e) { return e.aus === 'akte'; }) && form.getFields().some(function (f) {
        return f instanceof L.PDFTextField ? !!f.getText() : f instanceof L.PDFCheckBox ? f.isChecked() : f instanceof L.PDFRadioGroup ? !!f.getSelected() : false;
      })) throw fehler('nichtLeer');
      if (!neu.length && !kreuze.length && !wahl.length) return doc.save({ updateFieldAppearances: false });
      return doc.embedFont(L.StandardFonts.Helvetica).then(function (helv) {
        var ok = neu.every(function (x) { try { helv.encodeText(x[1]); return true; } catch (e) { return false; } });
        if (ok) return helv;
        if (!opt.schrift || !opt.fontkit) throw fehler('zeichen');
        doc.registerFontkit(opt.fontkit);
        return doc.embedFont(opt.schrift, { subset: false }); // subset: true zeichnet Formularfelder lückenhaft (pdf-lib 1.17, geprüft 03.12.2026)
      }).then(function (font) {
        neu.forEach(function (x) { if (x[1] && !passt(x[0], x[1], font)) throw fehler('zuLang', x[0].getName()); });
        neu.forEach(function (x) { if (x[1]) x[0].setText(x[1]); else x[0].setText(undefined); });
        kreuze.forEach(function (k) { k.check(); });
        wahl.forEach(function (w) { w[0].select(w[1]); });
        form.updateFieldAppearances(font);
        return doc.save({ updateFieldAppearances: false });
      });
    });
  }

  // Nach dem Festschreiben zeigen Seiten noch auf gelöschte Felder (pdf-lib 1.17): tote Verweise entfernen, sonst melden Prüfprogramme Fehler
  function aufraeumen(doc) {
    doc.getPages().forEach(function (pg) {
      var an = pg.node.Annots(); if (!an) return;
      for (var i = an.size() - 1; i >= 0; i--) { var o = doc.context.lookup(an.get(i)); if (!o || !o.entries || o.entries().some(function (e) { return String(e[0]) === '/Subtype' && String(e[1]) === '/Widget'; })) an.remove(i); }
    });
  }
  // Alle ausgefüllten Formulare als eine Druckdatei: Felder werden zu festem Text (die einzelnen Dateien bleiben ausfüllbar)
  function zusammen(L, dateien) {
    return L.PDFDocument.create().then(function (ziel) {
      return dateien.reduce(function (vor, b) { return vor.then(function () {
        return laden(L, b).then(function (doc) { doc.getForm().flatten({ updateFieldAppearances: false }); aufraeumen(doc); return ziel.copyPages(doc, doc.getPageIndices()); }).then(function (s) { s.forEach(function (x) { ziel.addPage(x); }); });
      }); }, Promise.resolve()).then(function () { return ziel.save(); });
    });
  }

  // =====================================================================
  // Oberfläche: Karte in der Ausfüllhilfe (src/ausfuellhilfe.js antragRender) → PDF öffnen → Kontrollansicht → neue Datei
  // =====================================================================
  var UI = {
    h: ['PDF-Formular direkt ausfüllen', 'PDF-Formular ausfüllen lassen'],
    text: ['Lade das Formular selbst von der Seite der Bundesagentur für Arbeit (Link oben) und öffne es hier. SoLo trägt nur wenige Angaben aus „Meine Angaben“ ein: Name, Geburtsdatum, Anschrift und Telefon. Alles andere füllst du selbst aus: Beträge, Kreuze, Datum und Unterschrift.',
      'Lade das Formular selbst von der Seite der Arbeitsagentur (Link oben). Öffne es hier. SoLo schreibt nur wenig hinein: Name, Geburtstag, Adresse und Telefon. Alles andere schreibst du selbst: Beträge, Kreuze, Datum und Unterschrift.'],
    privat: ['Dein Original bleibt unverändert. SoLo speichert eine neue Datei. Nichts verlässt dein Gerät.', 'Dein Formular bleibt, wie es ist. SoLo macht eine neue Datei. Alles bleibt auf deinem Handy.'],
    oeffnen: ['PDF-Formular öffnen', 'PDF öffnen'],
    liest: ['PDF wird gelesen …', 'SoLo liest das PDF …'],
    unbekannt: ['Diese Fassung des Formulars kennt SoLo nicht. SoLo trägt deshalb nichts ein. Nutze die Kopier-Knöpfe unten.', 'SoLo kennt dieses Formular nicht. Darum schreibt SoLo nichts hinein. Nimm die Knöpfe zum Kopieren weiter unten.'],
    bekannt: ['SoLo kennt diese Formulare', 'Diese Formulare kennt SoLo'],
    verschluesselt: ['Dieses PDF ist geschützt. SoLo kann es nicht ausfüllen. Nutze die Kopier-Knöpfe unten.', 'Dieses PDF ist gesperrt. SoLo kann nichts hineinschreiben. Nimm die Knöpfe zum Kopieren weiter unten.'],
    kaputt: ['SoLo konnte das PDF nicht lesen. Lade es noch einmal von der Amtsseite.', 'SoLo kann das PDF nicht lesen. Lade es noch einmal von der Seite vom Amt.'],
    keinFormular: ['Dieses PDF hat keine Felder zum Ausfüllen.', 'In diesem PDF kann man nichts eintragen.'],
    anderer: ['Dieses Formular gehört zu einem anderen Antrag.', 'Dieses Formular ist für einen anderen Antrag.'],
    leer: ['SoLo hat für dieses Formular noch keine Angaben. Trage zuerst unter „Meine Angaben“ Name, Geburtsdatum und Anschrift ein.', 'SoLo hat noch keine Angaben für dieses Formular. Schreib zuerst deinen Namen, deinen Geburtstag und deine Adresse bei „Meine Angaben“ auf.'],
    kontrolle: ['Kontrolle: Das trägt SoLo ein', 'Prüfen: Das schreibt SoLo hinein'],
    erkannt: ['Erkannt', 'Erkannt'],
    pruefen: ['Bitte alle Felder prüfen, du unterschreibst den Antrag.', 'Bitte alle Felder prüfen. Du unterschreibst den Antrag.'],
    aendern: ['Du kannst jeden Wert ändern oder löschen. Alle anderen Felder ändert SoLo nicht: die füllst du selbst aus. Das Formular ist danach noch nicht fertig.', 'Du kannst jeden Wert ändern oder löschen. Die anderen Felder füllst du selbst aus. Das Formular ist danach noch nicht fertig.'],
    stand: ['Im PDF stand schon etwas. SoLo lässt es so. Aus deinem Check', 'Im PDF stand schon etwas. SoLo lässt es so. Aus deinem Check'],
    feld: ['Feld im PDF', 'Feld im PDF'],
    teilen: ['Als neue Datei teilen oder speichern', 'Neue Datei teilen oder speichern'],
    download: ['Neue Datei im Ordner „Downloads“ speichern', 'Neue Datei in „Downloads“ speichern'],
    abbrechen: ['Abbrechen', 'Abbrechen'],
    zuLang: ['Dieser Wert ist zu lang für das Feld', 'Dieser Wert passt nicht ins Feld'],
    zeichen: ['Ein Wert enthält Zeichen, die SoLo nicht ins PDF schreiben kann. Bitte ändere ihn oder trage ihn selbst ein.', 'Ein Wert hat Zeichen, die SoLo nicht ins PDF schreiben kann. Ändere ihn oder schreib ihn selbst hinein.'],
    fehler: ['Das PDF konnte nicht erstellt werden.', 'Das PDF hat nicht geklappt.'],
    kiz: ['Die PDF-Formulare der Familienkasse sind geschützt. SoLo kann sie nicht direkt ausfüllen. Nutze die Kopier-Knöpfe unten oder den Online-Antrag.', 'Die PDF-Formulare der Familienkasse sind gesperrt. SoLo kann nichts hineinschreiben. Nimm die Knöpfe zum Kopieren oder den Antrag im Internet.']
  };
  var c = null;
  function einf() { return !!(c && c.einfach && c.einfach()); }
  function ui(k) { var x = UI[k]; if (c && c.text) return c.text('afh.pdf.' + k, x); return einf() && x[1] ? x[1] : x[0]; } // c.text: Übersetzung (src/lang/ausfuellhilfe/)
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function label(w) { if (c && c.label) return c.label(w); var Au = A(), x = Au && Au.WERTE[w]; return x ? (einf() && x[0][1] ? x[0][1] : x[0][0]) : w; }
  function einheit(w) { var Au = A(), x = Au && Au.WERTE[w]; return x && x[2] ? ' ' + x[2] : ''; }
  function neuerName(name) { var b = String(name || 'Formular').replace(/\.pdf$/i, '').replace(/[^A-Za-z0-9ÄÖÜäöüß._-]+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 60) || 'Formular'; return b + '-ausgefuellt.pdf'; }
  function bekanntListe() { return FASSUNGEN.map(function (f) { return f.name + ' (' + f.stand + ')'; }).join(', '); }

  // Karte für den Antrag id in box. ctx (aus der Ausfüllhilfe): { einfach, state, person, started, pdf: { lib, schrift, ausgeben, download } }
  function karte(box, id, ctx) {
    c = ctx;
    if (!c || !c.pdf) return null;
    if (GESCHUETZT[id]) { var g = el('div', 'card afh-pdf'); g.setAttribute('data-afh-pdf', id); g.appendChild(el('h3', '', ui('h'))); g.appendChild(el('p', 'small', ui('kiz'))); box.appendChild(g); return g; }
    if (!FASSUNGEN.some(function (f) { return f.antrag === id; })) return null;
    var k = el('div', 'card afh-pdf'); k.setAttribute('data-afh-pdf', id);
    k.appendChild(el('h3', '', ui('h')));
    k.appendChild(el('p', '', ui('text')));
    k.appendChild(el('p', 'small muted', ui('privat')));
    var inp = el('input'); inp.type = 'file'; inp.accept = 'application/pdf,.pdf'; inp.hidden = true; inp.tabIndex = -1; inp.setAttribute('data-afh-pdf-datei', '');
    var b = knopf('btn primary', ui('oeffnen'), function () { inp.value = ''; inp.click(); }); b.setAttribute('data-afh-pdf-oeffnen', '');
    var msg = el('p', 'small afh-pdf-msg'); msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
    var ziel = el('div', 'afh-pdf-kontrolle');
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var gilt = marke(), r = new FileReader();
      r.onload = function () { if (gilt()) verarbeiten(new Uint8Array(r.result), f.name, id, msg, ziel); };
      r.onerror = function () { if (gilt()) msg.textContent = ui('kaputt'); };
      r.readAsArrayBuffer(f);
    });
    var bp = el('p', 'btns'); bp.appendChild(b); k.appendChild(bp); k.appendChild(inp); k.appendChild(msg); k.appendChild(ziel);
    var bek = el('details', 'mehr'); bek.appendChild(el('summary', '', ui('bekannt'))); bek.appendChild(el('p', 'small', bekanntListe())); k.appendChild(bek);
    box.appendChild(k);
    return k;
  }
  // Datei gelesen → Fassung erkennen → Kontrollansicht (auch für Tests aufrufbar)
  // Fall gewechselt, während das PDF gelesen oder gefüllt wird: Ergebnis verwerfen, nie Angaben des einen Falls im anderen zeigen oder teilen
  // (docs/ASYNC-WEGE.md; Marke = c.vorgang() beim Start). Neuere Datei gewinnt: laufNr.
  var laufNr = 0;
  function marke() { var ctx = c, v = vorgangId(), n = ++laufNr; return function () { return ctx === c && n === laufNr && v === vorgangId(); }; }
  function vorgangId() { try { return c && c.vorgang ? String(c.vorgang() || '') : ''; } catch (e) { return ''; } }
  function verarbeiten(bytes, name, id, msg, ziel) {
    var gilt = marke();
    ziel.textContent = ''; msg.textContent = ui('liest');
    var orig = new Uint8Array(bytes); // nur lesen; pdf-lib bekommt Kopien
    return c.pdf.lib().then(function (L) {
      return lesen(L, orig).then(function (r) {
        if (!gilt()) return null;
        if (r.fehler) { msg.textContent = ui(r.fehler); return null; }
        var fa = erkennen(r.felder);
        if (!fa) { msg.textContent = ui('unbekannt'); var p = el('p', 'small muted', ui('bekannt') + ': ' + bekanntListe()); ziel.appendChild(p); return null; }
        if (fa.antrag !== id) { msg.textContent = ui('anderer') + ' (' + fa.name + ')'; return null; }
        var s = c.started && !c.started() ? {} : (c.state ? c.state() : {});
        var vs = vorschlag(fa, r.felder, s, c.person ? c.person() : {});
        if (!vs.length) { msg.textContent = ui('leer'); return null; }
        msg.textContent = '';
        kontrolle(ziel, L, orig, name, fa, vs);
        return fa;
      });
    }, function () { if (gilt()) msg.textContent = ui('fehler'); return null; });
  }
  function kontrolle(ziel, L, orig, name, fa, vs) {
    ziel.textContent = '';
    var f = el('form', 'afh-pdf-form'); f.setAttribute('data-afh-pdf-fassung', fa.id); f.addEventListener('submit', function (e) { e.preventDefault(); });
    f.appendChild(el('h4', '', ui('kontrolle')));
    f.appendChild(el('p', 'small muted', ui('erkannt') + ': ' + fa.name + ', ' + fa.stand));
    f.appendChild(el('p', 'warn afh-pdf-pruefen', ui('pruefen')));
    f.appendChild(el('p', 'small', ui('aendern')));
    var felder = [];
    vs.forEach(function (v, i) {
      var z = el('div', 'field afh-pdf-zeile'); z.setAttribute('data-afh-pdf-feld', v.feld);
      var lid = 'afhPdf' + i, lb = el('label', '', label(v.w) + einheit(v.w)); lb.htmlFor = lid;
      var inp = el('input'); inp.type = 'text'; inp.id = lid; inp.value = v.wert; inp.setAttribute('autocomplete', 'off'); inp.setAttribute('dir', 'ltr');
      z.appendChild(lb); z.appendChild(inp);
      if (v.alt && v.alt !== v.vorschlag) z.appendChild(el('p', 'small muted', ui('stand') + ': ' + v.vorschlag));
      if (v.hinweis) z.appendChild(el('p', 'small afh-pdf-hinweis', c.text ? c.text('afh.pdf.hw.' + fa.vordruck + ':' + v.feld, v.hinweis) : einf() && v.hinweis[1] ? v.hinweis[1] : v.hinweis[0]));
      z.appendChild(el('p', 'small muted afh-pdf-name', ui('feld') + ': ' + v.feld));
      f.appendChild(z); felder.push([v.feld, inp]);
    });
    var msg = el('p', 'small afh-pdf-msg2'); msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
    var los = function (art) {
      msg.textContent = '';
      var gilt = marke();
      var eintraege = felder.map(function (x) { return { feld: x[0], wert: x[1].value }; });
      (c.pdf.schrift ? c.pdf.schrift().catch(function () { return null; }) : Promise.resolve(null)).then(function (sch) {
        return fuellen(L, orig, fa.id, eintraege, sch ? { schrift: sch.schrift, fontkit: sch.fontkit } : {});
      }).then(function (bytes) { if (gilt()) return c.pdf.ausgeben(bytes, neuerName(name), art, msg); return null; }, function (e) {
        if (!gilt()) return;
        if (e && e.code === 'zuLang') { var z = felder.filter(function (x) { return x[0] === e.feld; })[0]; msg.textContent = ui('zuLang') + (z ? ': ' + z[1].value : ''); if (z) z[1].focus(); }
        else msg.textContent = e && e.code === 'zeichen' ? ui('zeichen') : ui('fehler');
      });
    };
    var bt = el('p', 'btns');
    var tb = knopf('btn primary', ui('teilen'), function () { los('teilen'); }); tb.setAttribute('data-afh-pdf-teilen', ''); bt.appendChild(tb);
    if (c.pdf.download) { var db = knopf('btn ghost', ui('download'), function () { los('speichern'); }); db.setAttribute('data-afh-pdf-download', ''); bt.appendChild(db); }
    bt.appendChild(knopf('btn ghost', ui('abbrechen'), function () { ziel.textContent = ''; }));
    f.appendChild(bt); f.appendChild(msg);
    ziel.appendChild(f);
    var h = f.querySelector('h4'); if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: false }); } catch (e) { /* alte WebView */ } }
  }

  return { FASSUNGEN: FASSUNGEN, PRIVAT: PRIVAT, KOPF: KOPF, GESCHUETZT: GESCHUETZT, HINWEIS: HINWEIS, UI: UI, nameEindeutig: nameEindeutig, fingerabdruck: fingerabdruck, erkennen: erkennen, lesen: lesen,
    vorschlag: vorschlag, fuellen: fuellen, zusammen: zusammen, gueltig: gueltig, karte: karte, verarbeiten: verarbeiten, neuerName: neuerName };
})();
if (typeof module !== 'undefined') module.exports = PdfAusfuellen;
