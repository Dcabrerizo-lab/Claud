// Fragen-Tabelle Unterhaltsvorschuss: Texte und Speicherorte zu allem, was UvgAntrag.fehlende() nennt. Auftrag David 25.12.2026. Test: test/test-fragen-unterhaltsvorschuss.js
// Auswahl und Art jeder Frage kommen aus UvgAntrag.FRAGEN (nicht doppelt pflegen); hier stehen nur Wortlaut und Ablage. src/uvg-antrag.js muss vorher geladen sein.
// Bereiche: u = je Kind (p.uvg), ich = antragstellender Elternteil (a.uvg), elternteil = der andere Elternteil (a.uvg.eltern[<id>]). Dasselbe Kürzel kann in mehreren Bereichen vorkommen → text, wahl, lies und setz sehen in k.x.bereich nach.
// Der andere Elternteil wird nur über UvgAntrag.elternteilWaehlen zugeordnet. Platzhalter: {k} = Rufname des Kindes (sonst „dein Kind“), {d} = nach „von“, „bei“, „mit“ (sonst „deinem Kind“).
// Zusätze zur gemeinsamen Form: freiwillig = Fragen ohne Pflicht (Schlüssel wie in vonHand „offen:<k>“); allein = Antworten, die jede andere ausschließen; grund = Text bei einem Widerspruch an dieser Frage (gruende.widerspruch holt ihn dort).
var FragenUnterhaltsvorschuss = (function () {
  'use strict';
  /* global UvgAntrag, Akte, FragenGemeinsam, Gehoert, PersonenStand */
  var node = typeof require === 'function', M = function () { return typeof UvgAntrag !== 'undefined' ? UvgAntrag : node ? require('../uvg-antrag.js') : null; }, A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('../akte.js') : null; };
  var GE = function () { return typeof Gehoert !== 'undefined' ? Gehoert : node ? require('../gehoert.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, kopie = function (x) { return JSON.parse(JSON.stringify(x)); };
  var ART = { jn: 'jn', w: 'wahl', l: 'mehr', t: 'text', d: 'datum', da: 'datum', dz: 'datum', b: 'betrag' }, ALLEIN = /^(keine|weissnicht|unbekannt)$/;
  // Gemeinsame Fragen (Vorname, Geburtsdatum …) stehen in src/fragen/gemeinsam.js; hier nur, weil der andere Elternteil dieselben Kürzel hat
  var PERSON = { vor: 'Wie ist der Vorname?', nach: 'Wie ist der Familienname?', geb: 'Wann ist {k} geboren?', staat: 'Welche Staatsangehörigkeit hat {k}?' };
  function gem(id) { var G = typeof FragenGemeinsam !== 'undefined' ? FragenGemeinsam : null; return ((G || {}).fragen || {})[id] || null; }
  function mitUvg(a) { return (a.personen || []).filter(function (p, i) { return i && p.rolle === 'kind' && (p.uvg || {}).status === 'beantragen'; }); }
  function eltern(a) { var m = a.uvg = a.uvg || {}; return (m.eltern = m.eltern || {}); }
  function elternLesen(a) { return (a.uvg || {}).eltern || {}; } // legt nichts an
  function kindZu(a, id) { return mitUvg(a).filter(function (p) { return p.uvg.elternteil === id; })[0] || null; }
  function name(k) { if (k.x && k.x.bereich === 'elternteil') return txt((kindZu(k.a, k.x.elternteil) || {}).vor); return k.p ? txt(k.p.vor) : ''; }
  function setze(t, k) { var n = name(k); return String(t || '').replace(/\{k\}/g, n || 'dein Kind').replace(/\{d\}/g, n || 'deinem Kind').replace(/^d/, 'D'); }

  // ---------- Wortlaut: [Frage, Hilfe, abweichende Beschriftungen] ----------
  var LEBT = { mir: 'Bei mir', anderer: 'Beim anderen Elternteil', ausland: 'Zurzeit im Ausland (Schuljahr)', haft: 'In Haft', ausbildung: 'Woanders, wegen Ausbildung oder Studium', heim: 'In einem Heim oder einer Pflegestelle', person: 'Bei einer anderen Person' };
  var AUFENTHALT = { niederlassung: 'Niederlassungserlaubnis (unbefristet)', titel: 'Aufenthaltserlaubnis oder ein anderer Aufenthaltstitel', anders: 'Keins von beiden (zum Beispiel EU-Bürger oder laufendes Asylverfahren)' };
  var ANTRAGSTAND = { abgelehnt: 'Ja, der Antrag wurde abgelehnt', offen: 'Ja, es gibt noch keinen Bescheid', nein: 'Nein' }, WEISS = { ja: 'Ja', nein: 'Nein', weissnicht: 'Weiß ich nicht' };
  var SOZ = { sgb2: 'Bürgergeld oder Grundsicherungsgeld (vom Jobcenter)', sgb12: 'Sozialhilfe (vom Sozialamt)', keine: 'Keine davon' };
  var U = {
    eigen: ['Bist du Mutter oder Vater von {d}?', 'Auch, wenn du das Kind adoptiert hast.'],
    frueher: ['Hatte {k} früher einen anderen Familiennamen?', 'Wenn ja, trage ihn ein.'],
    aufenthalt: ['Welche Erlaubnis hat {k}, in Deutschland zu leben?', 'Das steht auf der Karte oder im Pass.', AUFENTHALT],
    lebt: ['Wo lebt {k} die meiste Zeit?', '', LEBT],
    lebtSeitAnderer: ['Seit wann lebt {k} beim anderen Elternteil?'], auslandVon: ['Wann hat das Schuljahr von {d} im Ausland begonnen?', 'Beginnt es erst noch, trage das geplante Datum ein.'], auslandBis: ['Bis wann geht das Schuljahr von {d} im Ausland?'],
    haftSeit: ['Seit wann ist {k} in Haft?'], heimBesuch: ['Besucht {k} dich regelmäßig an normalen Wochentagen?', 'Kommt das Kind nur am Wochenende, in den Ferien oder zu besonderen Anlässen, wähle Nein.'], personSeit: ['Seit wann lebt {k} bei dieser anderen Person?'],
    betreut: ['Kümmert sich der andere Elternteil auch um {k}?', 'Zum Beispiel an bestimmten Tagen in der Woche oder am Wochenende.'],
    ferien: ['Bei wem verbringt {k} die Ferien?'],
    geheim: ['Muss euer Wohnort vor dem anderen Elternteil geheim bleiben?', 'Zum Beispiel, weil er oder sie Gewalt oder eine Entführung angedroht hat, dir nachstellt oder schon gewalttätig war. Hast du Angst davor, wähle „Ja“ und sprich mit dem Jugendamt darüber.'],
    vertretung: ['Vertritt jemand {k} rechtlich, zum Beispiel das Jugendamt?', '', { beistand: ['Beistandschaft', 'Das Jugendamt hilft dir, zum Beispiel beim Unterhalt. Dein Sorgerecht bleibt.'], vormund: ['Vormundschaft', 'Jemand anderes hat die elterliche Sorge.'], pfleger: ['Amtspflegschaft', 'Das Jugendamt entscheidet in einem Teil der Dinge.'], anwalt: ['Anwältin oder Anwalt für den Unterhalt'], keine: ['Nein, niemand'] }],
    beistandUnterhalt: ['Kümmert sich die Beistandschaft um den Unterhalt für {k}?'],
    vtStelle: ['Welches Jugendamt vertritt {k}, und wer ist dort zuständig?'], vtAnwalt: ['Wie heißt die Anwältin oder der Anwalt von {d}?'],
    vtStr: ['Straße und Hausnummer dieser Vertretung?'], vtOrt: ['Postleitzahl und Ort dieser Vertretung?'], vtAz: ['Welches Aktenzeichen steht auf den Briefen dieser Vertretung?'], vtTel: ['Telefonnummer dieser Vertretung?'], vtMail: ['E-Mail-Adresse dieser Vertretung?'],
    sozial: ['Bekommt {k} zurzeit eine dieser Leistungen?', 'Auch, wenn {k} im Bescheid der Familie mit aufgeführt ist.', SOZ], sozialB: ['Hast du für {k} eine dieser Leistungen beantragt und noch keinen Bescheid?', '', SOZ],
    jobcenter: ['Welches Jobcenter ist zuständig?', 'Der Name steht oben im Bescheid.'], bg: ['Welche Nummer der Bedarfsgemeinschaft steht im Bescheid?', 'Sie heißt dort „BG-Nummer“.'], amt: ['Welches Sozialamt ist zuständig?', 'Der Name steht oben im Bescheid.'], amtAz: ['Welches Aktenzeichen hat das Sozialamt?'],
    kindergeld: ['Wird für {k} Kindergeld gezahlt?', 'Egal, an wen.'], kgAntrag: ['Wurde für {k} schon Kindergeld beantragt?', '', ANTRAGSTAND], kgAn: ['Wer bekommt das Kindergeld für {k}?', '', { mir: 'Ich', anderer: 'Der andere Elternteil', person: 'Eine andere Person' }], kgAusland: ['Bekommst du für {k} Kindergeld aus einem anderen Land?', 'Oder eine ähnliche Leistung für Kinder.'],
    verstorben: ['Ist der andere Elternteil oder ein Stiefelternteil von {d} gestorben?', 'Dazu zählt auch die eingetragene Lebenspartnerin oder der eingetragene Lebenspartner.'],
    waise: ['Bekommt {k} deshalb Geld, zum Beispiel eine Waisenrente?'], waiseAntrag: ['Hast du für {k} eine Waisenrente oder etwas Ähnliches beantragt?', '', ANTRAGSTAND], schaden: ['Hat {k} wegen des Todes Schadensersatz oder eine Abfindung bekommen?'],
    frueherUV: ['Hat {k} früher schon einmal Unterhaltsvorschuss bekommen?'], fuvAmt: ['Welches Jugendamt hat damals gezahlt?'], fuvBis: ['Bis wann hat {k} damals Unterhaltsvorschuss bekommen?', 'Monat und Jahr reichen.'],
    ehelich: ['Wurde {k} in einer Ehe geboren?', 'Das heißt: Die Mutter war bei der Geburt verheiratet.'],
    vaterschaft: ['Steht rechtlich fest, wer der Vater von {d} ist?', 'Zum Beispiel, weil er die Vaterschaft beim Jugendamt oder Standesamt anerkannt oder ein Gericht sie festgestellt hat.'],
    vaterAntrag: ['Hast du bei Gericht beantragt, dass die Vaterschaft festgestellt wird?', 'Das Jugendamt kann dich dazu beraten.'], vaterGericht: ['Welches Gericht soll die Vaterschaft feststellen?'],
    vaterVor: ['Wie heißt der leibliche Vater von {d} mit Vornamen?', 'Nur, wenn du es weißt und angeben möchtest.'], vaterNach: ['Wie heißt der leibliche Vater von {d} mit Familiennamen?', 'Nur, wenn du es weißt und angeben möchtest.'],
    titel: ['Gibt es ein amtliches Papier, das festlegt, wie viel Unterhalt {k} bekommen muss?', 'Zum Beispiel ein Urteil, ein Beschluss oder eine Urkunde vom Jugendamt. Man nennt das Unterhaltstitel.'], titelAntrag: ['Hast du schon beantragt, dass der Unterhalt für {k} festgelegt wird?', 'Zum Beispiel beim Familiengericht.'],
    vergleich: ['Hast du mit dem anderen Elternteil vereinbart, dass er für {k} keinen Unterhalt zahlen muss?', 'Gemeint ist ein Vergleich, vor Gericht oder ohne Gericht.'], vergleichArt: ['Wie habt ihr den Verzicht auf Unterhalt vereinbart?', '', { gericht: 'Vor Gericht', ausser: 'Ohne Gericht' }],
    titelOrt: ['Wo ist dieses Papier jetzt?', '', { mir: 'Bei mir', vormund: 'Beim Vormund', beistand: 'Bei der Beistandschaft im Jugendamt', pfleger: 'Bei der Amtspflegschaft im Jugendamt', anwalt: 'Bei der Anwältin oder dem Anwalt', vollzieher: 'Bei der Gerichtsvollzieherin oder dem Gerichtsvollzieher', jobcenter: 'Beim Jobcenter', sozialamt: 'Beim Sozialamt', gericht: 'Beim Vollstreckungsgericht', person: 'Bei einer anderen Person' }],
    tpVor: ['Wie heißt die Person, die das Papier hat, mit Vornamen?'], tpNach: ['Wie heißt die Person, die das Papier hat, mit Familiennamen?'], tpStr: ['In welcher Straße wohnt diese Person?', 'Mit Hausnummer.'], tpOrt: ['Postleitzahl und Ort dieser Person?'], tpZusatz: ['Gibt es noch etwas zur Anschrift dieser Person?', 'Zum Beispiel „bei Familie Muster“.'], tpAusland: ['Lebt diese Person im Ausland?'], tpLand: ['In welchem Land lebt diese Person?'],
    gezahlt: ['Hat der andere Elternteil schon einmal Unterhalt für {k} gezahlt?', 'Auch, wenn es nur einmal oder wenig war.'], voraus: ['Hat der andere Elternteil Unterhalt für mehr als einen Monat im Voraus gezahlt?'],
    vorausAm: ['Wann kam diese Vorauszahlung?'], vorausHoehe: ['Wie hoch war die Vorauszahlung insgesamt?'], vorausVon: ['Ab wann gilt die Vorauszahlung?', 'Zum Beispiel ab dem 01.01.2027.'], vorausBis: ['Bis wann gilt die Vorauszahlung?'],
    bemueht: ['Was hast du schon versucht, damit {k} Unterhalt bekommt?', 'Du kannst mehreres ankreuzen.', { mahnung: 'Den anderen Elternteil schriftlich aufgefordert', beratung: 'Mich beim Jugendamt zum Unterhalt beraten lassen', anzeige: 'Strafanzeige gestellt, weil kein Unterhalt gezahlt wird', suche: 'Nach dem Wohnort gesucht', andere: 'Etwas anderes', keine: 'Noch nichts' }], bemuehtWas: ['Was genau hast du versucht?', 'Auch, wenn du eine Anwältin oder einen Anwalt beauftragt hast.']
  };
  ['Wie viele Stunden ist {k} montags beim anderen Elternteil?', 'Wie viele Stunden ist {k} dienstags beim anderen Elternteil?', 'Wie viele Stunden ist {k} mittwochs beim anderen Elternteil?', 'Wie viele Stunden ist {k} donnerstags beim anderen Elternteil?', 'Wie viele Stunden ist {k} freitags beim anderen Elternteil?', 'Wie viele Stunden ist {k} samstags beim anderen Elternteil?', 'Wie viele Stunden ist {k} sonntags beim anderen Elternteil?'].forEach(function (t, i) { U['std' + (i + 1)] = [t, 'Zum Beispiel 4 oder 8 bis 18 Uhr. Gar nicht? Dann 0.']; });
  var ICH = {
    frueher: ['Hattest du früher einen anderen Familiennamen?', 'Wenn ja, trage ihn ein.'], aufenthalt: ['Welche Erlaubnis hast du, in Deutschland zu leben?', 'Das steht auf der Karte oder im Pass.', AUFENTHALT],
    anrede: ['Wie soll dich das Jugendamt in Briefen ansprechen?', '', { frau: 'Sehr geehrte Frau …', herr: 'Sehr geehrter Herr …', tag: 'Guten Tag …' }], zusatz: ['Gibt es noch etwas zu deiner Anschrift?', 'Zum Beispiel der Name einer Einrichtung.'], mail: ['Wie ist deine E-Mail-Adresse?'],
    post: ['Wohin soll das Jugendamt die Post schicken?', '', { melde: 'An meine jetzige Anschrift', zukunft: 'An meine neue Anschrift, weil ich bald umziehe', andere: 'An eine andere Anschrift' }], postStr: ['Straße und Hausnummer für die Post?'], postOrt: ['Postleitzahl und Ort für die Post?'], postZusatz: ['Gibt es noch etwas zu dieser Anschrift?', 'Zum Beispiel „bei Familie Muster“.'], postAb: ['Ab wann soll die Post dorthin gehen?'],
    vertreter: ['Hast du einen Vormund oder eine rechtliche Betreuung?', 'Gemeint ist jemand, den ein Gericht für dich bestellt hat.', { nein: 'Nein', vormund: 'Ja, einen Vormund', betreuer: 'Ja, eine rechtliche Betreuerin oder einen Betreuer' }],
    bvStelle: ['Für welches Jugendamt oder welchen Verein arbeitet diese Person?'], bvName: ['Wie heißt diese Person?'], bvStr: ['Straße und Hausnummer der Person, die dich vertritt?'], bvOrt: ['Postleitzahl und Ort der Person, die dich vertritt?'], bvAz: ['Welches Aktenzeichen steht auf den Briefen dieser Person?'], bvTel: ['Telefonnummer dieser Person?'], bvMail: ['E-Mail-Adresse dieser Person?'], bvZusatz: ['Gibt es noch etwas zu dieser Person?'],
    heirat: ['Möchtest du in den nächsten 12 Monaten heiraten?'], heiratAm: ['Wann möchtest du heiraten?', 'Nur, wenn der Tag schon feststeht.'], steuerklasse: ['Welche Steuerklasse hast du?', 'Sie steht auf der Lohnabrechnung.'],
    lpGetrenntSeit: ['Seit wann lebst du von deiner Lebenspartnerin oder deinem Lebenspartner getrennt?', 'Gemeint ist die Trennung, nicht der Beginn der Lebenspartnerschaft. Ungefähr reicht.'],
    lpGetrennt: ['Lebst du dauerhaft getrennt von deiner Lebenspartnerin oder deinem Lebenspartner?'], partnerHeim: ['Ist deine Partnerin oder dein Partner für 6 Monate oder länger im Heim, im Krankenhaus oder in Haft?', 'Gemeint ist deine Ehefrau, dein Ehemann oder deine eingetragene Lebenspartnerschaft.'],
    verwitwet: ['Wart ihr verheiratet oder in einer eingetragenen Lebenspartnerschaft?', '', { ehe: 'Verheiratet', lp: 'Eingetragene Lebenspartnerschaft' }], verwitwetSeit: ['Wann ist deine Partnerin oder dein Partner gestorben?']
  };
  var ET = {
    geheimGrund: ['Hat der andere Elternteil Gewalt, eine Entführung oder etwas Ähnliches angedroht oder getan?', 'Dazu zählt auch Nachstellen. Ist nichts davon passiert, wähle „Nein“. Eure Anschrift bleibt im Antrag trotzdem leer.'],
    lage: ['Weißt du, wer der andere Elternteil von {d} ist?', 'Es ist in Ordnung, wenn du es nicht weißt.', { bekannt: 'Ja', teilweise: 'Nur zum Teil, zum Beispiel nur den Vornamen', unbekannt: 'Nein' }],
    paar: ['Welche Beziehung hast du heute zum anderen Elternteil von {d}?', '', { beziehung: ['Wir sind ein Paar', 'Auch, wenn ihr nicht zusammen wohnt'], getrennt: 'Wir haben uns getrennt', nie: 'Wir waren nie ein Paar, oder nichts davon passt' }], trennung: ['Seit wann seid ihr getrennt?', 'Ungefähr reicht, zum Beispiel „seit Sommer 2025“.'],
    ehe: ['Bist du mit dem anderen Elternteil von {d} verheiratet oder verpartnert?', 'Auch, wenn ihr getrennt lebt, aber noch nicht geschieden seid.'], zusammen: ['Wohnst du mit dem anderen Elternteil von {d} zusammen?'],
    vor: ['Wie heißt der andere Elternteil von {d} mit Vornamen?'], nach: ['Wie heißt der andere Elternteil von {d} mit Familiennamen?'], geb: ['Wann ist der andere Elternteil von {d} geboren?'], staat: ['Welche Staatsangehörigkeit hat der andere Elternteil von {d}?'],
    tot: ['Ist der andere Elternteil von {d} gestorben?'], sterbe: ['Wann ist der andere Elternteil von {d} gestorben?'], letzterOrt: ['Wo hat der andere Elternteil von {d} zuletzt gewohnt?'],
    aufenthalt: ['Welche Erlaubnis hat der andere Elternteil von {d}, in Deutschland zu leben?', '', AUFENTHALT], frueher: ['Hatte der andere Elternteil von {d} früher einen anderen Familiennamen?', 'Wenn ja, trage ihn ein.'], gebort: ['Wo ist der andere Elternteil von {d} geboren?'],
    str: ['In welcher Straße wohnt der andere Elternteil von {d}?', 'Mit Hausnummer.'], ort: ['Postleitzahl und Ort des anderen Elternteils?'], festnetz: ['Festnetznummer des anderen Elternteils?'], mobil: ['Handynummer des anderen Elternteils?'], mail: ['E-Mail-Adresse des anderen Elternteils?'], zusatz: ['Gibt es noch etwas zur Anschrift des anderen Elternteils?'], land: ['Lebt der andere Elternteil im Ausland? In welchem Land?'],
    partner: ['Wohnt der andere Elternteil von {d} mit einer neuen Partnerin oder einem neuen Partner zusammen?', '', WEISS], anderswo: ['Ist der andere Elternteil von {d} regelmäßig noch an einem anderen Ort?', 'Gemeint ist: nicht nur an der eigenen Anschrift.', WEISS], famstand: ['Welchen Familienstand hat der andere Elternteil?', 'Zum Beispiel ledig, verheiratet oder geschieden.'], orte: ['Wo hält sich der andere Elternteil oft auf?'],
    arbeit: ['Arbeitet der andere Elternteil von {d}?', '', { angestellt: 'Ja, angestellt', selbst: 'Ja, selbstständig', weissnicht: 'Weiß ich nicht', keine: 'Nein' }],
    netto: ['Wie viel Lohn bekommt der andere Elternteil im Monat ausgezahlt?', 'Nur, wenn du es weißt.'], einsatz: ['Wo arbeitet der andere Elternteil?', 'Gemeint ist der Ort.'], ag: ['Bei welcher Firma arbeitet der andere Elternteil?', 'Name und Branche, zum Beispiel „Bäckerei Muster“.'], agSitz: ['Wo hat diese Firma ihren Sitz?'], selbstNetto: ['Wie viel verdient der andere Elternteil selbstständig im Monat, nach Abzügen?', 'Nur, wenn du es weißt.'], selbstArt: ['Was macht der andere Elternteil selbstständig?'], selbstOrt: ['Wo arbeitet der andere Elternteil selbstständig?'],
    einkuenfte: ['Bekommt der andere Elternteil von {d} noch anderes Geld?', 'Nur, was du weißt.', { alg: 'Arbeitslosengeld', bg: 'Bürgergeld oder Grundsicherungsgeld', sozial: 'Sozialhilfe', rente: 'Rente', miete: 'Miete oder Pacht', sonst: 'Etwas anderes', unbekannt: 'Weiß ich nicht' }],
    algVon: ['Welche Arbeitsagentur zahlt das Arbeitslosengeld?'], bgVon: ['Welches Jobcenter ist für den anderen Elternteil zuständig?'], bgNr: ['Welche BG-Nummer hat der andere Elternteil?'], sozialVon: ['Welches Sozialamt zahlt dem anderen Elternteil Geld?'], renteVon: ['Von wem kommt die Rente des anderen Elternteils?'], mieteWas: ['Was vermietet oder verpachtet der andere Elternteil?'], sonstWas: ['Welches andere Geld bekommt der andere Elternteil?'],
    kasse: ['Bei welcher Krankenkasse ist der andere Elternteil?'], kasseNr: ['Welche Versichertennummer hat der andere Elternteil bei der Krankenkasse?'],
    ausbildungBekannt: ['Weißt du etwas über Ausbildung oder Studium des anderen Elternteils von {d}?'], ausbildung: ['Welche Ausbildung hat der andere Elternteil von {d}?', 'Du kannst mehreres ankreuzen.', { macht: 'Macht gerade eine Ausbildung', fertig: 'Hat eine Ausbildung abgeschlossen', studiert: 'Studiert gerade', studiert2: 'Hat ein Studium abgeschlossen', keine: 'Hat keine Ausbildung abgeschlossen' }],
    machtWas: ['Welche Ausbildung macht der andere Elternteil gerade?'], fertigWas: ['Welche Ausbildung hat der andere Elternteil abgeschlossen?'], studiertWas: ['Was studiert der andere Elternteil gerade?'], studiert2Was: ['Welches Studium hat der andere Elternteil abgeschlossen?'],
    vermoegen: ['Weißt du, was der andere Elternteil von {d} besitzt?', '', { grund: 'Haus, Wohnung oder Grundstück', spar: 'Sparguthaben', wert: 'Aktien, Fonds oder andere Wertpapiere', giro: 'Girokonto', leben: 'Lebensversicherung, die Geld auszahlt', kfz: 'Auto oder anderes Fahrzeug', unbekannt: 'Weiß ich nicht' }],
    grundWas: ['Welches Haus, welche Wohnung oder welches Grundstück gehört dem anderen Elternteil?'], sparWas: ['Was weißt du über das Sparguthaben?'], wertWas: ['Was weißt du über die Wertpapiere?'], giroWas: ['Bei welcher Bank ist das Girokonto?'], lebenWas: ['Bei welcher Firma ist die Lebensversicherung?'], kfzWas: ['Welches Kennzeichen hat das Fahrzeug?'], hinweise: ['Was sollte das Jugendamt zum Unterhalt noch wissen?', 'Zum Beispiel, was dafür oder dagegen spricht, dass der andere Elternteil zahlen kann.'],
    vertreter: ['Hat der andere Elternteil von {d} einen Vormund oder eine rechtliche Betreuung?', 'Gemeint ist jemand, den ein Gericht bestellt hat.', { vormund: 'Ja, einen Vormund', betreuer: 'Ja, eine rechtliche Betreuerin oder einen Betreuer', nein: 'Nein', weissnicht: 'Weiß ich nicht' }],
    bvStelle: ['Für welches Jugendamt oder welche Organisation arbeitet die Vertretung?'], bvName: ['Wie heißt die Vertretung des anderen Elternteils?'], bvStr: ['Straße und Hausnummer der Vertretung?'], bvOrt: ['Postleitzahl und Ort der Vertretung?'], bvAz: ['Welches Aktenzeichen hat die Vertretung?'], bvTel: ['Telefonnummer der Vertretung?'], bvMail: ['E-Mail-Adresse der Vertretung?'], bvZusatz: ['Gibt es noch etwas zur Vertretung?']
  };
  var TEXTE = { u: U, m: ICH, e: ET }, BEREICH = { u: '', m: 'ich', e: 'elternteil' };

  // ---------- Speicherort ----------
  function ort(o, k) { if (o === 'u') return (k.p.uvg = k.p.uvg || {}); if (o === 'm') return (k.a.uvg = k.a.uvg || {}); var e = eltern(k.a); return (e[k.x.elternteil] = e[k.x.elternteil] || {}); }
  function iso(t) { return [t.slice(8, 10), t.slice(5, 7), t.slice(0, 4)].join('.'); }
  // Gültiger Tag für den Test: tage nach (+) oder vor (-) dem Stichtag
  function tagPlus(tag, tage) { return iso(new Date(Date.parse(tag + 'T00:00:00Z') + tage * 864e5).toISOString()); }
  function machWahl(q, t) { return Object.keys(q.wahl).map(function (w) { var b = (t[2] || {})[w] || q.wahl[w]; return Array.isArray(b) ? [w].concat(b) : [w, b]; }); }
  function mach(q) {
    var t = TEXTE[q.o][q.id], f = { art: ART[q.art], text: function (k) { return setze(t[0], k); }, hilfe: function (k) { return setze(t[1], k); }, lies: function (k) { return ort(q.o, k)[q.id]; }, setz: function (k, v) { var o = ort(q.o, k); o[q.id] = v; GE().neu(o, q.id); } };
    if (q.wahl) f.wahl = machWahl(q, t);
    if (q.art === 'l') { f.allein = Object.keys(q.wahl).filter(function (x) { return ALLEIN.test(x); }); f.zufall = function (k, z) { var l = Object.keys(q.wahl).filter(function (x) { return !ALLEIN.test(x); }); return f.allein.length && z() < 0.4 ? [z.aus(f.allein)] : l.filter(function () { return z() < 0.4; }).concat(z.aus(l)).filter(function (x, i, m) { return m.indexOf(x) === i; }); }; }
    if (q.art === 'd') { f.lage = 'vor'; f.zufall = function (k, z) { return tagPlus(k.tag, -z.zahl(1, 4000)); }; }
    if (q.art === 'dz') { f.lage = 'nach'; f.zufall = function (k, z) { return tagPlus(k.tag, z.zahl(1, 360)); }; }
    if (q.frei) f.frei = true;
    return f;
  }
  // Dasselbe Kürzel in mehreren Bereichen (z. B. aufenthalt): eine Frage, die in k.x.bereich nachsieht
  function verteile(id, l) {
    var P = PERSON[id], passt = function (k) { var b = (k.x || {}).bereich || ''; return l.filter(function (y) { return BEREICH[y.o] === b; })[0] || null; }, f = { art: l[0].f.art, frei: l.every(function (y) { return y.f.frei; }) };
    // Kürzel der Person selbst (vor, nach, geb, staat): Wortlaut aus gemeinsam.js, wenn vorhanden
    var person = { text: function (k) { return setze(P, k); }, hilfe: '', lies: function (k) { return k.p[id]; }, setz: function (k, v) { k.p[id] = v; } }, wer = function (k) { var y = passt(k); return y ? y.f : P ? gem(id) || person : l[0].f; };
    ['text', 'hilfe', 'wahl'].forEach(function (w) { if (w === 'wahl' && !l[0].f.wahl) return; f[w] = function (k) { var v = wer(k)[w]; return typeof v === 'function' ? v(k) : v; }; });
    f.lies = function (k) { return wer(k).lies(k); }; f.setz = function (k, v) { wer(k).setz(k, v); };
    if (l.some(function (y) { return y.f.zufall; })) f.zufall = function (k, z) { var w = wer(k); return w.zufall ? w.zufall(k, z) : tagPlus(k.tag, -z.zahl(400, 6000)); };
    return f;
  }
  var fragen = {}, freiwillig = {}, nach = {};
  M().FRAGEN.forEach(function (q) { var f = mach(q); (nach[q.id] = nach[q.id] || []).push({ o: q.o, f: f }); if (q.frei) freiwillig[q.k] = Object.assign({ seite: q.gruppe, bereich: BEREICH[q.o], id: q.id }, f); });
  // Nur freiwillige Texte des anderen Elternteils mit Kürzeln der Akte (str, ort) nicht unter fragen: sonst ginge diese Tabelle der gemeinsamen vor
  Object.keys(nach).forEach(function (id) { if (/^(str|ort)$/.test(id)) return; fragen[id] = nach[id].length > 1 || PERSON[id] ? verteile(id, nach[id]) : nach[id][0].f; });

  // ---------- Besondere Fragen ----------
  var geheim = fragen.geheim; geheim.art = 'wahl';
  geheim.wahl = [['ja', 'Ja, geheim halten', 'Das gilt für alle Kinder. Anschrift, Telefon, E-Mail und alles andere, was euren Ort verraten kann, bleiben im Antrag leer. Kläre vor dem Abgeben mit dem Jugendamt, wie es dich erreicht. Sprich dort auch über deine Bankverbindung: Der andere Elternteil kann sie erfahren.'], ['nein', 'Nein, der Ort muss nicht geheim bleiben', 'Eure Anschrift steht dann im Antrag.']];
  geheim.grund = function (k) { var n = txt((k.x || {}).name); return n ? 'Bei ' + n + ' hast du „Ja“ gesagt. Der Ort muss dann für alle Kinder geheim bleiben.' : 'Bei einem anderen Kind hast du „Ja“ gesagt. Der Ort muss dann für alle Kinder geheim bleiben.'; };
  fragen.status = {
    art: 'wahl', text: function (k) { return k.p ? setze('Möchtest du für {k} Unterhaltsvorschuss beantragen?', k) : 'Für welches Kind möchtest du Unterhaltsvorschuss beantragen?'; }, hilfe: 'Unterhaltsvorschuss ist Geld vom Jugendamt, wenn der andere Elternteil keinen oder zu wenig Unterhalt zahlt.',
    wahl: function (k) { return k.p ? [['beantragen', 'Ja, beantragen'], ['beziehe', 'Nein, wir bekommen ihn schon'], ['nein', 'Nein']] : M().auswahl(k.a, k.tag).map(function (x) { return [String(x.i), txt(x.p.vor) || 'Kind ohne Namen']; }); },
    lies: function (k) { return k.p ? (k.p.uvg || {}).status : (M().kinder(k.a).filter(function (x) { return (x.p.uvg || {}).status === 'beantragen'; }).map(function (x) { return String(x.i); })[0]); },
    setz: function (k, v) { var p = k.p || k.a.personen[+v]; if (!k.p && !v) return; (p.uvg = p.uvg || {}).status = k.p ? v : 'beantragen'; }, zurueckAnders: true, // ohne Person: die Antwort nennt das Kind
    grund: function (k) { return k.p ? 'Unterhaltsvorschuss gibt es nur bis zum 18. Geburtstag. Bitte prüfe das Geburtsdatum oder wähle „Nein“.' : 'Bisher ist kein Kind für den Antrag ausgewählt.'; },
    zufall: function (k, z) { var j = k.p && A().alter(k.p.geb, k.tag); return k.p ? (j !== null && j >= 18 ? 'nein' : z.aus(['beantragen', 'beantragen', 'beziehe', 'nein'])) : (z.aus(fragen.status.wahl(k)) || [])[0]; }
  };
  fragen.keinKind = { text: 'In deinem Haushalt ist kein Kind unter 18 eingetragen.', hilfe: 'Fehlt ein Kind, oder stimmt ein Geburtsdatum nicht? Dann ändere es bei „Wer lebt bei dir?“.' }; // keine Antwort nötig: nur Erklärung
  // Zuordnung nur über elternteilWaehlen: Beim Wechsel liegen die Antworten zum früheren Elternteil geparkt und kommen beim Zurückwechseln wieder
  function neuerElternteil(a) { var e = eltern(a), n = 1; while (e['e' + n]) n++; e['e' + n] = {}; return 'e' + n; }
  function wieBei(a, id, i) { return M().kinder(a).filter(function (x) { return x.i !== i && (x.p.uvg || {}).elternteil === id && txt(x.p.vor); }).map(function (x) { return txt(x.p.vor); })[0] || ''; }
  fragen.elternteil = {
    art: 'person', text: function (k) { return setze('Wer ist der andere Elternteil von {d}?', k); }, hilfe: 'Einmal reicht: Haben mehrere Kinder denselben anderen Elternteil, musst du alles nur einmal angeben.',
    wahl: function (k) {
      var e = elternLesen(k.a), l = Object.keys(e).filter(function (id) { return id !== 'keiner' && (txt(e[id].vor) || txt(e[id].nach) || wieBei(k.a, id, k.i) || (k.p.uvg || {}).elternteil === id); }).map(function (id) { var n = e[id].lage === 'unbekannt' ? '' /* ein vorher eingetippter Name gilt dann nicht */ : txt(txt(e[id].vor) + ' ' + txt(e[id].nach)), w = wieBei(k.a, id, k.i); return [id, n || (w ? 'Der andere Elternteil von ' + w : 'Der andere Elternteil'), n && w ? 'Wie bei ' + w : '']; });
      return l.concat((k.p.uvg || {}).status === 'beantragen' ? [['neu', 'Jemand anderes']] : [['keiner', 'Keine von diesen Personen']]);
    },
    lies: function (k) { var u = k.p.uvg || {}; return u.elternteil !== 'keiner' || (u.status !== 'beantragen' && M().elternteilOk(k.a, u)) ? u.elternteil : undefined; }, // „jemand anderes“ zählt nur, solange kein neuer Elternteil dazukommt
    setz: function (k, v) { M().elternteilWaehlen(k.a, k.i, v === 'neu' ? neuerElternteil(k.a) : v); }, zurueckAnders: true // „neu“ bekommt eine Kennung
  };
  var BEI = [['mir', 'Bei mir'], ['anderer', 'Beim anderen Elternteil'], ['person', 'Bei einer anderen Person']];
  var FELD = {
    vor: { art: 'text', text: 'Vorname' }, nach: { art: 'text', text: 'Familienname' }, frueher: { art: 'text', text: 'Früherer Familienname', hilfe: 'Nur, wenn es einen gab.', frei: true },
    geb: { art: 'datum', lage: 'vor', text: 'Geburtsdatum', zufall: function (k, z) { return tagPlus(k.tag, -z.zahl(1, 6000)); } }
  };
  // Kind im Haushalt mit demselben anderen Elternteil: Es steht im Antrag als Geschwister. Name und Geburtsdatum nur, wenn sie noch fehlen
  function ungueltig(id) { return function (k) { return id === 'geb' ? !A().datumLage(k.p.geb, 'vor', k.tag) : !txt(k.p[id]); }; }
  fragen.geschwister = {
    art: 'liste', max: 1, text: function (k) { return setze('Wo lebt {k} die meiste Zeit?', k); }, hilfe: 'Der Antrag fragt auch nach Geschwistern mit demselben anderen Elternteil.',
    felder: { vor: Object.assign({}, FELD.vor, { wenn: ungueltig('vor') }), nach: Object.assign({}, FELD.nach, { wenn: ungueltig('nach') }), geb: Object.assign({}, FELD.geb, { wenn: ungueltig('geb') }), lebt: { art: 'wahl', text: 'Wo lebt das Kind?', wahl: fragen.lebt.wahl } },
    lies: function (k) { var u = k.p.uvg || {}; return u.lebt ? [{ lebt: u.lebt }] : []; }, zurueckAnders: true,
    setz: function (k, l) { var e = (l || [])[0] || {}; if (!(l || []).length && k.p.uvg) delete k.p.uvg.lebt; ['vor', 'nach', 'geb'].forEach(function (f) { if (txt(e[f])) k.p[f] = e[f]; }); if (e.lebt) (k.p.uvg = k.p.uvg || {}).lebt = e.lebt; }
  };
  function liste(id, x) { return Object.assign({ art: 'liste', lies: function (k) { return ort('e', k)[id] || []; }, setz: function (k, l) { if (l && l.length) ort('e', k)[id] = l; else delete ort('e', k)[id]; }, // leer = noch offen; „keine“ nur über den eigenen Knopf
    keine: { text: 'Nein, keine weiteren', ist: function (k) { var l = ort('e', k)[id]; return Array.isArray(l) && !l.length; }, setz: function (k, an) { if (an) ort('e', k)[id] = []; else delete ort('e', k)[id]; } } }, x); }
  function zeilen(felder, von, bis) { return function (k, z) { var l = []; for (var n = z.zahl(von, bis); n; n--) { var e = {}; Object.keys(felder).forEach(function (f) { var q = felder[f]; e[f] = q.zufall ? q.zufall(k, z) : q.wahl ? z.aus(q.wahl)[0] : z.aus(['Muster', 'Demir', 'Kowalski']); }); l.push(e); } return l; }; }
  var F1 = { vor: FELD.vor, nach: FELD.nach, geb: FELD.geb, frueher: FELD.frueher, bei: { art: 'wahl', text: 'Wo lebt das Kind?', wahl: BEI } };
  var F2 = { vor: FELD.vor, nach: FELD.nach, geb: Object.assign({ frei: true }, FELD.geb), frueher: FELD.frueher, dort: { art: 'wahl', text: 'Lebt das Kind beim anderen Elternteil?', wahl: [['ja', 'Ja'], ['nein', 'Nein'], ['weissnicht', 'Weiß ich nicht']] } };
  fragen.gemeinsame = liste('gemeinsame', { text: function (k) { return setze('Hast du mit dem anderen Elternteil von {d} noch Kinder, die nicht in deinem Haushalt leben?', k); }, hilfe: 'Kinder in deinem Haushalt kennt SoLo schon.', neu: 'Kind hinzufügen', max: 10, felder: F1, zufall: zeilen(F1, 1, 2) });
  fragen.weitere = liste('weitere', { text: function (k) { return setze('Hat der andere Elternteil von {d} noch Kinder mit jemand anderem?', k); }, hilfe: 'Nur, was du weißt. Trage den ganzen Namen ein.', neu: 'Kind hinzufügen', max: 10, felder: F2, zufall: zeilen(F2, 1, 2) });
  freiwillig.weitere = Object.assign({ seite: 'uvgGeschwister', bereich: 'elternteil', id: 'weitere' }, fragen.weitere, { frei: true });
  var F3 = { am: { art: 'datum', lage: 'vor', text: 'Wann?', zufall: function (k, z) { return tagPlus(k.tag, -z.zahl(1, 900)); } }, hoehe: { art: 'betrag', text: 'Wie viel?', zufall: function (k, z) { return z.zahl(10, 400) + ',00'; } } };
  fragen.zahlungen = { art: 'liste', text: function (k) { return setze('Wann und wie viel hat der andere Elternteil zuletzt für {k} gezahlt?', k); }, hilfe: 'Trage die letzten Zahlungen ein. Auf dem Kontoauszug findest du Tag und Betrag.', neu: 'Zahlung hinzufügen', max: 3, felder: F3, zufall: zeilen(F3, 1, 3), lies: function (k) { return ort('u', k).zahlungen; }, setz: function (k, l) { ort('u', k).zahlungen = l; } };

  // Widersprüche und Ablage mit Folgen
  fragen.auslandBis.zufall = function (k, z) { return tagPlus(k.tag, z.zahl(1, 300)); };
  fragen.lebt.grund = 'Das Schuljahr im Ausland ist nach deinen Angaben schon zu Ende. Ist das Kind zurück, ändere diese Antwort.'; fragen.auslandBis.grund = 'Dieser Tag ist schon vorbei. Dauert das Schuljahr länger, trage das neue Ende ein.';
  fragen.kindergeld.grund = 'Beim Kindergeld hast du angegeben, dass du es schon bekommst.'; fragen.gezahlt.grund = 'Du hast eine Zahlung im Voraus angegeben. Dann wurde schon einmal gezahlt.';
  fragen.verstorben.grund = 'Du hast angegeben, dass der andere Elternteil gestorben ist.'; fragen.vorausBis.grund = 'Das Ende liegt vor dem Anfang. Bitte prüfe das Datum.';
  fragen.vorausBis.zufall = function (k, z) { var g = A().datum(ort('u', k).vorausVon) || '01.01.2026'; return tagPlus(g.split('.').reverse().join('-'), z.zahl(20, 300)); };
  fragen.heiratAm.grund = 'Der Tag muss in den nächsten 12 Monaten liegen. Steht er noch nicht fest oder liegt er später, ändere die Antwort zur Heirat.';
  fragen.post.grund = 'Du hast angegeben, dass du zurzeit keine feste Wohnung hast. Bitte wähle eine andere Anschrift für die Post.'; fragen.postAb.grund = 'Dieser Tag ist schon vorbei. Bist du schon umgezogen, ändere deine Anschrift und die Antwort zur Post.';
  fragen.postAb.zufall = function (k, z) { return tagPlus(k.tag, z.zahl(1, 200)); };

  // „Etwas anderes oder nur anders geschrieben?“ (src/gehoert.js): eine Frage je Bezug, beide Schreibweisen stehen in der Hilfe
  function gleichFrage(id, text, ja, nein) {
    var bezug = function (k) { return M().bezuege(k.a).filter(function (r) { var x = k.x || {}; return r.id === id && r.person === (x.person == null ? undefined : x.person) && r.bereich === x.bereich && r.elternteil === x.elternteil; })[0]; };
    fragen[id] = { art: 'wahl', zurueckAnders: true, text: text, wahl: [['andere', ja, 'Dann fragt SoLo die Angaben dazu neu.'], ['gleich', nein]],
      hilfe: function (k) { var r = bezug(k), t = r ? 'Bisher: ' + (GE().bisher(r) || 'nicht mehr gespeichert') + '. Jetzt: ' + GE().txt(r.text.filter(Boolean).join(' ')) + '.' : ''; return t.length > 140 ? t.slice(0, 137) + '…' : t; },
      lies: function () { return undefined; }, setz: function (k, v) { var r = bezug(k); if (r && v) GE().antwort(r, v === 'andere'); } };
  }
  gleichFrage('gleich:elternteil', 'Ist das eine andere Person als vorher?', 'Ja, eine andere Person', 'Nein, ich habe nur etwas berichtigt'); fragen['gleich:elternteil'].wahl = [['andere', 'Ja, eine andere Person', 'Dann fragen wir die Angaben dazu neu'], ['gleich', 'Nein, ich habe nur etwas berichtigt', 'Alle Antworten bleiben']];
  gleichFrage('gleich:betreuung', function (k) { return (k.x || {}).bereich === 'elternteil' ? 'Hat die rechtliche Vertretung des anderen Elternteils gewechselt?' : 'Hat deine rechtliche Vertretung gewechselt?'; }, 'Ja, jemand anderes', 'Nein, der Name ist nur anders geschrieben'); gleichFrage('gleich:firma', 'Hat der andere Elternteil die Firma gewechselt?', 'Ja, eine andere Firma', 'Nein, der Name ist nur anders geschrieben'); gleichFrage('gleich:jobcenter', function (k) { return (k.x || {}).bereich === 'elternteil' ? 'Hat das Jobcenter des anderen Elternteils gewechselt?' : 'Hat das Jobcenter gewechselt?'; }, 'Ja, ein anderes Jobcenter', 'Nein, der Name ist nur anders geschrieben');
  gleichFrage('gleich:amt', 'Hat das Sozialamt gewechselt?', 'Ja, ein anderes Sozialamt', 'Nein, der Name ist nur anders geschrieben'); gleichFrage('gleich:jugendamt', 'Hat das Jugendamt gewechselt?', 'Ja, ein anderes Jugendamt', 'Nein, der Name ist nur anders geschrieben'); gleichFrage('gleich:kasse', 'Hat der andere Elternteil die Krankenkasse gewechselt?', 'Ja, eine andere Krankenkasse', 'Nein, der Name ist nur anders geschrieben');
  gleichFrage('gleich:vertretung', 'Hat die Vertretung des Kindes gewechselt?', 'Ja, eine andere Vertretung', 'Nein, der Name ist nur anders geschrieben'); gleichFrage('gleich:titelPerson', 'Hat jetzt eine andere Person das amtliche Papier zum Unterhalt?', 'Ja, eine andere Person', 'Nein, der Name ist nur anders geschrieben');

  // ---------- „Stimmt das noch?“: alle Angaben, die sich ändern können, wie sie im Datenblatt stünden ----------
  function zeigt(k) {
    var U0 = M(), a = kopie(k.a), da = {}, aus = [], G = U0.GRUPPEN, von = [G.uvgWohnen, G.uvgLeistungen, G.uvgVater, G.uvgTitel, G.uvgZahlung, G.uvgBemuehen, G.uvgGeschwister], weg = [G.hinweis, G.uvgKonto]; (a.uvg = a.uvg || {}).stand = k.tag;
    U0.kinder(a).forEach(function (x) {
      if ((x.p.uvg || {}).status !== 'beantragen') return; var n = txt(x.p.vor);
      U0.datenblatt(a, null, k.tag, x.i).forEach(function (z) {
        if (!z.wert || weg.indexOf(z.gruppe) >= 0 || /^(Vorname|Familienname|Geburtsdatum|Geburtsort|Straße und Hausnummer|Postleitzahl und Ort|Familienstand|seit)$/.test(z.name) && !/^Weiter/.test(z.gruppe)) return;
        var kind = von.indexOf(z.gruppe) >= 0 || z.gruppe.indexOf(G.uvgKind + ':') === 0 || z.gruppe === G.uvgKind, l = (kind && n ? n + ': ' : /^Anderer|anderen Elternteils/.test(z.gruppe) ? 'Anderer Elternteil: ' : '') + z.name, s = l + '|' + z.wert; if (!da[s]) { da[s] = 1; aus.push([l, z.wert]); }
      });
    });
    return aus;
  }
  // Alle gespeicherten Antworten, die sich ändern können, mit Bereich und Kind, damit der Bildschirm genau diese Frage öffnen kann
  function aendern(k) {
    var U0 = M(), a = k.a, m = a.uvg || {}, aus = [], da = {}, dazu = function (x) { var s = JSON.stringify(x); if (!da[s]) { da[s] = 1; aus.push(x); } };
    U0.kinder(a).forEach(function (y) {
      var u = y.p.uvg || {}, id = u.elternteil; if (u.status !== 'beantragen' || u.eigen === 'nein') return; var c = { a: a, p: y.p, i: y.i, u: u, m: m, e: (m.eltern || {})[id] || {}, ich: a.personen[0] || {} };
      U0.FRAGEN.forEach(function (q) { var v = c[q.o][q.id]; if (U0.FEST[q.o].indexOf(q.id) >= 0 || !fragen[q.id] || v == null || v === '' || (Array.isArray(v) && !v.length) || (q.wenn && !q.wenn(c))) return; dazu(q.o === 'u' ? { id: q.id, seite: q.gruppe, person: y.i } : q.o === 'm' ? { id: q.id, seite: q.gruppe, bereich: 'ich' } : { id: q.id, seite: q.gruppe, bereich: 'elternteil', elternteil: id }); });
      if (u.gezahlt === 'ja') dazu({ id: 'zahlungen', seite: 'uvgZahlung', person: y.i }); ['gemeinsame', 'weitere'].forEach(function (x) { if (Array.isArray(c.e[x])) dazu({ id: x, seite: 'uvgGeschwister', bereich: 'elternteil', elternteil: id }); });
    });
    return aus;
  }
  fragen.stand = {
    art: 'stand', text: 'Stimmen diese Angaben noch?', hilfe: 'Hat sich etwas geändert, ändere es zuerst.', ersteMalStill: true, zeigt: zeigt, lies: function (k) { return !!(k.a.uvg || {}).stand; }, setz: function (k) { M().bestaetige(k.a, k.tag); },
    aendern: aendern
  };

  // ---------- Von Hand ----------
  var NAME = {}; M().FRAGEN.forEach(function (q) { NAME[q.k] = (q.o === 'e' ? 'Anderer Elternteil: ' : '') + q.name.replace(/\?$/, ''); }); Object.assign(NAME, { vor: 'Vorname des Kindes', nach: 'Familienname des Kindes', geb: 'Geburtsdatum des Kindes', staat: 'Staatsangehörigkeit des Kindes', gebort: 'Geburtsort des Kindes', m_vor: 'Dein Vorname', m_nach: 'Dein Familienname', m_geb: 'Dein Geburtsdatum', m_staat: 'Deine Staatsangehörigkeit',
    m_str: 'Deine Straße und Hausnummer', m_ort: 'Deine Postleitzahl und dein Ort', m_tel: 'Deine Telefonnummer', tel: 'Deine Telefonnummer', m_festnetz: 'Deine Festnetznummer', m_mobil: 'Deine Handynummer', m_gebort: 'Dein Geburtsort', et_renteNr: 'Rentennummer des anderen Elternteils', iban: 'IBAN', kontoVor: 'Vorname der Person, der das Konto gehört', kontoNach: 'Familienname der Person, der das Konto gehört', jobcenterB: 'Jobcenter', bgB: 'BG-Nummer', amtB: 'Sozialamt', amtAzB: 'Aktenzeichen des Sozialamts',
    geschwister: 'Ob die anderen Kinder im Haushalt denselben anderen Elternteil haben', weitere: 'Weitere Kinder des anderen Elternteils', weitereKinder: 'Angaben zu den weiteren Kindern des anderen Elternteils' });
  function heisst(k) { var s = txt(k), z = /^e(\d+)[abt]/.exec(s); if (NAME[s]) return NAME[s]; if (z) return +z[1] < 4 ? NAME.weitere : +z[1] < 7 ? 'Weitere gemeinsame Kinder' : 'Letzte Unterhaltszahlungen'; s = s.replace(/_[^_]*$/, ''); return NAME[s] || 'Eine Angabe im Vordruck'; }
  var BEILAGE = { geburtsurkunde: 'Geburtsurkunde des Kindes', leistungsbescheid: 'Bescheid vom Jobcenter oder Sozialamt', kindergeldAusland: 'Nachweis über Kindergeld aus dem Ausland', waisenbescheid: 'Bescheid über die Waisenrente', schadensersatz: 'Nachweis über Schadensersatz oder Abfindung', aufenthaltstitel: 'Aufenthaltstitel oder Pass', betreuerausweis: 'Betreuerausweis oder Bestellungsurkunde', trennung: 'Nachweis über die Trennung', aufenthaltPartner: 'Nachweis über den Aufenthalt der Partnerin oder des Partners (Heim, Krankenhaus oder Haft)', vaterschaft: 'Urkunde über die Vaterschaft', vaterschaftsantrag: 'Antrag auf Feststellung der Vaterschaft',
    titelantrag: 'Antrag auf Festlegung des Unterhalts', vergleich: 'Vereinbarung über den Verzicht auf Unterhalt', unterhaltstitel: 'Unterhaltstitel im Original', mahnung: 'Schreiben, mit dem du Unterhalt gefordert hast', beratung: 'Nachweis über die Beratung im Jugendamt', strafanzeige: 'Kopie der Strafanzeige', suche: 'Nachweis über die Suche nach dem Wohnort', bemuehungen: 'Nachweise über andere Bemühungen', kindergeldAblehnung: 'Ablehnung des Kindergelds', kindergeldAntrag: 'Kindergeldantrag' };
  var HINWEIS = Object.assign({}, M().HINWEISE, { ab12: 'Ab 12 Jahren gilt zusätzlich: Das Kind braucht kein Geld vom Jobcenter, oder du hast ein eigenes Einkommen von mindestens 600 Euro brutto im Monat, ohne Kindergeld. Bitte beim Jugendamt klären.', andererAntrag: 'Du bist nicht Mutter oder Vater dieses Kindes. Den Antrag stellt der Elternteil, bei dem das Kind lebt, oder wer das Kind rechtlich vertritt.' }); // ohne Paragrafen
  var hand = {
    unterschrift: 'Datum und Unterschrift', stelle: 'Name und Anschrift des Jugendamts', konto: 'Bankverbindung', bic: 'BIC deiner Bank (steht auf der Bankkarte oder im Kontoauszug)', stand: 'Bestätige zuerst in SoLo, dass deine Angaben noch stimmen. Bis dahin bleiben sie leer.', datenblatt: 'Lege das Datenblatt aus SoLo dazu.',
    keinWohnsitz: 'Du hast zurzeit keine feste Wohnung. Kläre mit dem Jugendamt, wie es dich erreicht.', geheim: 'Der Ort ist geheim: Die Angaben zu eurem Ort bleiben leer.', geheimKreuz: 'Bei der Frage, ob der andere Elternteil etwas angedroht hat, bleibt das Kreuz frei. Sag dem Jugendamt, warum euer Ort geheim bleiben soll, und frag, was du ankreuzen sollst.', geheimOffen: 'Beantworte zuerst, ob euer Ort geheim bleiben muss. Bis dahin bleiben die Angaben zum Ort leer.', andererUnbekannt: 'Der andere Elternteil ist unbekannt. Sprich mit dem Jugendamt darüber, was du dazu angeben kannst.',
    familienstandSeit: 'Beim Familienstand das Datum bei „seit“', mehrWeitere: 'Weitere Kinder des anderen Elternteils: Im Vordruck ist nur Platz für drei. Lege das Datenblatt dazu.', mehrGemeinsame: 'Weitere gemeinsame Kinder: Im Vordruck ist nur Platz für drei. Lege das Datenblatt dazu.', mehrZahlungen: 'Unterhaltszahlungen: Im Vordruck ist nur Platz für drei. Lege das Datenblatt dazu.', geschwisterWohnen: 'Wo die Geschwister leben: Der Vordruck hat dafür kein passendes Kreuz.', aufenthaltAnders: 'Angaben zum Aufenthalt in Deutschland: Der Vordruck hat dafür kein passendes Kreuz.',
    geleert: 'In dieser Datei stand schon etwas. SoLo hat es entfernt. Prüfe diese Stelle.', druckPruefen: 'Prüfe im Ausdruck, ob alle Texte zu sehen sind.',
    'hinweis:': function (r) { return HINWEIS[r]; }, 'beilage:': function (r) { return BEILAGE[r]; }, 'offen:': function (r) { return heisst(r); }, 'geheimLeer:': function (r) { return heisst(r) + ' (bleibt leer, weil euer Ort geheim ist)'; }, 'zuLang:': function (r) { return heisst(r) + ' (zu lang für das Feld)'; }, 'feld:': function (r) { return heisst(r) + ' (dieser Vordruck hat dafür kein Feld)'; }
  };

  // Vor jedem Lesen: Zuordnung des anderen Elternteils in Ordnung bringen, immer über elternteilWaehlen
  fragen.personGewechselt = (typeof PersonenStand !== 'undefined' ? PersonenStand : require('../personen-stand.js')).frage(); // anderer Vorname auf derselben Karte: nie still löschen, fragen
  function lauf(a) {
    if (!Array.isArray(a.personen) || !a.personen.length) return; var U0 = M(), kinder = U0.kinder(a); A().kennungen(a); U0.aufraeumen(a); // legt a.uvg nie selbst an
    kinder.forEach(function (x) { var u = x.p.uvg; if (!u) return;
      if (u.fuer && u.elternteil && u.fuer !== u.elternteil) U0.elternteilWaehlen(a, x.i, u.elternteil); // direkt geändert: nachholen, sonst kämen dieselben Fragen immer wieder
    });
    // Noch gar kein anderer Elternteil erfasst: Für das erste Kind gibt es nichts auszuwählen
    var erst = kinder.filter(function (x) { var u = x.p.uvg || {}; return u.status === 'beantragen' && u.eigen === 'ja' && (!u.elternteil || u.elternteil === 'keiner'); })[0]; if (erst && !Object.keys(elternLesen(a)).length) U0.elternteilWaehlen(a, erst.i, neuerElternteil(a));
    (typeof OrtGeheim !== 'undefined' ? OrtGeheim : require('../ort-geheim.js')).uebernehmen(a); // altes „ja“ aus Fassungen vor dem 26.12.2026
  }

  // Lange Auswahllisten: Das zeigt der Bildschirm zuerst, der Rest steht hinter „Weitere anzeigen“
  fragen.titelOrt.oft = ['mir', 'beistand', 'anwalt', 'jobcenter', 'person'];
  return {
    antrag: 'unterhaltsvorschuss', name: 'Unterhaltsvorschuss', kurz: 'Geld vom Jugendamt für dein Kind, wenn der andere Elternteil keinen oder zu wenig Unterhalt zahlt.', modul: M, laender: null,
    seiten: {
      uvgStart: { titel: 'Deine Angaben', hilfe: '' }, uvgKind: { titel: 'Zu diesem Kind', hilfe: '' }, uvgAnderer: { titel: 'Der andere Elternteil', hilfe: 'Gib nur an, was du weißt.' }, uvgWohnen: { titel: 'Wo das Kind lebt', hilfe: '' }, uvgFamilie: { titel: 'Deine Familie', hilfe: '' }, uvgLeistungen: { titel: 'Geld für das Kind', hilfe: '' }, uvgIch: { titel: 'Zu dir', hilfe: '' },
      uvgVater: { titel: 'Geburt und Vaterschaft', hilfe: 'Das Jugendamt braucht diese Angaben für den Unterhalt. Es bewertet dich nicht.' }, uvgTitel: { titel: 'Unterhalt: Was ist festgelegt?', hilfe: '' }, uvgZahlung: { titel: 'Unterhalt: Was wurde gezahlt?', hilfe: '' }, uvgBemuehen: { titel: 'Was du schon versucht hast', hilfe: '' }, uvgAndererGeld: { titel: 'Arbeit und Geld des anderen Elternteils', hilfe: 'Gib nur an, was du weißt.' }, uvgGeschwister: { titel: 'Geschwister', hilfe: '' }
    },
    fragen: fragen, freiwillig: freiwillig, hand: hand,
    // „Nein, ich weiß nicht, wer es ist“: Name, Geburtsdatum und „gestorben“ von vorher gelten nicht und stehen auch nicht mehr daneben (Laientest 31.12.2026, Test [elternteil-unbekannt])
    ruht: function (k) { var x = k.x || {}, id = /^(vor|nach|geb|tot)$/.test(x.id) ? x.elternteil : ''; return !!id && (((k.a.uvg || {}).eltern || {})[id] || {}).lage === 'unbekannt'; },
    gruende: { widerspruch: function (k) { if ((k.x || {}).id === 'personGewechselt') return 'Auf dieser Karte steht jetzt ein anderer Vorname. Sag uns kurz, was stimmt. Bis dahin füllen wir nichts aus.'; var q = fragen[(k.x || {}).id] || {}, g = typeof q.grund === 'function' ? q.grund(k) : q.grund; return g || 'Das passt nicht zu einer anderen Antwort. Bitte prüfe es noch einmal.'; }, sperre: 'Unterhaltsvorschuss gibt es nur bis zum 18. Geburtstag. Darum ist dieser Antrag so nicht möglich.', veraltet: 'Die Angaben sind aus einem früheren Monat. Bitte prüfe sie kurz.' },
    // Bei keinem beantragten Kind Mutter oder Vater: Den Antrag stellt jemand anderes, also nie „Dein Antrag ist vorbereitet“
    fremd: function (a) { var l = (a.personen || []).filter(function (p) { return p.rolle === 'kind' && (p.uvg || {}).status === 'beantragen'; }); return l.length > 0 && l.every(function (p) { return p.uvg.eigen === 'nein'; }); },
    lauf: lauf
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenUnterhaltsvorschuss;
