// Weitere Jobcenter-Vordrucke aus der Haushaltsakte (bundesweit, Fassung 10/2026): Weiterbewilligungsantrag WBA und die Anlagen UH3 (Elternteil außerhalb),
// VE (zusammen wohnen ohne Ehe), HG (Verwandte im Haushalt), UH1 (Unterhalt nach Trennung), SV (Kranken- und Pflegeversicherung); seit 27.12.2026 auch UH2 (Unterhalt bei Schwangerschaft) und BB (unabweisbarer besonderer Bedarf).
// Reiner Rechenteil ohne Oberfläche und Speicher, baut auf src/akte.js auf. Felder: src/pdf-ausfuellen.js FASSUNGEN. Fragen und Feldhilfen am 25.12.2026 an den
// amtlichen PDFs gelesen (arbeitsagentur.de/datei: weiterbewilligung-sgb2_ba042699, anlageuh3_ba033050, anlageve_ba033130, anlagehg_ba032950, anlageuh1_ba032990, anlagesv_ba033005; am 27.12.2026 anlageuh2_ba032995, anlagebb_ba032985).
// UH2 nur, wenn der Vater nicht mit im Haushalt lebt (Abschnitt D „außerhalb der Bedarfsgemeinschaft“): Gibt es eine Partnerin oder einen Partner oder ist eine andere Person als die antragstellende schwanger, wird das zuerst gefragt (vaterHier).
// Grundsätze wie in akte.js, dazu:
//  - Eine Antwort aus der Akte zählt nur, wenn der Vordruck dieselbe Tatsache meint. Sonst eigene Frage. Offene Frage = leeres Feld, nie „nein“.
//  - Tabellen: nur ganze Zeilen. Eine unvollständige Zeile bleibt weg und steht in fehlende().
//  - WBA: Die Akte kann alt sein. Jeder Abschnitt wird erst nach „Stimmt das heute noch?“ = ja eingetragen; „keine Änderung“ nur nach ausdrücklichem „nein“ bzw. „Keine“.
// Ablage (Teil der Akte): a.anlagen[<Personen-Kennung>][UH3|VE|HG|UH1|SV|UH2|BB] = Antworten, a.anlagen[<Kennung>].verwandt = 'ja' | 'nein' (Rolle „andere“), a.wba = Antworten
// zum WBA. Schreiben nur über ablage(…, tag) bzw. ablageWba(a, tag): Sie merken sich, zu welchem Menschen die Kennung gehört (a.anlagenWer), damit nichts bei einem anderen landet.
// PERSON: Könnte auf einer Karte jetzt ein anderer Mensch stehen, wird nichts gelöscht und nichts eingetragen, sondern gefragt (id 'person', Antwort über dieselbePerson()).
// STAND: Antworten gelten im Kalendermonat. Danach bleiben sie gespeichert, es kommt eine Frage „stand“ (bestaetige()), bis dahin nichts eintragen. Ist der Bewilligungszeitraum
//   vorbei, fragt der WBA alles, was zum Zeitraum gehört, neu. FÜR DIE OBERFLÄCHE: Die Frage „stand“ muss die gespeicherten Angaben mit Beträgen zeigen, sonst wird Altes blind bestätigt.
// AUSFÜLLEN: fuellen() hier statt PdfAusfuellen.fuellen(): Passt ein Wert nicht, fehlt nur seine Zeile bzw. sein Block; vonHand(…, ergebnis) nennt ihn.
// „VM“ meint in diesem Modul immer die Anlage VM zum WBA (hängt an vermoegenStimmt); für den Hauptantrag gilt Akte.eintraege().
var AkteAnlagen = (function () {
  'use strict';
  /* global Akte, Gleich, PersonenStand */
  var K = function () { return typeof Akte !== 'undefined' ? Akte : (typeof require === 'function' ? require('./akte.js') : null); };
  var GL = function () { return typeof Gleich !== 'undefined' ? Gleich : typeof require === 'function' ? require('./gleich.js') : null; }, PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : typeof require === 'function' ? require('./personen-stand.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  var jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };
  var plz = function (v) { var t = txt(v); return /^\d{5}$/.test(t) ? t : ''; };
  // Monat MM.JJJJ (Felder „Ende des Bewilligungszeitraums“, „Voraussichtliches Ende/Beginn“)
  var monat = function (v) { var m = /^(\d{1,2})\.(20\d{2})$/.exec(txt(v)); return m && +m[1] >= 1 && +m[1] <= 12 ? ('0' + +m[1]).slice(-2) + '.' + m[2] : ''; };
  // vergangen: Datum darf nicht nach dem Stichtag liegen
  var datum = function (v, vergangen, tag) { var d = K().datum(v); return d && vergangen && tag && d.split('.').reverse().join('-') > tag ? '' : d; };
  var inland = function (v) { return /^(deutschland|brd|bundesrepublik( deutschland)?)$/i.test(txt(v)); };
  var frisch = function (stand, tag) { var m = /^(\d{4}-\d{2})-\d{2}$/; return m.test(String(stand || '')) && m.test(String(tag || '')) && stand <= tag && stand.slice(0, 7) === tag.slice(0, 7); };
  var UNBEKANNT = 'weissnicht'; // Antwort „Weiß ich nicht“ zu Menschen außerhalb des Haushalts: Feld leer, steht in vonHand()
  var iso = function (d) { return d.split('.').reverse().join('-'); };

  // ---------- Fragen je Anlage ----------
  // art: jn (Ja/Nein-Knopf „feld“) | kreuz (ja = Kreuz „feld“) | wahl (kreuze: Antwort → Ankreuzfeld) | bg (Kennung einer Person der Bedarfsgemeinschaft, feld: [Vorname, Nachname]) |
  // text (re: nur in dieser Form) | datum (termin: heute oder später, bis 3 Wochen vorbei) | monat (kuenftig: nicht vor dem laufenden Monat) | betrag | plz. selbst: Fragetext, wenn es um die antragstellende Person geht. wenn(w, x): nur dann gilt die Frage; w(id) = geprüfte Antwort einer anderen Frage (leer, wenn diese nicht gilt).
  // hand: darf leer bleiben und steht dann als dieser Schlüssel in vonHand()
  var ist = function (id, v) { return function (w) { return w(id) === v; }; };
  function vertretung(mitJugendamt) {
    var k = { anwalt: 'chbxVertretungRechtsanwalt', betreuer: 'chbxVertretungBetreuer', sonstige: 'chbxVertretungSonstigeStelle' }, da = ist('vertretung', 'ja'); if (mitJugendamt) k.jugendamt = 'chbxVertretungJugendamt';
    return [
      { id: 'vertretung', art: 'jn', feld: 'rbtnVertretung', frage: 'Vertritt euch gerade jemand in einem laufenden Unterhaltsverfahren?' },
      { id: 'vertretungDurch', art: 'wahl', kreuze: k, wenn: da, frage: 'Wer vertritt euch?' },
      { id: 'vertretungName', art: 'text', feld: 'txtfVertretungName', wenn: da, frage: 'Name der Vertretung' }, { id: 'vertretungStr', art: 'text', feld: 'txtfVertretungStr', wenn: da, frage: 'Straße' },
      { id: 'vertretungNr', art: 'text', feld: 'txtfVertretungHausNr', wenn: da, frage: 'Hausnummer' }, { id: 'vertretungPlz', art: 'plz', feld: 'txtfVertretungPlz', wenn: da, frage: 'Postleitzahl' },
      { id: 'vertretungOrt', art: 'text', feld: 'txtfVertretungOrt', wenn: da, frage: 'Ort' }];
  }
  // Name und letzte bekannte Anschrift eines Menschen außerhalb. v = Vorsilbe der Fragen, f = Vorsilbe der Felder, geb = Feld für das Geburtsdatum
  function aussen(v, f, geb, wenn) {
    var land = function (w, x) { return (!wenn || wenn(w, x)) && !(w(v + 'Land') && !inland(w(v + 'Land'))); };
    return [
      { id: v + 'Vor', art: 'text', feld: 'txtf' + f + 'Vorname', wenn: wenn, frage: 'Vorname' }, { id: v + 'Nach', art: 'text', feld: 'txtf' + f + 'Nachname', wenn: wenn, frage: 'Nachname' },
      { id: v + 'Geb', art: 'datum', vergangen: true, feld: geb, wenn: wenn, frage: 'Geburtsdatum' }, { id: v + 'GebName', art: 'text', feld: 'txtf' + f + 'GebName', wenn: wenn, hand: 'geburtsnameAussen', frage: 'Früherer Name (nur, wenn anders)' },
      { id: v + 'Str', art: 'text', feld: 'txtf' + f + 'Str', wenn: wenn, frage: 'Letzte bekannte Adresse: Straße' }, { id: v + 'Nr', art: 'text', feld: 'txtf' + f + 'HausNr', wenn: wenn, frage: 'Hausnummer' },
      { id: v + 'Plz', art: 'plz', feld: 'txtf' + f + 'Plz', wenn: land, frage: 'Postleitzahl' }, { id: v + 'Ort', art: 'text', feld: 'txtf' + f + 'Ort', wenn: wenn, frage: 'Ort' },
      { id: v + 'Land', art: 'text', feld: 'txtf' + f + 'Land', wenn: wenn, frage: 'Land' }, { id: v + 'Bei', art: 'text', feld: 'txtarea' + f + 'Anschrift', wenn: wenn, hand: 'wohnhaftBeiAussen', frage: 'Wohnt bei (nur, wenn bekannt)' }].map(function (q) { q.unbekannt = true; return q; });
  }
  function elternteil(v, f, satz, selbst) {
    var da = function (w) { return /^(bekannt|verstorben)$/.test(w(v + 'Stand')); };
    return [{ id: v + 'Stand', art: 'wahl', kreuze: { unbekannt: 'chbx' + f + 'Unbekannt', bekannt: 'chbx' + f + 'Bekannt', verstorben: 'chbx' + f + 'Verstorben' }, frage: satz, selbst: selbst }].concat(aussen(v, f, 'date' + f + 'GebDatum', da));
  }
  function unterhalt(frage) {
    return [
      { id: 'unterhalt', art: 'jn', feld: 'rbtnUH', frage: frage }, { id: 'unterhaltBetrag', art: 'betrag', feld: 'numfUHZahlung', wenn: ist('unterhalt', 'ja'), frage: 'Wie viel Unterhalt kommt wirklich jeden Monat?' },
      { id: 'vereinbarung', art: 'jn', feld: 'rbtnUHVereinbarung', frage: 'Gibt es etwas Schriftliches über den Unterhalt (Vereinbarung, Titel oder Beschluss)?' },
      { id: 'vereinbartBetrag', art: 'betrag', feld: 'numfUHZahlungVereinbart', wenn: ist('vereinbarung', 'ja'), frage: 'Welcher Betrag steht dort im Monat?' }];
  }
  var offenGetrennt = function (w, x) { return x.p.familienstand === 'getrennt'; }, nichtEhelich = ist('elternEhe', 'nein'), ohneVater = function (w) { return w('elternEhe') === 'nein' && w('vaterschaft') === 'nein'; }, lernt = function (w, x) { return x.jn('schueler') === 'ja'; };
  // UH2: Fragen zum Vater erst, wenn klar ist, dass er nicht hier lebt
  function nurAussen(l) { return l.map(function (q) { var alt = q.wenn; q.wenn = function (w, x) { return (!x.vaterMoeglich || w('vaterHier') === 'nein') && (!alt || alt(w, x)); }; return q; }); }
  var vaterDa = function (w) { return /^(bekannt|verstorben)$/.test(w('vaStand')); }, TAGMONAT = /^(0?[1-9]|[12]\d|3[01])\.(0?[1-9]|1[0-2])\.?$/, wann = function (v) { return ist('wann', v); };
  var FRAGEN = {
    ALLGEMEIN: [ // Fragen, die zu keinem einzelnen Feld gehören
      { id: 'person', art: 'jn', frage: 'Ist das noch dieselbe Person?' }, // dieselbePerson()
      { id: 'verwandt', art: 'jn', frage: 'Ist die Person mit jemandem von euch verwandt oder verschwägert?' },
      { id: 'elternWie', art: 'wahl', kreuze: {}, frage: 'Hat dieses Kind dieselben Eltern wie …?' }, // Antworten: elternWahl() oder 'andere'; setzen mit gleicheEltern()
      { id: 'elternPruefen', art: 'jn', frage: 'Stimmen diese Angaben zu den Eltern auch für dieses Kind?' }, // „ja“ = bestaetige()
      { id: 'stand', art: 'jn', frage: 'Sind diese Angaben noch aktuell?' }], // „ja“ = bestaetige()
    // e1 = „der eine Elternteil“ (Nr. 8 bis 18), e2 = „der andere Elternteil“ (Nr. 19 bis 29)
    UH3: elternteil('e1', 'Eltern', 'Was weißt du über den einen Elternteil?', 'Was weißt du über deine Mutter oder deinen Vater?').concat(elternteil('e2', 'Eltern2', 'Was weißt du über den anderen Elternteil?', 'Was weißt du über deinen anderen Elternteil?'), [
      { id: 'elternEhe', art: 'jn', feld: 'rbtnUHBElternVerheiratet', frage: 'Waren die Eltern bei der Geburt miteinander verheiratet?' },
      { id: 'vaterschaft', art: 'jn', feld: 'rbtnUHBVaterschaft', wenn: nichtEhelich, frage: 'Wurde die Vaterschaft anerkannt oder vom Gericht festgestellt?' },
      { id: 'vaterschaftAm', art: 'datum', vergangen: true, feld: 'dateUHBVaterschaft', wenn: function (w) { return nichtEhelich(w) && w('vaterschaft') === 'ja'; }, frage: 'An welchem Tag?' },
      { id: 'verfahren', art: 'jn', feld: 'rbtnUHBVerfahren', wenn: ohneVater, frage: 'Läuft ein Verfahren, um die Vaterschaft festzustellen?' },
      { id: 'verfahrenGericht', art: 'text', feld: 'txtfUHBVerfahrenGericht', wenn: function (w) { return ohneVater(w) && w('verfahren') === 'ja'; }, frage: 'Welches Gericht?' },
      { id: 'verfahrenJugendamt', art: 'text', feld: 'txtfUHBVerfahrenJugendamt', wenn: function (w) { return ohneVater(w) && w('verfahren') === 'ja'; }, frage: 'Welches Jugendamt?' },
      // Nr. 36: bei Kindern und Stiefkindern im Haushalt dieselbe Tatsache wie WEP Nr. 28/KI Nr. 24 → aus der Akte; sonst eigene Frage
      { id: 'wechsel', art: 'jn', feld: 'rbtnWechselmodell', wenn: function (w, x) { return x.alter !== null && x.alter < 18 && !x.imHaushalt; }, frage: 'Lebt die Person regelmäßig abwechselnd bei beiden Eltern?' }],
    unterhalt('Kommt regelmäßig Unterhalt an, als Geld, Taschengeld oder in Sachen?'), [
      { id: 'vorschuss', art: 'jn', feld: 'rbtnUHVS', frage: 'Zahlt das Jugendamt gerade Unterhaltsvorschuss?' },
      { id: 'vorschussAntrag', art: 'jn', feld: 'rbtnUHVSBeantragt', wenn: ist('vorschuss', 'nein'), frage: 'Wurde Unterhaltsvorschuss beantragt?' },
      { id: 'vorschussEnde', art: 'jn', feld: 'rbtnUHVSEingestellt', wenn: ist('vorschuss', 'nein'), frage: 'Wurde der Unterhaltsvorschuss abgelehnt oder beendet?' }],
    vertretung(true), [
      { id: 'lernort', art: 'wahl', kreuze: { schule: '', ausbildung: '' }, wenn: lernt, frage: 'Schule oder Ausbildung/Studium?' }, // steuert nur Nr. 52 und 53
      { id: 'schule', art: 'text', feld: 'txtfSchuleName', wenn: lernt, frage: 'Name der Schule oder Hochschule' }, { id: 'beruf', art: 'text', feld: 'txtfAusbildungsberuf', wenn: function (w, x) { return lernt(w, x) && w('lernort') === 'ausbildung'; }, frage: 'Welcher Beruf oder welches Fach?' },
      { id: 'schuleEnde', art: 'monat', kuenftig: true, feld: 'txtfSchuleEnde', wenn: lernt, frage: 'Wann endet das voraussichtlich? (Monat.Jahr)' },
      { id: 'ausbildungGeplant', art: 'jn', feld: 'rbtnAusbildung', frage: 'Beginnt die Person voraussichtlich eine Ausbildung oder ein Studium?' },
      { id: 'ausbildungAb', art: 'monat', kuenftig: true, feld: 'txtfAusbildungBeginn', wenn: ist('ausbildungGeplant', 'ja'), frage: 'Ab wann? (Monat.Jahr)' }]),
    UH1: [
      // „Seit wann“ in der Akte kann noch die Trennung meinen: Tag der Scheidung immer eigens fragen
      { id: 'scheidungAm', art: 'datum', vergangen: true, wenn: function (w, x) { return /^(geschieden|aufgehoben)$/.test(x.p.familienstand); }, frage: 'An welchem Tag wurde die Ehe geschieden oder die Partnerschaft aufgehoben?' },
      { id: 'eheSeit', art: 'datum', vergangen: true, feld: 'dateUHBVerheiratet', wenn: offenGetrennt, vorTrennung: true, frage: 'Seit wann verheiratet oder verpartnert?' },
      { id: 'scheidungsantrag', art: 'kreuz', feld: 'chbxUHBScheidungAntrag', wenn: offenGetrennt, frage: 'Ist die Scheidung oder Aufhebung schon beantragt?' },
      { id: 'scheidungsantragAm', art: 'datum', vergangen: true, feld: 'dateUHBScheidungAntrag', wenn: function (w, x) { return offenGetrennt(w, x) && w('scheidungsantrag') === 'ja'; }, frage: 'Wann beantragt?' },
      { id: 'exVerstorben', art: 'kreuz', feld: 'chbxUHBEheVerstorben', frage: 'Ist die frühere Partnerin oder der frühere Partner verstorben?' }
    ].concat(aussen('ex', 'UHBEhe', 'dataUHBEheGebDatum'), unterhalt('Kommt Unterhalt an, als Geld oder zum Beispiel durch kostenloses Wohnen?'), vertretung(false)),
    VE: [
      { id: 'partner', art: 'jn', feld: 'rbtnPartner', wenn: function (w, x) { return x.p.rolle !== 'partner'; }, frage: 'Ist die Person deine Partnerin oder dein Partner?' },
      { id: 'ueberEinJahr', art: 'jn', feld: 'rbtnGleicherHaushalt', frage: 'Wohnt ihr schon länger als ein Jahr zusammen?' }, { id: 'gemeinsamesKind', art: 'jn', feld: 'rbtnGemeinsamesKind', frage: 'Wohnt ihr mit einem gemeinsamen Kind zusammen?' },
      { id: 'versorgen', art: 'jn', feld: 'rbtnAngehoeriger', frage: 'Versorgt ihr zusammen ein Kind oder Angehörige im Haushalt?' }, { id: 'verfuegen', art: 'jn', feld: 'rbtnVermoegen', frage: 'Darfst du über das Einkommen oder das Vermögen der Person verfügen?' },
      // Nr. 13: Wer eine Frage mit „ja“ beantwortet, kann der Vermutung widersprechen (Abschnitt C). Nur eigene Worte
      { id: 'gruende', art: 'text', feld: 'txtfEinstehensgemeinschaft', hand: 'gruende', wenn: function (w, x) { return x.p.rolle === 'partner' || ['partner', 'ueberEinJahr', 'gemeinsamesKind', 'versorgen', 'verfuegen'].some(function (y) { return w(y) === 'ja'; }); }, frage: 'Seht ihr euch nicht als Paar, das füreinander einsteht? Dann schreib auf, warum.' }],
    UH2: [{ id: 'vaterHier', art: 'jn', wenn: function (w, x) { return x.vaterMoeglich; }, frage: 'Wohnt der Vater des ungeborenen Kindes hier bei euch?' }].concat(nurAussen([
      { id: 'termin', art: 'datum', termin: true, feld: 'dateBGEntbindung', frage: 'Wann soll das Kind zur Welt kommen?' }].concat(elternteil('va', 'Kindsvater', 'Was weißt du über den Vater des ungeborenen Kindes?'), [
      { id: 'anerkannt', art: 'jn', feld: 'rbtnVaterschaft', wenn: vaterDa, frage: 'Ist die Vaterschaft für das ungeborene Kind schon anerkannt?' }, { id: 'anerkanntAm', art: 'datum', vergangen: true, feld: 'dateVaterschaft', wenn: function (w) { return vaterDa(w) && w('anerkannt') === 'ja'; }, frage: 'An welchem Tag?' },
      { id: 'unterhalt', art: 'jn', feld: 'rbtnUH', wenn: vaterDa, frage: 'Zahlt der Vater schon jetzt Unterhalt für die schwangere Person, oder gibt er Sachen?' }, { id: 'bar', art: 'kreuz', feld: 'chbxUHBarunterhalt', wenn: function (w) { return vaterDa(w) && w('unterhalt') === 'ja'; }, frage: 'Zahlt er Geld?' },
      { id: 'barBetrag', art: 'betrag', feld: 'numfUHBarunterhalt', wenn: function (w) { return vaterDa(w) && w('unterhalt') === 'ja' && w('bar') === 'ja'; }, frage: 'Wie viel im Monat?' }, { id: 'ausstattung', art: 'kreuz', feld: 'chbxUHAusstattung', wenn: function (w) { return vaterDa(w) && w('unterhalt') === 'ja'; }, frage: 'Säuglingserstausstattung?' },
      { id: 'kleidung', art: 'kreuz', feld: 'chbxUHBekleidung', wenn: function (w) { return vaterDa(w) && w('unterhalt') === 'ja'; }, frage: 'Schwangerschaftsbekleidung?' }], vertretung(true)))),
    BB: [
      { id: 'bedarf', art: 'text', feld: 'txtAreaBGBedarf', frage: 'Welchen unabweisbaren besonderen Bedarf möchtest du beantragen?' },
      { id: 'wann', art: 'wahl', kreuze: { einmal: 'chbxBedarfEinmalig', monat: 'chbxBedarfMonatlich', viertel: 'chbxBedarfVierteljaehrlich', halb: 'chbxBedarfHalbjaehrlich', anders: 'chbxBedarfZahlungsrhythmus' }, frage: 'Wann entsteht der Bedarf?' },
      { id: 'einmalAm', art: 'monat', feld: 'dateBedarfEinmalig', wenn: wann('einmal'), frage: 'In welchem Monat?' }, { id: 'monatAm', art: 'text', re: TAGMONAT, feld: 'dateBedarfMonatlich', wenn: wann('monat'), frage: 'Monatlich zum (TT.MM)' },
      { id: 'viertelAm', art: 'text', re: TAGMONAT, feld: 'dateBedarfVierteljaehrlich', wenn: wann('viertel'), frage: 'Vierteljährlich zum (TT.MM)' }, { id: 'halbAm', art: 'text', re: TAGMONAT, feld: 'dateBedarfHalbjaehrlich', wenn: wann('halb'), frage: 'Halbjährlich zum (TT.MM)' },
      { id: 'andersWie', art: 'text', feld: 'txtfBedarfZahlungsrhythmus', wenn: wann('anders'), frage: 'Wie oft?' },
      { id: 'grund', art: 'text', frage: 'Weshalb entsteht der Bedarf?' }, { id: 'darlehen', art: 'text', wenn: wann('einmal'), frage: 'Weshalb ist ein Darlehen über das Jobcenter nicht möglich?' }, // Nr. 10: ein Feld für beides → eintraege()
      { id: 'fest', art: 'jn', feld: 'rbtnBedarfHoeheFest', frage: 'Steht die Höhe schon fest?' }, { id: 'hoehe', art: 'betrag', feld: 'txtfBedarfHoehe', wenn: ist('fest', 'ja'), frage: 'Wie hoch ist der Bedarf?' },
      { id: 'vorschuss', art: 'jn', feld: 'rbtnBedarfVorschuss', frage: 'Brauchst du einen Vorschuss?' }, { id: 'vorschussHoehe', art: 'betrag', feld: 'txtfBedarfVorschussHoehe', wenn: ist('vorschuss', 'ja'), frage: 'Wie hoch soll der Vorschuss sein?' },
      { id: 'mehrBedarf', art: 'jn', frage: 'Gibt es noch einen anderen besonderen Bedarf?' }], // der Vordruck hat nur Platz für einen
    HG: [
      { id: 'mitWem', art: 'bg', feld: ['txtfBGVorname', 'txtfBGNachname'], wenn: function (w, x) { return !x.imHaushalt; }, frage: 'Mit wem von euch ist die Person verwandt?' },
      { id: 'verhaeltnis', art: 'text', feld: 'txtfVerwandschaftsverhaeltnis', wenn: function (w, x) { return !x.imHaushalt; }, frage: 'Wie ist sie verwandt? Zum Beispiel Mutter, Bruder, Schwiegervater' },
      { id: 'hilfe', art: 'jn', feld: 'rbtnUnterstuetzung', frage: 'Gibt die Person jemandem von euch Geld, zum Beispiel Haushaltsgeld?' }, { id: 'hilfeWer', art: 'bg', feld: ['txtfUnterstuetzterVorname', 'txtfUnterstuetzterNachname'], wenn: ist('hilfe', 'ja'), frage: 'Wer von euch bekommt es?' },
      { id: 'hilfeBetrag', art: 'betrag', feld: 'numfUnterstuetzung', wenn: ist('hilfe', 'ja'), frage: 'Wie viel?' }, { id: 'hilfeWann', art: 'text', feld: 'txtfZahlungsrhythmus', wenn: ist('hilfe', 'ja'), frage: 'Wie oft? Zum Beispiel monatlich' },
      { id: 'wohnungInhaber', art: 'jn', feld: 'rbtnUnterkunftEigentuemer', frage: 'Gehört der Person die Wohnung, oder hat sie die Wohnung gemietet?' },
      { id: 'wohntKostenlos', art: 'jn', feld: 'rbtnUnterkunftKostenlos', wenn: ist('wohnungInhaber', 'nein'), frage: 'Wohnt die Person kostenlos in der Wohnung?' },
      { id: 'beteiligung', art: 'betrag', feld: 'numfUnterkunftKostenBeteiligung', wenn: ist('wohntKostenlos', 'nein'), frage: 'Wie viel zahlt sie im Monat für die Wohnung?' },
      { id: 'wirKostenlos', art: 'jn', feld: 'rbtnBGUnterkunftKostenlos', wenn: ist('wohnungInhaber', 'ja'), frage: 'Wohnt ihr kostenlos bei der Person?' },
      { id: 'wirZahlen', art: 'betrag', feld: 'numfUnterkunftKosten', wenn: ist('wirKostenlos', 'nein'), frage: 'Wie viel zahlt ihr der Person im Monat für die Wohnung?' },
      { id: 'gesamtkosten', art: 'betrag', feld: 'numfUnterkunftGesamtzahlung', hand: 'gesamtkosten', wenn: ist('wirKostenlos', 'nein'), frage: 'Was kostet die ganze Wohnung im Monat? (nur, wenn bekannt)' }],
    SV: [
      { id: 'privat', art: 'jn', feld: 'rbtnPKV', frage: 'Ist die Person privat krankenversichert, oder war sie es zuletzt?' }, { id: 'hauptberuflichSelbst', art: 'jn', feld: 'rbtnSelbstaendig', frage: 'Ist die Person hauptberuflich selbständig, oder war sie es zuletzt?' },
      { id: 'beihilfe', art: 'jn', feld: 'rbtnBeihilfe', frage: 'Ist oder war die Person zuletzt als Beamtin, Beamter, Soldatin oder Soldat abgesichert (Beihilfe)?' },
      { id: 'versicherungsfrei', art: 'jn', feld: 'rbtnVersFrei', wenn: function (w, x) { return x.alter !== null && x.alter >= 55; }, // Nr. 11 nur nach vollendetem 55. Lebensjahr
        frage: 'War die Person in den letzten fünf Jahren nicht gesetzlich versichert und davon mindestens zweieinhalb Jahre versicherungsfrei, befreit oder wegen hauptberuflicher Selbständigkeit nicht pflichtversichert?' },
      { id: 'zuschuss', art: 'jn', feld: 'rbtnKVPVZuschuss', frage: 'Willst du einen Zuschuss zu den Beiträgen für Kranken- und Pflegeversicherung beantragen?' }]
  };
  var KOPFPERSON = { UH3: ['txtfUHBVorname', 'txtfUHBNachname', 'dateUHBGebDatum'], UH1: ['txtfUHBVorname', 'txtfUHBNachname', 'dateUHBGebDatum'], VE: ['txtfVerwandterVorname', 'txtfVerwandterNachname', 'dateVerwandterGebDatum'],
    HG: ['txtfDritteVorname', 'txtfDritteNachname'], SV: ['txtfBGVorname', 'txtfBGNachname', 'dateBGGebDatum'], UH2: ['txtfBGVorname', 'txtfBGNachname', 'dateBGGebDatum'], BB: ['txtfBGVorname', 'txtfBGNachname', 'dateBGGebDatum'] };

  // ---------- Ablage: Antworten hängen am Menschen, nicht an der Zeile ----------
  function wem(a, id) { return (a.personen || []).filter(function (p) { return p.id === id; })[0]; }
  // Dieselbe Person: gleicher Name, gleicher Vorname oder alter Name im neuen enthalten (Heirat, Doppelname, nachgetragener Nachname)
  // Leere Karte oder Vorname noch nicht da (wer() liefert „ “ oder „ beispiel“): Nachgetragenes ist kein Wechsel
  function verwandterName(alt, neu) { alt = alt.trim(); neu = neu.trim(); return alt === neu || alt.split(' ')[0] === neu.split(' ')[0] || (' ' + neu + ' ').indexOf(' ' + alt + ' ') >= 0 || !alt; }
  // Möglicher Wechsel: anderer Name und Geburtsdatum anders oder offen → sperren und fragen (id 'person', dieselbePerson()), nie still löschen
  // Auch bei gleichem Namen (Vater und Sohn): Jahr anders oder zwei von Tag, Monat, Jahr anders. Ein Tippfehler nur im Tag oder Monat fragt nicht
  function anderesGeb(x, y) { var p = K().datum(x), q = K().datum(y); if (!p || !q) return false; p = p.split('.'); q = q.split('.'); return p[2] !== q[2] || (p[0] !== q[0] && p[1] !== q[1]); }
  function fremd(alt, neu) { return !!alt && ((!verwandterName(alt[0], neu[0]) && (alt[1] !== neu[1] || !alt[1])) || anderesGeb(alt[1], neu[1])); }
  // Woran hängt eine Antwort außer an der Person selbst? Merker im Blatt: hierFuer (alle im Haushalt), bgFuer (ohne „andere“), ortFuer (Prüfzahl der Anschrift, nie die Anschrift selbst), partnerFuer. Gesetzt bei jedem
  // Schreiben (ablage, ablageWba); weicht etwas ab, räumt loesen() genau diese Antworten weg. Test über alle Fragen: test/test-antwort-bindung.js
  var HAUS = { UH2: ['vaterHier'], VE: ['gemeinsamesKind', 'versorgen'], HG: ['hilfe', 'hilfeWer', 'hilfeBetrag', 'hilfeWann'], WBA: ['haushaltStimmt', 'absehbar', 'absehbarText', 'vergangen'] },
    BG = { WBA: ['geldStimmt', 'anspruchStimmt', 'vermoegenStimmt', 'kinderEinkommen', 'kinderSozial', 'verschieden', 'andereArt', 'absetzung'] },
    ORT = { HG: ['wohnungInhaber', 'wohntKostenlos', 'beteiligung', 'wirKostenlos', 'wirZahlen', 'gesamtkosten'], WBA: ['haushaltStimmt', 'wohnungStimmt', 'zinsen', 'nebenkostenEigentum', 'heizkostenEigentum'] };
  var MERKER = /^(stand|bez|fam|seit|hierFuer|bgFuer|ortFuer|partnerFuer|elternPruefen)$/;
  function hierLeben(a, i, nurBg) { return a.personen.filter(function (p, j) { return j !== i && !(nurBg && p.rolle === 'andere'); }).map(function (p) { return p.id || '?'; }).sort().join(); }
  function partnerId(a) { var p = a.personen.filter(function (x, i) { return i && x.rolle === 'partner'; })[0]; return p ? p.id || '?' : ''; }
  function ortMerker(a) { var p = a.personen[0] || {}, t = jn((p.jn || {}).keinWohnsitz) !== 'ja' && txt(p.str) && /\d|ohne|keine/i.test(p.str + ' ' + txt(p.nr)) /* Hausnummer nachgetragen ist kein Umzug */ && plz(p.plz) && txt(p.ort) ? GL().schluessel({ str: p.str, nr: p.nr, plz: p.plz, ort: p.ort }) : '', h = 5381; if (!t) return ''; for (var i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) >>> 0; return h.toString(36); }
  function stempel(a, o, v, i) { if (HAUS[v]) o.hierFuer = hierLeben(a, i); if (BG[v]) o.bgFuer = hierLeben(a, i, true); if (ORT[v]) o.ortFuer = ortMerker(a); if (v === 'UH3') o.partnerFuer = partnerId(a); return o; }
  function ohne(o, l) { l.forEach(function (k) { delete o[k]; }); }
  // Die Eltern im Haushalt haben gewechselt: Wer „der eine“ und „der andere“ Elternteil ist, erst wieder bestätigen lassen (elternPruefen); Geld und Vertretung gegenüber dem alten Elternteil außerhalb neu fragen
  function elternNeu(an, u) {
    if (!u) return; if (u.elternWie && u.elternWie !== 'andere') elternVon((an[u.elternWie] || {}).UH3 || {}, u); delete u.elternWie;
    Object.keys(u).forEach(function (k) { if (/^(unterhalt|vereinba|vorschuss|vertretung|wechsel$)/.test(k)) delete u[k]; }); if (Object.keys(u).some(function (k) { return ELTERN.test(k); })) u.elternPruefen = true;
  }
  // jemand: Kennung einer Karte, auf der jetzt ein anderer Mensch steht (Kennungen gleich, Haushalt trotzdem anders)
  function loesen(a, jemand) {
    var an = a.anlagen, ort = ortMerker(a), pa = partnerId(a), fremder = jemand ? wem(a, jemand) : null, blatt = function (o, v, i) {
      if (HAUS[v] && (jemand || (o.hierFuer !== undefined && o.hierFuer !== hierLeben(a, i)))) { ohne(o, HAUS[v]); delete o.hierFuer; }
      if (BG[v] && ((fremder && fremder.rolle !== 'andere') || (o.bgFuer !== undefined && o.bgFuer !== hierLeben(a, i, true)))) { ohne(o, BG[v]); delete o.bgFuer; }
      if (ORT[v] && ort && o.ortFuer !== undefined && o.ortFuer !== ort) { if (o.ortFuer) ohne(o, ORT[v]); o.ortFuer = ort; } // leer: Anschrift erst später eingetragen
    };
    a.personen.forEach(function (p, i) {
      var s = an[p.id]; if (!s) return; Object.keys(HAUS).forEach(function (v) { if (s[v]) blatt(s[v], v, i); });
      if (s.verwandt && (jemand === (a.personen[0] || {}).id || (pa && jemand === pa) || (s.verwandtFuer !== undefined && s.verwandtFuer !== pa))) { delete s.verwandt; delete s.verwandtFuer; }
      if (s.UH3 && p.beziehung === 'partnerkind' && ((pa && jemand === pa) || (s.UH3.partnerFuer !== undefined && s.UH3.partnerFuer !== pa))) { elternNeu(an, s.UH3); delete p.beziehung; }
      if (s.UH3 && s.UH3.partnerFuer !== undefined) s.UH3.partnerFuer = pa; // auch beim eigenen Kind nachführen: Wird es später Kind des neuen Partners, ist das kein zweiter Wechsel
    });
    if (a.wba) blatt(a.wba, 'WBA', -1);
  }
  var ELTERN = /^e[12]/;
  function elternVon(von, nach) { Object.keys(nach).forEach(function (k) { if (ELTERN.test(k)) delete nach[k]; }); Object.keys(von).forEach(function (k) { if (ELTERN.test(k)) nach[k] = von[k]; }); }
  // Person entfernt oder ausdrücklich „nein, jemand anderes“ (jemand = Kennung): alle Antworten zu ihr und Verweise auf sie verwerfen.
  // Ausnahme Eltern eines Geschwisterkinds (elternWie): Angaben übernehmen, aber erst nach „elternPruefen“ eintragen
  function putzen(a, jemand) {
    var an = a.anlagen = a.anlagen || {}, w = a.anlagenWer = a.anlagenWer || {}, w2 = a.wba || {}, weg = function (id) {
      var p = wem(a, id); if (p && id !== jemand) return;
      var eltern = (an[id] || {}).UH3; delete an[id]; delete w[id]; if (p && a.personen[0] === p) { delete a.wba; w2 = {}; } // andere Person stellt den Antrag
      Object.keys(an).forEach(function (x) {
        var h = an[x].HG, u = an[x].UH3; if (h && h.mitWem === id) ohne(h, ['mitWem', 'verhaeltnis']); if (h && h.hilfeWer === id) ohne(h, HAUS.HG); // „Mutter“ und der Betrag gehören zu genau diesem Menschen
        if (u && u.elternWie === id) { delete u.elternWie; elternVon(eltern || {}, u); if (Object.keys(u).some(function (k) { return ELTERN.test(k); })) u.elternPruefen = true; }
      });
      ['lohn', 'leistungen', 'verhaeltnis'].forEach(function (y) { if (w2[y]) delete w2[y][id]; });
      if (p && a.personen[0] === p) a.personen.forEach(function (x, j) { if (j) { delete x.beziehung; delete x.geschwisterArt; var s = an[x.id]; if (s) { ohne(s, ['verwandt', 'verwandtFuer', 'VE', 'HG']); elternNeu(an, s.UH3); } } }); // alles, was „zu mir“ oder „zu euch“ meint
      delete w2.frueher; ['absetzungen', 'ehrenaemter', 'aenderungen'].forEach(function (y) { if (Array.isArray(w2[y])) w2[y] = w2[y].filter(function (z) { return !(z && z.wem === id); }); }); // ganze Zeile: Betrag und Tag gehören zu diesem Menschen
    };
    Object.keys(an).concat(Object.keys(w), Object.keys(w2.lohn || {}), Object.keys(w2.leistungen || {}), Object.keys(w2.verhaeltnis || {}), jemand || []).filter(function (x, i, l) { return l.indexOf(x) === i; }).forEach(weg); loesen(a, jemand);
    return a;
  }
  // Der bestätigte Stand bleibt; nachgetragen wird nur ein sicher zugehöriger Name und ein vorher leeres Geburtsdatum. So fällt auch ein Tausch in zwei Schritten auf
  function merken(a) {
    K().kennungen(a); if (PS()) PS().kartenMerken(a); putzen(a);
    (a.personen || []).forEach(function (p) { var n = K().wer(p), m = a.anlagenWer[p.id]; if (!m) a.anlagenWer[p.id] = n; else if (verwandterName(m[0], n[0])) a.anlagenWer[p.id] = [n[0].trim() ? n[0] : m[0], m[1] || n[1]]; });
    return a;
  }
  function gesperrt(a, i) { var p = a.personen[i]; return !!p && ((!!PS() && PS().unklar(a).indexOf(p.id) >= 0) || fremd((a.anlagenWer || {})[p.id], K().wer(p))); }
  // Antwort auf „Ist das noch dieselbe Person?“: ja = neuer Stand, Antworten bleiben; nein = Antworten zu ihr löschen
  // Anderer Mensch auf der Karte: Alles zum alten löschen, wie es die Frage verspricht (Familienstand, Arbeit, Geld, Ja/Nein-Antworten, Angaben für andere Anträge). Es bleiben nur der neue Name, das neue Geburtsdatum, die Rolle und die Anschrift des Haushalts
  // (nur, wenn es dieselbe ist: Lebt die Person woanders oder ist das offen, war es vielleicht ihre eigene: weg). Geburtsname, Geburtsort, Geburtsland und Staatsangehörigkeit gehören zum alten Menschen und werden neu gefragt (Fund 28.12.2026, test/test-person-felder.js). Besitz steht für alle zusammen: Ja/Nein neu fragen, nur das Auto des alten Menschen fällt weg
  var BLEIBT = /^(id|rolle|vor|nach|geb|lebtWoanders)$/, ANSCHRIFT = /^(str|nr|plz|ort|wohnland)$/;
  function karteLeeren(a, p) {
    var klein = function (v) { return txt(v).toLowerCase(); }, namen = [((a.anlagenWer || {})[p.id] || [])[0]], ps = a.personenStand || {}, ohneFest = jn((p.jn || {}).keinWohnsitz); Object.keys(ps).forEach(function (b) { var k = (ps[b].karten || {})[p.id]; if (k) namen.push(k[0] + ' ' + k[1], k[1] + ', ' + k[0]); }); namen = namen.map(klein).filter(Boolean);
    var geheim = (p.uvg || {}).geheim === 'ja', haus = (a.personen || [])[0], eigene = p !== haus && (p.lebtWoanders === true || (p.kg || {}).beiMir === 'nein' || !GL().anschrift(p, haus)); Object.keys(p).forEach(function (k) { if (!BLEIBT.test(k) && (eigene || !ANSCHRIFT.test(k))) delete p[k]; }); p.jn = {}; if (geheim) p.uvg = { geheim: 'ja', zu: { geheim: { f: ['alt'], t: [] } } }; Object.keys(a.erzeugt || {}).forEach(function (x) { a.erzeugt[x].alt = true; }); // gespeicherte Formulare nennen den alten Menschen (src/antragsweg-app.js prüft jedes nach). „Ort geheim halten“ bleibt, bis es jemand selbst ändert (src/uvg-antrag.js)
    if (ohneFest && p === a.personen[0]) p.jn.keinWohnsitz = ohneFest;
    if (p === a.personen[0]) delete a.bgNr; // die Nummer gehörte zur Bedarfsgemeinschaft des alten Menschen: neu fragen
    if (p.rolle === 'andere') return;
    // Konto, Sparbuch … des alten Menschen: ganz weg. Nur „Ja/Nein“ neu zu fragen genügte nicht, nach „Ja“ standen Bank und Betrag wieder da (Laientest 31.12.2026, Test [besitz-wechsel]). Zeilen ohne Eigentümer gehören bei nur einer Person ihr
    var allein = (a.personen || []).filter(function (y) { return !/^(andere|kindAussen)$/.test(y.rolle); }).length < 2; Object.keys(a.besitz || {}).forEach(function (art) { if (Array.isArray(a.besitz[art])) a.besitz[art] = a.besitz[art].filter(function (z) { return z && !(p.id && z.wem === p.id) && !(allein && !z.wem); }); });
    if (a.vermoegen) a.vermoegen = {}; if (Array.isArray(a.autos)) a.autos = a.autos.filter(function (x) { return !(x && namen.indexOf(klein(x.wem)) >= 0); });
  }
  // Offene Frage „Ist das eine andere Person?“ (src/personen-stand.js passend): auf einer Kopie bleibt von diesen Karten nur, was karteLeeren() übrig lässt. Die Akte selbst bleibt, wie sie ist
  function kartenLeeren(a, ids) {
    (a.personen || []).forEach(function (p) {
      if (ids.indexOf(p.id) < 0) return; var m = [p.mensch, p.hiess, p.ekFuer]; karteLeeren(a, p); ['mensch', 'hiess', 'ekFuer'].forEach(function (k, i) { if (m[i] !== undefined) p[k] = m[i]; });
      if (p === a.personen[0]) PS().zuMirWeg(a); // „mein leibliches Kind“ meint den alten Menschen
    });
  }
  // ---------- Hauptantrag beim Jobcenter (src/akte.js, src/antragsweg.js) ----------
  // Akte aus einer früheren Fassung ohne Merker: Die Seiten werden noch einmal gezeigt (gesehen), gelöscht wird nichts
  var HAUPT = [{ bereich: 'ha', weg: function () { /* bei „Ja“ leert dieselbePerson() die Karte */ } }];
  function hauptOffene(a) { return PS() ? PS().offene(a, HAUPT) : []; }
  function hauptPassend(a) { return PS() ? PS().passend(a, HAUPT) : a; }
  function hauptAufraeumen(a) { if (!PS() || !(a.personen || []).length) return a; K().kennungen(a); if (!(a.personenStand || {}).ha && a.gesehen) Object.keys(a.gesehen).forEach(function (s) { if (!/^(haushalt|beginn|wohnen)$/.test(s)) delete a.gesehen[s]; }); return PS().aufraeumen(a, HAUPT); }
  // Dieselbe Antwort gilt auch für Kindergeld, Kinderzuschlag usw. (src/personen-stand.js), damit dort nicht noch einmal gefragt und nichts neu Beantwortetes gelöscht wird
  function dieselbePerson(a, person, ja) { var p = K().kennungen(a).personen[person || 0]; a.anlagenWer = a.anlagenWer || {}; if (ja) K().menschGleich(p, a.anlagenWer[p.id]); else { karteLeeren(a, p); putzen(a, p.id); K().menschNeu(a, p); /* erst leeren, dann die neue Kennung */ } a.anlagenWer[p.id] = K().wer(p); if (PS()) { if (ja) PS().antworte(a, p.id, false); else PS().andererMensch(a, p.id); } return a; }
  // Antwort kam aus Kindergeld, Kinderzuschlag usw.: „andere Person“ gilt hier immer, auch bei gleichem Geburtsdatum; „nur berichtigt“ nur, wenn dieses Blatt sonst selbst fragen würde
  function antwortPerson(a, person, ja) { K().kennungen(a); if (!PS()) return dieselbePerson(a, person, ja); PS().vorAntwort(a, a.personen[person || 0].id, ja); return PS().mitStand(a, function () { dieselbePerson(a, person, ja); }); }
  function vonAussen(a, id, ja) { var i = a.personen.map(function (p) { return p.id; }).indexOf(id); if (i >= 0 && (!ja || ((a.anlagenWer || {})[id] && gesperrt(a, i)))) dieselbePerson(a, i, ja); }
  function aufraeumen(a) { return a.anlagenWer || a.wba ? merken(a) : a; }
  // Personen, deren offene Frage ein Blatt sperrt: antragstellende Person, die Person selbst und alle, auf die das Blatt verweist
  function sperren(a, v, i) {
    if (v === 'WBA') return a.personen.map(function (p, j) { return j; }).filter(function (j) { return gesperrt(a, j); }); var u = PS() ? PS().unklar(a) : []; // offene Personenfrage: sperrt jedes Blatt
    var p = a.personen[i] || {}, o = (a.anlagen[p.id] || {})[v] || {}, l = [0, i, i ? elternIndex(a, p) : 0]; [o.mitWem, o.hilfeWer, o.elternWie].forEach(function (id) { l.push(a.personen.indexOf(wem(a, id))); });
    if (v === 'UH2' && o.hierFuer) l = l.concat(a.personen.map(function (x, j) { return j; })); // „Wohnt der Vater hier?“ meint alle im Haushalt
    return l.filter(function (j, k) { return j >= 0 && l.indexOf(j) === k && gesperrt(a, j); }).concat(a.personen.map(function (x, j) { return j; }).filter(function (j) { return l.indexOf(j) < 0 && u.indexOf(a.personen[j].id) >= 0; }));
  }
  function personFragen(l) { return l.map(function (j) { return { id: 'person', seite: 'haushalt', person: j, grund: 'personenwechsel' }; }); }
  function personOffen(a) { if (!PS()) return []; var u = PS().unklar(a); return personFragen(a.personen.map(function (p, j) { return j; }).filter(function (j) { return u.indexOf(a.personen[j].id) >= 0; })); } // auch, solange noch gar kein Blatt nötig ist
  function ablage(a, person, vordruck, tag) {
    merken(a); var p = a.personen[person || 0], s = a.anlagen[p.id] = a.anlagen[p.id] || {}; if (!vordruck) return s;
    var o = s[vordruck] = s[vordruck] || {}; if (!Object.keys(o).some(function (k) { return !MERKER.test(k); })) { o.stand = tag; o.bez = p.beziehung || ''; }
    return stempel(a, o, vordruck, person || 0);
  }
  // „Stimmt noch“ zu einer Anlage bzw. zu übernommenen Eltern
  function bestaetige(a, vordruck, person, tag) {
    if (vordruck === 'WBA') return wbaBestaetigen(a, tag);
    var k = sauber(a), i = person || 0, p = k.personen[i], st = vordruck === 'UH3' && p && noetig(k, 'UH3', i, tag) ? stand(k, 'UH3', i, tag) : null, o = ablage(a, i, vordruck, tag); o.stand = tag;
    if (st && st.alt) return o; // die übernommenen Eltern sind dann noch nicht gezeigt worden
    if (st && st.waise) { elternVon(st.o, o); delete o.elternWie; } if (st && st.pruefen && !o.elternWie) o.elternWie = 'andere'; delete o.elternPruefen; o.bez = (p || {}).beziehung || ''; return o;
  }
  // Dieselben Eltern wie ein anderes Kind (Kennung) oder 'andere'. Eigene Angaben verschwinden, sonst kämen sie später unbemerkt zurück
  function gleicheEltern(a, person, wie, tag) { var o = ablage(a, person, 'UH3', tag); if (wie !== o.elternWie || o.elternPruefen || o.bez !== (a.personen[person].beziehung || '')) { elternVon({}, o); delete o.elternPruefen; } o.elternWie = wie; o.bez = a.personen[person].beziehung || ''; return o; }
  // WBA: Im neuen Kalendermonat bleibt alles gespeichert, gilt aber erst wieder nach bestaetige(a, 'WBA', 0, tag). Einzelne Antworten lassen sich vorher ändern
  function wbaLeer(w) { return !w || !Object.keys(w).some(function (k) { return !/^(stand|frueher|endeStand|endeFest|hierFuer|bgFuer|ortFuer)$/.test(k); }); }
  // endeStand = Ende des Bescheids beim letzten gültigen Stand. Im neuen Monat festgehalten, bevor die Person etwas ändert
  function ablageWba(a, tag) {
    merken(a); var w = a.wba = a.wba || {}; if (wbaLeer(w)) w.stand = tag;
    if (frisch(w.stand, tag)) w.endeStand = txt(w.ende); else if (!w.endeFest) { w.endeStand = w.endeStand || txt(w.ende); w.endeFest = true; } return stempel(a, w, 'WBA', -1);
  }
  // Was nur zu einem Bewilligungszeitraum gehört: für den nächsten Antrag immer neu fragen. Die alten Antworten liegen in a.wba.frueher und werden nie eingetragen
  var ZEITRAUM = ['ende', 'haushaltStimmt', 'wohnungStimmt', 'geldStimmt', 'anspruchStimmt', 'vermoegenStimmt', 'absetzung', 'absetzungen', 'ehrenaemter', 'absehbar', 'absehbarText', 'vergangen', 'aenderungen'];
  function neuerZeitraum(w) { var alt = {}; ZEITRAUM.forEach(function (k) { if (k in w) { alt[k] = w[k]; delete w[k]; } }); if (Object.keys(alt).length) w.frueher = alt; delete w.endeStand; delete w.endeFest; }
  // Aufrufen, sobald ein WBA abgegeben ist oder der nächste beginnt. Lohn, Leistungen usw. bleiben und werden mit „stand“ bestätigt
  function neuerWba(a, tag) { var w = ablageWba(a, tag); neuerZeitraum(w); if (wbaLeer(w)) w.stand = tag; else delete w.stand; return w; }
  var monatNr = function (t) { return +t.slice(0, 4) * 12 + +t.slice(5, 7); }, endeNr = function (v) { var m = monat(v); return m ? monatNr(m.slice(3) + '-' + m.slice(0, 2)) : 0; };
  // Neuer Zeitraum: späteres Ende als beim letzten Stand eingetragen; oder altes Ende seither verstrichen; oder es war schon abgelaufen (verspäteter Antrag) bzw. offen und der Stand ist zwei Monate alt
  function zeitraumVorbei(w, tag) {
    if (frisch(w.stand, tag) || !/^\d{4}-\d{2}/.test(String(w.stand || ''))) return false;
    var alt = endeNr(w.endeStand || (w.endeFest ? '' : w.ende)), neu = endeNr(w.ende), jetzt = monatNr(tag), von = monatNr(w.stand); if (alt && neu > alt) return true;
    return (alt < jetzt && !!alt && alt >= von) || ((alt < jetzt || !w.endeStand) && jetzt - von >= 2);
  }
  // Was zum alten Zeitraum gehört, weglegen; ein schon eingetragenes neues Ende bleibt
  function wbaBestaetigen(a, tag) {
    merken(a); var w = a.wba = a.wba || {}, alt = w.endeStand, neu = w.ende;
    if (zeitraumVorbei(w, tag)) { neuerZeitraum(w); if (alt ? txt(neu) !== alt : endeNr(neu) >= monatNr(tag)) { w.ende = neu; if (w.frueher) w.frueher.ende = alt || ''; } }
    // Anderer Monat: Die Seite „stand“ zeigt nur die Einzelantworten. Zuhause, Geld und Besitz bestätigt die Person auf ihren eigenen Seiten, dort stehen die Werte (Fund 25.12.2026)
    if (!frisch(w.stand, tag)) Object.keys(STIMMT).forEach(function (k) { delete w[k]; });
    w.stand = tag; w.endeStand = txt(w.ende); delete w.endeFest; return stempel(a, w, 'WBA', -1);
  }
  function sauber(a) { var k = JSON.parse(JSON.stringify(a || {})); if (!k.personen) k.personen = []; return putzen(K().kennungen(k)); } // Lesen ändert die Akte nie

  // ---------- Kreis der Personen ----------
  function partnerIndex(a) { for (var i = 1; i < a.personen.length; i++) if (a.personen[i].rolle === 'partner') return i; return -1; }
  // Elternteil im Haushalt, der sich sicher aus der Beziehung ergibt (−1 = keiner)
  function elternIndex(a, p) { return p.rolle !== 'kind' ? -1 : p.beziehung === 'leiblich' ? 0 : p.beziehung === 'partnerkind' ? partnerIndex(a) : -1; }
  function sicht(a, i, tag) {
    var p = a.personen[i], e = i ? elternIndex(a, p) : -1;
    return { a: a, p: p, i: i, tag: tag, alter: K().alter(p.geb, tag), vaterMoeglich: i > 0 || partnerIndex(a) > 0, eltern: e, imHaushalt: e >= 0, blatt: K().blatt(p, i, tag), jn: function (id) { return jn((p.jn || {})[id]); } };
  }
  var bgIndex = function (a, id, tag) { for (var i = 0; i < a.personen.length; i++) if (a.personen[i].id === id && K().blatt(a.personen[i], i, tag)) return i; return -1; };

  // UH2: Die Antwort „Wohnt der Vater hier?“ gilt nur für die Menschen, die damals hier lebten (hierFuer). Zieht jemand ein oder aus, wird neu gefragt; steht auf einer Karte jemand anderes, erst „Ist das noch dieselbe Person?“. Nur Kennungen: hierFuer geht mit der Weitergabe mit
  function vaterHier(a, i, wert, tag) { var o = ablage(a, i, 'UH2', tag); o.vaterHier = wert; return o; }
  // „Mit jemandem von euch verwandt?“ hängt an der antragstellenden Person und der Partnerin oder dem Partner
  function verwandt(a, i, wert, tag) { var s = ablage(a, i, '', tag); s.verwandt = wert; s.verwandtFuer = partnerId(a); return s; }
  function vaterGilt(a, i) { var o = (a.anlagen[(a.personen[i] || {}).id] || {}).UH2 || {}; return o.hierFuer === hierLeben(a, i) && !a.personen.some(function (p, j) { return gesperrt(a, j); }) ? jn(o.vaterHier) : ''; }
  // Hauptantrag und „Weitere Anlagen“ zeigen dieselbe Liste: Vater lebt hier → kein UH2; lebt sicher woanders oder niemand sonst kann es sein → ohne „nur, wenn“ (Antwort nur aus diesem Monat)
  function uh2Liste(a, l, tag) {
    a = sauber(a); return l.map(function (f) {
      if (f.vordruck !== 'UH2') return f; var i = f.person || 0, o = (a.anlagen[(a.personen[i] || {}).id] || {}).UH2 || {}, v = i > 0 || partnerIndex(a) > 0 ? (frisch(o.stand, tag) ? vaterGilt(a, i) : '') : 'nein';
      return v === 'ja' ? null : v === 'nein' ? { vordruck: 'UH2', person: i } : { vordruck: 'UH2', person: i, vielleicht: 'wenn der Vater nicht mit im Haushalt lebt' };
    }).filter(Boolean);
  }
  // Formulare des Hauptantrags; für „andere“ Personen entscheidet die Frage „verwandt?“. Antragstellende Person unter 25 mit Verwandten: Eltern gehörten in die
  // Bedarfsgemeinschaft (HA Nr. 80, Anlage WEP) → weiter „?“
  function formulare(a, tag) {
    a = sauber(a); var x = K().alter((a.personen[0] || {}).geb, tag);
    return uh2Liste(a, K().formulare(a, tag), tag).map(function (f) {
      if (f.vordruck === 'UH2') return { vordruck: 'UH2', person: f.person || 0 };
      var p = f.vordruck === '?' && f.person ? a.personen[f.person] : null, v = p && p.rolle === 'andere' ? jn((a.anlagen[p.id] || {}).verwandt) : '';
      return v === 'nein' ? { vordruck: 'VE', person: f.person, vielleicht: 'nur, wenn das Jobcenter danach fragt (zum Beispiel bei WG oder Untermiete)' } : v === 'ja' && x !== null && x >= 25 ? { vordruck: 'HG', person: f.person } : f;
    });
  }
  // Formulare der Weiterbewilligung (WBA Abschnitt F: immer Anlage VM; Nr. 18 EKS, Nr. 25 UF)
  function formulareWba(a, tag) {
    a = sauber(a); var aus = [{ vordruck: 'WBA' }, { vordruck: 'VM' }];
    a.personen.forEach(function (p, i) { var x = sicht(a, i, tag); if (!x.blatt) return; if (x.blatt !== 'KI' && x.jn('selbstJetzt') === 'ja') aus.push({ vordruck: 'EKS', person: i }); if (x.jn('unfall') === 'ja') aus.push({ vordruck: 'UF', person: i }); });
    return aus.concat(unklare(a, tag));
  }
  // Wer gehört noch zur Bedarfsgemeinschaft? Einzige Quelle für sicher(), formulareWba(), fehlende() und vonHand().
  // '?' = nicht sicher (verwandt? offen, Eltern bei Antragstellenden unter 25, mehr Menschen in der Wohnung als erfasst); ve = Mitbewohner, für den nach Anlage VE jemand einsteht
  function unklare(a, tag) {
    var l = formulare(a, tag).filter(function (f) { return f.vordruck === '?'; });
    a.personen.forEach(function (p, i) {
      var an = a.anlagen[p.id] || {}, o = an.VE || {}; if (!i || p.rolle === 'partner' || jn(an.verwandt) === 'ja' || l.some(function (f) { return f.person === i; })) return;
      if (['partner', 'gemeinsamesKind', 'versorgen', 'verfuegen'].some(function (y) { return o[y] === 'ja'; })) l.push({ vordruck: '?', person: i, ve: true });
    });
    return l;
  }
  function noetig(a, v, i, tag) { return formulare(a, tag).filter(function (f) { return f.vordruck === v && f.person === i; })[0] || null; }

  // ---------- Antworten lesen ----------
  function pruefen(q, v, x) {
    if (q.art === 'jn' || q.art === 'kreuz') return jn(v);
    if (q.art === 'wahl') return Object.prototype.hasOwnProperty.call(q.kreuze, v) ? v : '';
    if (q.art === 'bg') return bgIndex(x.a, v, x.tag) >= 0 && v !== x.p.id ? v : '';
    if (q.art === 'datum') { var d = datum(v, q.vergangen, x.tag), t = q.vorTrennung ? K().seit(x.p, x.tag) : ''; if (q.termin && d && x.tag && Date.parse(iso(d)) < Date.parse(x.tag) - 21 * 864e5) return ''; return d && t && iso(d) > iso(t) ? '' : d; }
    if (v === UNBEKANNT && q.unbekannt) return '';
    if (q.art === 'monat') { var mo = monat(v); return mo && q.kuenftig && x.tag && mo.slice(3) + '-' + mo.slice(0, 2) < x.tag.slice(0, 7) ? '' : mo; } // „voraussichtlich“ nie in der Vergangenheit
    return q.art === 'betrag' ? K().betrag(v) : q.art === 'plz' ? plz(v) : q.re ? tagMonat(txt(v), q.re) : txt(v);
  }
  function tagMonat(v, re) { var m = re.exec(v); return m ? ('0' + +m[1]).slice(-2) + '.' + ('0' + +m[2]).slice(-2) : ''; } // BB Nr. 9 (TT.MM)
  // Geschwister mit denselben Eltern: elternWie = Kennung eines früheren Kindes mit gleicher Beziehung und eigener Anlage UH3; 'andere' = andere Eltern
  function elternWahl(a, i, tag, auchAlt) {
    var p = a.personen[i], aus = []; if (!p || p.rolle !== 'kind' || !p.beziehung) return aus;
    for (var j = 1; j < i; j++) { var q = a.personen[j], w = ((a.anlagen || {})[q.id] || {}).UH3 || {}; if (q.rolle === 'kind' && q.beziehung === p.beziehung && (auchAlt || frisch(w.stand, tag)) && noetig(a, 'UH3', j, tag) && (!w.elternWie || w.elternWie === 'andere')) aus.push(q.id); }
    return aus;
  }
  // Alles, was für eine Anlage gilt: { x, w, fragen: [{ q, person }], quelle, wahl }
  function stand(a, v, i, tag) {
    var x = sicht(a, i, tag), o = Object.assign({}, (a.anlagen[x.p.id] || {})[v]), quelle = i, wahl = [], liste = FRAGEN[v], pruefen1 = false, waise = false, quelleAlt = false;
    if (v === 'UH2' && x.vaterMoeglich && !vaterGilt(a, i)) delete o.vaterHier;
    if (v === 'UH3') {
      wahl = elternWahl(a, i, tag); var wie = o.elternWie && o.elternWie !== 'andere' ? o.elternWie : '';
      if (wie) {
        var von = (a.anlagen[wie] || {}).UH3 || {}; waise = elternWahl(a, i, tag, true).indexOf(wie) < 0; quelleAlt = !waise && !frisch(von.stand, tag); elternVon(von, o); // Quelle braucht selbst keine Anlage mehr (waise): Angaben bestätigen lassen
        if (waise) { pruefen1 = Object.keys(o).some(function (k) { return ELTERN.test(k); }); } else quelle = a.personen.indexOf(wem(a, wie));
      }
      if (o.elternPruefen || (o.bez !== undefined && o.bez !== (x.p.beziehung || '') && Object.keys(o).some(function (k) { return ELTERN.test(k); }))) pruefen1 = true;
      if (x.imHaushalt) liste = liste.filter(function (q) { return !/^e1/.test(q.id); }); // „der eine Elternteil“ steht schon in der Akte
    }
    var w = function (id) { var q = liste.filter(function (y) { return y.id === id; })[0]; return !q || (q.wenn && !q.wenn(w, x)) ? '' : pruefen(q, o[id], x); };
    var offen = wahl.length && quelle === i && o.elternWie !== 'andere' && !pruefen1, zu = offen || pruefen1 || quelleAlt, leer = Object.keys(o).every(function (k) { return MERKER.test(k); }); // offen: erst klären, ob es dieselben Eltern sind
    // Derselbe Mensch wäre „der eine“ und „der andere“ Elternteil (zum Beispiel nach geänderter Beziehung)
    var e = x.imHaushalt ? K().wer(a.personen[x.eltern]) : v === 'UH3' ? K().wer({ vor: w('e1Vor'), nach: w('e1Nach'), geb: w('e1Geb') }) : null, e2 = v === 'UH3' ? K().wer({ vor: w('e2Vor'), nach: w('e2Nach'), geb: w('e2Geb') }) : ['', ''];
    var gleich = !!e && !!e[0].trim() && e[0] === e2[0] && (e[1] === e2[1] || !e2[1]), vater = v === 'UH3' && w('vaterschaft') === 'ja' && (w('e1Stand') === 'unbekannt' || w('e2Stand') === 'unbekannt');
    return { x: x, w: w, o: o, quelle: quelle, wahl: wahl, wahlOffen: !!offen, zu: !!zu, pruefen: pruefen1, waise: waise, quelleAlt: quelleAlt, gleich: gleich, vater: vater, alt: !leer && !frisch(o.stand, tag),
      fragen: liste.filter(function (q) { return (!q.wenn || q.wenn(w, x)) && !(zu && ELTERN.test(q.id)); }).map(function (q) { return { q: q, person: /^e[12]/.test(q.id) ? quelle : i }; }) };
  }

  // VE bei Partnerschaft: erst klären, ob verheiratet
  function ungeklaert(a, f) { return !!f.vielleicht && a.personen[f.person].rolle === 'partner'; }
  // ---------- Was fehlt: [{ id, seite, person?, grund? }] ----------
  var GRUND = ['vor', 'nach', 'geb'], ADR = ['str', 'nr', 'plz', 'ort'];
  function grundlage(a, tag, wer, ids) {
    // Angaben, die schon die Akte fragt (gleiche Kennung und Seite wie dort)
    return K().fehlende(a, tag).filter(function (f) { return wer(f) && ids.indexOf(f.id) >= 0; });
  }
  function fehlende(a, v, person, tag) {
    a = sauber(a); if (v === 'WBA') return fehlendeWba(a, tag); if (v === 'VM') return fehlendeVm(a, tag); var i = person || 0, p = a.personen[i]; if (!p) return []; var sp = sperren(a, v, i);
    if (v === '?') return sp.length ? personFragen(sp) : p.rolle === 'andere' && !jn((a.anlagen[p.id] || {}).verwandt) ? [{ id: 'verwandt', seite: 'haushalt', person: i }] : [];
    if (!KOPFPERSON[v]) return []; var f = noetig(a, v, i, tag); if (!f) return sp.length && (a.anlagen[p.id] || {})[v] ? personFragen(sp) : [];
    var aus = grundlage(a, tag, function (y) { return y.person === 0 || y.person === i; }, GRUND); if (sp.length) return aus.concat(personFragen(sp));
    if (ungeklaert(a, f)) return aus.concat(grundlage(a, tag, function (y) { return y.person === 0 || y.person === i; }, ['familienstand'])); // VE: erst klären, ob verheiratet
    var s = stand(a, v, i, tag), x = s.x; if (s.alt) return aus.concat({ id: 'stand', seite: v, person: i, grund: 'veraltet' });
    var da = function (id, seite) { if (!x.jn(id)) aus.push({ id: id, seite: seite, person: i }); };
    if (v === 'VE' && !K().datum(p.geb) && !aus.some(function (y) { return y.id === 'geb' && y.person === i; })) aus.push({ id: 'geb', seite: 'person', person: i }); // die Akte verlangt es bei „andere“ nicht
    if (v === 'UH1' && p.familienstand === 'getrennt' && !K().seit(p, tag)) aus.push({ id: 'getrenntSeit', seite: 'familie', person: i });
    if (v === 'UH3') {
      if (x.imHaushalt) { aus = aus.concat(grundlage(a, tag, function (y) { return y.person === 0; }, ADR)); if (x.eltern) aus = aus.concat(grundlage(a, tag, function (y) { return y.person === x.eltern; }, GRUND)); }
      if (p.rolle === 'kind' && !p.beziehung) aus.push({ id: 'beziehung', seite: 'familie', person: i });
      if (x.imHaushalt && x.alter !== null && x.alter < 18) da('wechselmodell', 'lage'); da('schueler', 'lage');
      if (s.wahlOffen) aus.push({ id: 'elternWie', seite: v, person: i }); if (s.quelleAlt) aus.push({ id: 'stand', seite: v, person: s.quelle, grund: 'veraltet' }); if (s.pruefen) aus.push({ id: 'elternPruefen', seite: v, person: i });
      if (s.gleich && !s.pruefen) aus.push({ id: 'e2Stand', seite: v, person: s.quelle, grund: 'widerspruch' }); if (s.vater) aus.push({ id: 'vaterschaft', seite: v, person: i, grund: 'widerspruch' });
    }
    s.fragen.forEach(function (y) { if (!y.q.hand && !s.w(y.q.id) && !(y.q.unbekannt && s.o[y.q.id] === UNBEKANNT)) aus.push({ id: y.q.id, seite: v, person: y.person }); });
    if (v === 'UH2' && s.w('unterhalt') === 'ja' && ['bar', 'ausstattung', 'kleidung'].every(function (y) { return s.w(y) === 'nein'; })) aus.push({ id: 'unterhalt', seite: v, person: i, grund: 'widerspruch' });
    if (v === 'VE' && p.rolle !== 'partner' && s.w('partner') === 'ja') aus.push({ id: 'partner', seite: v, person: i, grund: 'widerspruch' }); // dann ist die Rolle im Haushalt falsch
    return aus;
  }

  // ---------- Einträge für src/pdf-ausfuellen.js fuellen() ----------
  function schreiber() {
    var aus = []; return { aus: aus, t: function (f, v) { if (v) aus.push({ feld: f, wert: v, aus: 'akte' }); }, x: function (f, an) { if (f && an) aus.push({ feld: f, kreuz: true, aus: 'akte' }); }, k: function (f, v) { if (jn(v)) aus.push({ feld: f, ja: v === 'ja', aus: 'akte' }); } };
  }
  function kopf(s, a) { var ich = a.personen[0]; s.t('txtfPersonVorname', txt(ich.vor)); s.t('txtfPersonNachname', txt(ich.nach)); s.t('datePersonGebDatum', datum(ich.geb)); s.t('txtfBGNr', txt(a.bgNr)); }
  function anschrift(a) { var ich = a.personen[0]; return jn((ich.jn || {}).keinWohnsitz) === 'ja' ? {} : { str: txt(ich.str), nr: txt(ich.nr), plz: plz(ich.plz), ort: txt(ich.ort) }; }
  function eintraege(a, v, person, tag) {
    a = sauber(a); var offen = PS() ? PS().unklar(a) : []; if (offen.length) kartenLeeren(a, offen); /* a ist schon eine Kopie */ if (!a.personen.length) return []; if (v === 'WBA') return eintraegeWba(a, tag); if (v === 'VM') return vmStimmt(a, tag) ? K().eintraege(a, 'VM', 0, tag) : [];
    var i = person || 0, f = KOPFPERSON[v] && a.personen[i] ? noetig(a, v, i, tag) : null; if (!f || ungeklaert(a, f) || sperren(a, v, i).length) return [];
    var s = schreiber(), st = stand(a, v, i, tag); if (st.alt) return []; var x = st.x, p = x.p, kp = KOPFPERSON[v]; if (v === 'UH2' && x.vaterMoeglich && st.w('vaterHier') !== 'nein') return [];
    // Nr. 10 der Anlage BB: Grund und, bei einmaligem Bedarf, warum kein Darlehen geht, in einem Feld; nur beides zusammen
    kopf(s, a); s.t(kp[0], txt(p.vor)); s.t(kp[1], txt(p.nach)); if (kp[2]) s.t(kp[2], datum(p.geb));
    if (v === 'VE') { if (p.rolle === 'partner') s.k('rbtnPartner', 'ja'); else if (st.w('partner') === 'ja') return []; }
    if (v === 'BB' && st.w('grund') && (st.w('wann') !== 'einmal' || st.w('darlehen'))) s.t('txtAreaBedarfGrund', st.w('grund') + (st.w('wann') === 'einmal' ? ' Ein Darlehen ist nicht möglich: ' + st.w('darlehen') : ''));
    if (v === 'HG' && x.imHaushalt) { var mit = a.personen[x.eltern]; s.t('txtfBGVorname', txt(mit.vor)); s.t('txtfBGNachname', txt(mit.nach)); s.t('txtfVerwandschaftsverhaeltnis', 'Kind'); }
    if (v === 'UH1') {
      var g = p.familienstand === 'getrennt', seit = !g ? st.w('scheidungAm') : K().seit(p, tag);
      s.x(g ? 'chbxUHBVerheiratet' : 'chbxUHBScheidung', true); s.t(g ? 'dateUHBGetrennt' : 'dateUHBScheidung', seit);
    }
    if (v === 'UH3') {
      if (x.imHaushalt) {
        var e = a.personen[x.eltern], ad = anschrift(a); s.x('chbxElternBekannt', true); s.t('txtfElternVorname', txt(e.vor)); s.t('txtfElternNachname', txt(e.nach)); s.t('dateElternGebDatum', datum(e.geb)); s.t('txtfElternGebName', txt(e.geburtsname));
        s.t('txtfElternStr', ad.str); s.t('txtfElternHausNr', ad.nr); s.t('txtfElternPlz', ad.plz); s.t('txtfElternOrt', ad.ort);
        if (x.alter !== null && x.alter < 18) s.k('rbtnWechselmodell', x.jn('wechselmodell'));
      }
      s.k('rbtnBerufsausbildung', x.jn('schueler')); // Nr. 51: Schülerin, Studentin oder Auszubildende (HA Nr. 39, WEP Nr. 30, KI Nr. 25)
    }
    st.fragen.forEach(function (y) {
      var q = y.q, w = st.w(q.id); if (!w || !q.feld && !q.kreuze || (st.gleich && /^e2/.test(q.id)) || (st.vater && /^vaterschaft/.test(q.id))) return;
      if (q.art === 'jn') s.k(q.feld, w); else if (q.art === 'kreuz') s.x(q.feld, w === 'ja'); else if (q.art === 'wahl') s.x(q.kreuze[w], true);
      else if (q.art === 'bg') { var b = wem(a, w); s.t(q.feld[0], txt(b.vor)); s.t(q.feld[1], txt(b.nach)); } else s.t(q.feld, w);
    });
    return s.aus;
  }

  // ---------- Von Hand (Schlüssel, Texte in HAND) ----------
  // ergebnis: Rückgabe von fuellen(); nicht Eingetragenes steht als 'zuLang:<Feld>' dabei
  function vonHand(a, v, person, tag, ergebnis) {
    var g = ergebnis || {}, lang = (g.zuLang || []).map(function (y) { return 'zuLang:' + y; }), l = g.leer ? ['ganz', 'unterschrift'] : handListe(sauber(a), v, person, tag); return l.slice(0, -1).concat(lang, l.slice(-1));
  }
  function handListe(a, v, person, tag) {
    if (v === 'WBA') return vonHandWba(a, tag); if (v === 'VM') return vmStimmt(a, tag) ? K().vonHand(a, 'VM', 0, tag).map(function (h) { return K().BESITZLISTE[h.slice(3)] && h.slice(0, 3) === 'zu:' ? 'offen:besitz:' + h.slice(3) : h; }) : ['ganz', 'unterschrift']; // dazu gibt es eine freiwillige Frage
    var i = person || 0, f = KOPFPERSON[v] && a.personen[i] ? noetig(a, v, i, tag) : null, aus = []; if (!f || ungeklaert(a, f) || sperren(a, v, i).length) return ['ganz', 'unterschrift'];
    var st = stand(a, v, i, tag); if (st.alt) return ['ganz', 'unterschrift']; var x = st.x, w = st.w, dazu = function (k) { if (aus.indexOf(k) < 0) aus.push(k); };
    if (v === 'VE' && x.p.rolle !== 'partner' && w('partner') === 'ja') return ['ganz', 'unterschrift'];
    st.fragen.forEach(function (y) { if (y.q.hand && !w(y.q.id)) dazu(y.q.hand); else if (y.q.unbekannt && st.o[y.q.id] === UNBEKANNT) dazu('unbekanntAussen'); });
    if (['e1Land', 'e2Land', 'exLand', 'vaLand'].some(function (l) { return w(l) && !inland(w(l)); })) dazu('plzAusland');
    if (w('e1Stand') === 'verstorben' || w('e2Stand') === 'verstorben' || w('exVerstorben') === 'ja' || (v === 'UH2' && w('vaStand') === 'verstorben')) dazu('erben');
    if (v === 'UH2') { if (x.vaterMoeglich && w('vaterHier') !== 'nein') return ['ganz', 'unterschrift']; dazu('mutterpass'); if (w('anerkannt') === 'ja') dazu('anerkennung'); if (w('unterhalt') === 'ja') dazu('unterhaltBelege'); }
    if (v === 'BB') { dazu('bedarfBelege'); if (w('mehrBedarf') === 'ja') dazu('bedarfMehr'); }
    if (v === 'UH3' && x.imHaushalt) { dazu('landEltern'); if (!txt(a.personen[x.eltern].geburtsname)) dazu('geburtsnameEltern'); if (!anschrift(a).str && jn((a.personen[0].jn || {}).keinWohnsitz) === 'ja') dazu('anschrift'); }
    if (v === 'SV') { var alle = st.fragen.filter(function (y) { return y.q.id !== 'zuschuss'; }); if (alle.every(function (y) { return w(y.q.id) === 'nein'; })) dazu('kasseWaehlen'); dazu('merkblaetter'); }
    return aus.concat('unterschrift');
  }

  // ---------- Weiterbewilligungsantrag ----------
  // a.wba: { stand, ende, haushaltStimmt, wohnungStimmt, geldStimmt, anspruchStimmt, vermoegenStimmt, verschieden: { <Art>: 'ja' }, verhaeltnis: { id: Text }, zinsen, nebenkostenEigentum, heizkostenEigentum, lohn: { id: Betrag },
  //   kinderEinkommen, kinderSozial, leistungen: { id: { <Art>: { stelle, betrag } } }, absetzung + absetzungen: [{ wem, art, betrag, tag }], ehrenaemter: [{ wem, art, tag }], andereArt,
  //   absehbar: ['Familie' …] oder ['Keine'], absehbarText, vergangen + aenderungen: [{ wem, art, tag }] }
  var STIMMT = { haushaltStimmt: 'Stimmen Adresse und Personen im Haushalt heute noch? Dazu gehören auch Kinder, die nur zeitweise hier wohnen', wohnungStimmt: 'Stimmen Miete und Wohnkosten heute noch?', geldStimmt: 'Stimmen Arbeit und alles Geld, das ihr bekommt, heute noch?', anspruchStimmt: 'Stimmen die Angaben zu Unfällen und zu Ansprüchen gegen andere heute noch?', vermoegenStimmt: 'Stimmen die Angaben zu Konten, Auto und allem, was ihr besitzt, heute noch?' };
  var ABSEHBAR = { Familie: 'Jemand heiratet, trennt sich oder lässt sich scheiden', Umzug: 'Ihr zieht in den nächsten 6 Monaten alle um', Auzug: 'Jemand zieht ein oder aus', KV: 'Bei der Kranken- oder Pflegeversicherung ändert sich etwas',
    Erwerb: 'Gesundheit oder Arbeitsfähigkeit ändert sich', Sonstiges: 'Etwas anderes, zum Beispiel Ausbildung oder Studium' };
  var FRAGENWBA = { stand: 'Sind diese Angaben noch aktuell?', ende: 'Bis wann läuft dein Bescheid? (Monat.Jahr)', verhaeltnis: 'Wie ist die Person mit dir verwandt?', zinsen: 'Zahlt ihr Zinsen für das Haus oder die Wohnung?', nebenkostenEigentum: 'Habt ihr Nebenkosten, zum Beispiel Grundsteuer oder Wasser?',
    heizkostenEigentum: 'Habt ihr Heizkosten?', lohn: 'Wie viel Lohn im Monat?', kinderEinkommen: 'Hat ein Kind unter 15 eigenes Geld aus Arbeit, Selbständigkeit, Ehrenamt, Vermietung, Online-Plattformen oder anderes Geld?',
    kinderSozial: 'Bekommt ein Kind unter 15 Leistungen, die du noch nicht bei dir oder anderen angegeben hast? Zum Beispiel Unterhalt, Unterhaltsvorschuss, Kindergeld oder Rente',
    verschieden: 'Diese Leistung steht bei einem Elternteil und bei einem Kind. Sind das zwei verschiedene Zahlungen?', bgUnklar: 'Frag das Jobcenter, ob diese Person zu deiner Bedarfsgemeinschaft gehört. Oder trage fehlende Personen im Haushalt nach', leistungen: 'Wer zahlt das Geld, und wie viel im Monat?', absetzung: 'Haben sich Kosten für die Arbeit geändert, zum Beispiel für den Arbeitsweg?',
    absetzungen: 'Welche Kosten, bei wem, wie viel im Monat, seit wann?', ehrenaemter: 'Welches Ehrenamt, bei wem, wann kam das Geld?', andereArt: 'Was für anderes Geld ist das?', absehbar: 'Ändert sich bald etwas?', absehbarText: 'Was ändert sich?',
    vergangen: 'Gab es seit dem letzten Antrag Änderungen, die das Jobcenter noch nicht weiß? Zum Beispiel Vermögen, Schwangerschaft, neues Konto, Familienstand, Todesfall oder Schwerbehinderung', aenderungen: 'Was hat sich geändert, bei wem und wann?', bgNr: 'Nummer der Bedarfsgemeinschaft (steht auf dem Bescheid)' };
  // Nr. 20 nennt Sozialleistungen, Unterhalt, Renten und Sachbezüge; Nr. 21 „andere (nicht aufgeführte)“, darunter digitale Plattformen und Vermietung
  var LEISTUNG = { Wohngeld: 'Wohngeld', Arbeitslosengeld: 'Arbeitslosengeld', Krankengeld: 'Krankengeld', 'Übergangsgeld': 'Übergangsgeld', Kurzarbeitergeld: 'Kurzarbeitergeld', Insolvenzgeld: 'Insolvenzgeld', Elterngeld: 'Elterngeld', Kindergeld: 'Kindergeld',
    Kinderzuschlag: 'Kinderzuschlag', Unterhalt: 'Unterhalt', Unterhaltsvorschuss: 'Unterhaltsvorschuss', BAfoeG: 'BAföG', BAB: 'BAB', Ausbildungsgeld: 'Ausbildungsgeld', Renten: 'Rente', Sozialhilfe: 'Sozialhilfe', Sachbezuege: 'Sachbezüge' };
  var ANDERE = { Vermietung: 'Vermietung oder Verpachtung', Digital: 'digitale Plattformen' };
  // Nr. 20 „Auszahlende Stelle“ ist sehr schmal: gebräuchliche Kurzform, nur bei eindeutiger Eingabe
  function stelle(v) {
    var t = txt(v); if (/^(bundes)?agentur für arbeit( |$)/i.test(t)) return 'Arbeitsagentur'; if (/^familienkasse( |$)/i.test(t)) return 'Familienkasse';
    return t.replace(/^deutsche rentenversicherung(?= |$)/i, 'DRV');
  }
  function name(p) { var v = txt(p.vor), n = txt(p.nach); return v && n ? v + ' ' + n : ''; }
  function verhaeltnis(a, i, w) {
    var p = a.personen[i], ich = a.personen[0], f = p.familienstand;
    if (p.rolle === 'partner') return !f || !ich.familienstand ? '' : f === ich.familienstand && f === 'verheiratet' ? 'Ehepartner/in' : f === ich.familienstand && f === 'eingetragen' ? 'Lebenspartner/in' : 'Partner/in';
    if (p.rolle === 'kind' && p.beziehung === 'leiblich') return 'Kind'; if (p.rolle === 'kind' && p.beziehung === 'partnerkind') return 'Kind Partner/in';
    return txt(((w || {}).verhaeltnis || {})[p.id]);
  }
  function wbaAlt(a, tag) { return !wbaLeer(a.wba) && !frisch(a.wba.stand, tag); }
  var STANDFRAGE = { id: 'stand', seite: 'WBA', grund: 'veraltet' };
  function wbaVon(a, tag) { return a.wba && !sperren(a, 'WBA').length && frisch(a.wba.stand, tag) ? a.wba : {}; }
  function vmStimmt(a, tag) { return jn(wbaVon(a, tag).vermoegenStimmt) === 'ja'; }
  function fehlendeVm(a, tag) { var sp = sperren(a, 'WBA'); if (sp.length) return personFragen(sp); if (wbaAlt(a, tag)) return [STANDFRAGE]; var w = wbaVon(a, tag); return K().fehlende(a, tag).filter(function (f) { return f.seite === 'vermoegen'; }).concat(jn(w.vermoegenStimmt) === 'ja' ? [] : [Object.assign({ id: 'vermoegenStimmt', seite: 'WBA' }, w.vermoegenStimmt === 'nein' ? { grund: 'aktualisieren' } : null)]); }
  // Bedarfsgemeinschaft sicher? Sonst darf nichts für alle verneint werden
  function sicher(a, tag) {
    return !unklare(a, tag).length && !K().fehlende(a, tag).some(function (f) { return /^(wohnen|personenWohnung|umgezogen|wohnungPruefen)$/.test(f.id); }) && a.personen.every(function (p, i) { return K().blatt(p, i, tag) !== null; }); // Rest nennt Akte.fehlende()
  }
  // Leistungen für ein Kind stehen leicht zweimal da (beim Elternteil und beim Kind)
  var FUERKIND = ['Kindergeld', 'Kinderzuschlag', 'Unterhalt', 'Unterhaltsvorschuss'];
  // Alles Geld der Bedarfsgemeinschaft. '' = noch nicht zu sagen. „nein“ nur, wenn sicher ist, wer dazugehört, alle ab 15 „nein“ gesagt haben UND die Frage zu Kindern unter 15 verneint ist
  function lage(a, tag) {
    var w = wbaVon(a, tag), xs = a.personen.map(function (p, i) { return sicht(a, i, tag); }), gross = xs.filter(function (x) { return x.blatt === 'HA' || x.blatt === 'WEP'; }), kinder = xs.filter(function (x) { return x.blatt === 'KI'; }), unklar = !sicher(a, tag);
    var ein = function (x) { return Array.isArray(x.p.einnahmen) ? x.p.einnahmen : []; }, bekannt = function (x) { return ein(x).some(function (y) { return K().EINNAHMEN.indexOf(y) >= 0; }) || ein(x).indexOf('Keine') >= 0; };
    var alle = function (lies, kind) { var l = gross.map(lies); return l.indexOf('ja') >= 0 ? 'ja' : unklar || l.indexOf('') >= 0 ? '' : !kinder.length ? 'nein' : jn(w[kind]) === 'nein' ? 'nein' : ''; };
    var habe = function (arten) { return function (x) { return !bekannt(x) ? '' : ein(x).some(function (y) { return arten.indexOf(y) >= 0; }) ? 'ja' : 'nein'; }; };
    var sozial = alle(habe(Object.keys(LEISTUNG)), 'kinderSozial'); if (kinder.length && jn(w.kinderSozial) === 'ja') sozial = 'ja';
    var zeilen = []; // Nr. 20: [Person, Art, Stelle, Betrag]; Reihenfolge der Personen, dann wie im Vordruck EK
    gross.concat(kinder).sort(function (x, y) { return x.i - y.i; }).forEach(function (x) {
      var von = (w.leistungen || {})[x.p.id] || {}, arten = x.blatt === 'KI' ? (jn(w.kinderSozial) === 'ja' ? Object.keys(von) : []) : ein(x);
      Object.keys(LEISTUNG).forEach(function (art) { if (arten.indexOf(art) < 0) return; var z = von[art] || {}; zeilen.push({ person: x.i, art: art, werte: [name(x.p), LEISTUNG[art], stelle(z.stelle), K().betrag(z.betrag)] }); });
    });
    var doppelt = FUERKIND.filter(function (art) { var l = zeilen.filter(function (z) { return z.art === art; }), k = l.filter(function (z) { return z.person && a.personen[z.person].rolle === 'kind'; }); return k.length && k.length < l.length && jn((w.verschieden || {})[art]) !== 'ja'; });
    return { w: w, unklar: unklar, doppelt: doppelt, gross: gross, kinder: kinder, arbeit: alle(function (x) { return x.p.arbeit === 'ja' || x.jn('selbstJetzt') === 'ja' ? 'ja' : x.jn('selbstJetzt') ? jn(x.p.arbeit) : ''; }, 'kinderEinkommen'), // wie EK Nr. 8 (gleicher Wortlaut)
      selbst: alle(function (x) { return x.jn('selbstJetzt'); }, 'kinderEinkommen'), ehrenamt: alle(function (x) { return x.jn('ehrenamt'); }, 'kinderEinkommen'), sozial: sozial, zeilen: zeilen,
      andere: alle(habe(['Vermietung', 'Digital', 'Sonstige']), 'kinderEinkommen'), andereArten: gross.reduce(function (l, x) { return l.concat(ein(x).filter(function (y) { return /^(Vermietung|Digital|Sonstige)$/.test(y) && l.indexOf(y) < 0; })); }, []),
      lohn: gross.filter(function (x) { return x.p.arbeit === 'ja'; }).map(function (x) { return { person: x.i, werte: [name(x.p), txt(x.p.ag), K().betrag((w.lohn || {})[x.p.id])] }; }) };
  }
  // Listen mit Personenbezug: { ganz: [[…]], offen: bool }
  function liste(a, l, spalten, tag) {
    l = Array.isArray(l) ? l : []; var z = l.map(function (y) { var p = wem(a, (y || {}).wem); return [p && bgIndex(a, p.id, tag) >= 0 ? name(p) : ''].concat(spalten.map(function (s) { return s === 'tag' ? datum(y.tag, true, tag) : s === 'betrag' ? K().betrag(y.betrag) : txt(y[s]); })); });
    var g = z.filter(function (y) { return y.every(Boolean); }); return { ganz: g, offen: !g.length || g.length < z.length };
  }
  var voll = function (z) { return z.werte.every(Boolean); };
  function mitbewohner(a, tag) { return K().formulare(a, tag).some(function (f) { return f.mitbewohner; }); }
  // Nr. 24 und 25 fragen nur „Sie“ (gleicher Wortlaut wie HA Nr. 74, 75). Sagt die antragstellende Person „nein“, aber jemand anderes in der Bedarfsgemeinschaft „ja“: offen lassen
  function anspruch(a, id, tag) { var l = a.personen.map(function (p, i) { return sicht(a, i, tag); }).filter(function (x) { return x.blatt; }).map(function (x) { return x.jn(id); }); return l[0] === 'nein' && l.indexOf('ja') > 0 ? 'andere' : l[0]; }
  function absehbar(w) { var l = Array.isArray(w.absehbar) ? w.absehbar : [], g = Object.keys(ABSEHBAR).filter(function (y) { return l.indexOf(y) >= 0; }); return g.length ? g : l.indexOf('Keine') >= 0 ? ['Keine'] : []; }

  function eintraegeWba(a, tag) {
    var s = schreiber(), l = lage(a, tag), w = l.w, ha = K().eintraege(a, 'HA', 0, tag), kdu = K().eintraege(a, 'KDU', 0, tag);
    var aus = function (quelle, muster) { quelle.forEach(function (e) { if (muster.test(e.feld)) s.aus.push(e); }); };
    var tabelle = function (zeilen, felder, von, max) { zeilen.slice(0, max).forEach(function (z, i) { felder.forEach(function (f, j) { s.t(f + 'Z' + (i + von), z[j]); }); }); };
    kopf(s, a); s.t('txtfWBAZeitraum', monat(w.ende));
    if (jn(w.haushaltStimmt) === 'ja') {
      var ad = anschrift(a); s.t('txtfPersonStr', ad.str); s.t('txtfPersonHausNr', ad.nr); s.t('txtfPersonPlz', ad.plz); s.t('txtfPersonOrt', ad.ort); aus(ha, /^rbtnWohnsituation$/);
      tabelle(a.personen.map(function (p, i) { return i ? [txt(p.vor), txt(p.nach), datum(p.geb, true, tag), verhaeltnis(a, i, w)] : []; }).slice(1).filter(function (z) { return z.every(Boolean); }), ['txtfWohnenVorname', 'txtfWohnenName', 'dateWohnenGeb', 'txtfWohnenVerwandt'], 1, 7);
    }
    if (jn(w.wohnungStimmt) === 'ja' && K().wohnungGilt(a)) { // nach einem Umzug erst bestätigen lassen
      aus(ha, /^rbtnBedarfUnterkunft$/); var miete = a.wohnen === 'miete', eigen = a.wohnen === 'eigentum';
      if (miete || eigen) { s.k('rbtnMiete', miete ? 'ja' : 'nein'); s.k('rbtnEigentum', eigen ? 'ja' : 'nein'); }
      if (miete) aus(kdu, /^(chbx|numf)Bedarf/);
      if (eigen) { s.x('chbxEigentumZinsen', w.zinsen === 'ja'); s.x('chbxEigentumNebenkosten', w.nebenkostenEigentum === 'ja'); s.x('chbxEigentumHeizkosten', w.heizkostenEigentum === 'ja'); }
    }
    if (jn(w.geldStimmt) === 'ja') {
      s.k('rbtnBGEinkommen', l.arbeit); tabelle(l.lohn.filter(voll).map(function (z) { return z.werte; }), ['txtfEinkName', 'txtfEinkAG', 'numfEinkEuro'], 1, 4);
      s.k('rbtnBGEinkommenFreiberuf', l.selbst); s.k('rbtnBGEinkommenEhrenamt', l.ehrenamt);
      if (l.ehrenamt === 'ja') tabelle(liste(a, w.ehrenaemter, ['art', 'tag'], tag).ganz, ['txtfAufwandName', 'txtfAufwandArt', 'dateAufwandZahlung'], 1, 2);
      s.k('rbtnBGEinkommenSozial', l.sozial); tabelle(l.zeilen.filter(function (z) { return voll(z) && l.doppelt.indexOf(z.art) < 0; }).map(function (z) { return z.werte; }), ['txtfEKSozialName', 'txtfEKSozialArt', 'txtfEKSozialStelle', 'numfEKSozialEuro'], 2, 4); // FALLE: Zeile 1 heißt im PDF Z2
      s.k('rbtnBGEinkommenAndere', l.andere);
      if (l.andere === 'ja' && (l.andereArten.indexOf('Sonstige') < 0 || txt(w.andereArt))) s.t('txtfBGEinkommenAndere', l.andereArten.map(function (y) { return ANDERE[y] || txt(w.andereArt); }).join(', '));
    }
    s.k('rbtnAusgaben', w.absetzung); if (w.absetzung === 'ja') tabelle(liste(a, w.absetzungen, ['art', 'betrag', 'tag'], tag).ganz, ['txtfAusgabenName', 'txtfAusgabenArt', 'numfAusgabenEuro', 'dateAusgabenAenderung'], 1, 4);
    absehbar(w).forEach(function (y) { if (y !== 'Keine' && (y !== 'Sonstiges' || txt(w.absehbarText))) s.x('chbxAenderung' + y, true); }); if (absehbar(w).indexOf('Sonstiges') >= 0) s.t('txtfAenderungSonstiges', txt(w.absehbarText));
    if (jn(w.anspruchStimmt) === 'ja') { s.k('rbtnBGAenderungAnspruch', anspruch(a, 'anspruchDritte', tag)); s.k('rbtnBGAenderungUnfall', anspruch(a, 'unfall', tag)); }
    s.k('rbtnAenderungVergangen', w.vergangen); if (w.vergangen === 'ja') tabelle(liste(a, w.aenderungen, ['art', 'tag'], tag).ganz, ['txtfAenderungName', 'txtfAenderungArt', 'dateAenderungTag'], 2, 4); // FALLE: Zeile 1 heißt im PDF Z2
    return s.aus;
  }
  var AKTEWBA = GRUND.concat(ADR, ['familienstand', 'beziehung', 'keinWohnsitz', 'umgezogen', 'wohnungPruefen', 'wohnen', 'personenWohnung', 'pauschal', 'grundmiete', 'nebenkosten', 'heizkosten', 'pauschalmiete', 'sonstigeKosten', 'sonstigerBetrag', 'arbeit', 'ag', 'selbstJetzt', 'zweiteStelle', 'ehrenamt', 'einnahmen', 'anspruchDritte', 'unfall']);
  function fehlendeWba(a, tag) {
    var l = lage(a, tag), w = l.w, aus = grundlage(a, tag, function () { return true; }, AKTEWBA), da = function (id, i) { return aus.some(function (y) { return y.id === id && y.person === i; }); };
    var f = function (id, person, mehr) { var y = Object.assign({ id: id, seite: 'WBA' }, mehr); if (person != null) y.person = person; aus.push(y); };
    if (!txt(a.bgNr)) f('bgNr'); var sp = sperren(a, 'WBA'); if (sp.length) return aus.concat(personFragen(sp)); if (wbaAlt(a, tag)) return aus.concat(STANDFRAGE); if (!monat(w.ende)) f('ende');
    Object.keys(STIMMT).forEach(function (y) { if (jn(w[y]) !== 'ja') f(y, null, jn(w[y]) ? { grund: 'aktualisieren' } : null); });
    unklare(a, tag).forEach(function (y) { var p = y.person && a.personen[y.person]; if (p && p.rolle === 'andere' && !jn((a.anlagen[p.id] || {}).verwandt)) aus.push({ id: 'verwandt', seite: 'haushalt', person: y.person }); else f('bgUnklar', y.person, { grund: 'jobcenter' }); });
    a.personen.forEach(function (p, i) {
      if (!i) return; if (!datum(p.geb, true, tag) && !da('geb', i)) aus.push({ id: 'geb', seite: 'person', person: i });
      if (verhaeltnis(a, i, w)) return; // jede Person der Tabelle Nr. 10 braucht ein Verhältnis
      if (p.rolle === 'kind' && !p.beziehung) { if (!da('beziehung', i)) aus.push({ id: 'beziehung', seite: 'familie', person: i }); }
      else if (p.rolle === 'partner') [i, 0].forEach(function (y) { if (!a.personen[y].familienstand && !da('familienstand', y)) aus.push({ id: 'familienstand', seite: 'familie', person: y }); });
      else f('verhaeltnis', i);
    });
    l.doppelt.forEach(function (y) { f('verschieden', null, { art: y, grund: 'widerspruch' }); });
    if (a.wohnen === 'eigentum') ['zinsen', 'nebenkostenEigentum', 'heizkostenEigentum'].forEach(function (y) { if (!jn(w[y])) f(y); });
    l.lohn.forEach(function (z) { if (!z.werte[2]) f('lohn', z.person); });
    if (l.kinder.length) { if (!jn(w.kinderEinkommen)) f('kinderEinkommen'); if (!jn(w.kinderSozial)) f('kinderSozial'); }
    if (l.kinder.length && w.kinderSozial === 'ja' && !l.zeilen.some(function (z) { return l.kinder.some(function (x) { return x.i === z.person; }); })) f('leistungen'); // welches Kind, was
    l.zeilen.forEach(function (z) { if (!z.werte[2] || !z.werte[3]) f('leistungen', z.person, { art: z.art }); });
    if (l.andere === 'ja' && l.andereArten.indexOf('Sonstige') >= 0 && !txt(w.andereArt)) f('andereArt');
    if (!jn(w.absetzung)) f('absetzung'); if (w.absetzung === 'ja' && liste(a, w.absetzungen, ['art', 'betrag', 'tag'], tag).offen) f('absetzungen');
    if (l.ehrenamt === 'ja' && liste(a, w.ehrenaemter, ['art', 'tag'], tag).offen) f('ehrenaemter');
    if (!absehbar(w).length) f('absehbar'); if (absehbar(w).indexOf('Sonstiges') >= 0 && !txt(w.absehbarText)) f('absehbarText');
    if (!jn(w.vergangen)) f('vergangen'); if (w.vergangen === 'ja' && liste(a, w.aenderungen, ['art', 'tag'], tag).offen) f('aenderungen');
    return aus;
  }
  function vonHandWba(a, tag) {
    var l = lage(a, tag), w = l.w, aus = [], wenn = function (b, k) { if (b) aus.push(k); }, mehr = function (l1, sp, n) { return liste(a, l1, sp, tag).ganz.length > n; };
    wenn(!K().wohnungGilt(a), 'wohnungAlt'); wenn(jn((a.personen[0].jn || {}).keinWohnsitz) === 'ja', 'anschrift'); wenn(unklare(a, tag).length, 'bgUnklar'); // Fragen 16 und 18 bis 21 können offen bleiben
    wenn(w.vergangen !== 'ja' && a.personen.some(function (p) { return jn((p.jn || {}).schwanger) === 'ja'; }), 'schwangerschaft');
    wenn(mitbewohner(a, tag), 'mitbewohner'); wenn(a.personen.length > 8, 'mehrPersonen');
    wenn(l.gross.some(function (x) { return x.p.arbeit === 'ja' && x.jn('zweiteStelle') === 'ja'; }), 'zu:zweiteStelle'); wenn(l.lohn.length > 4, 'mehrArbeit'); wenn(l.selbst === 'ja', 'selbstEinkommen');
    wenn(l.kinder.length && w.kinderEinkommen === 'ja', 'kinderEinkommen'); wenn(l.zeilen.length > 4, 'mehrLeistungen');
    wenn(w.absetzung === 'ja' && mehr(w.absetzungen, ['art', 'betrag', 'tag'], 4), 'mehrAbsetzungen'); wenn(l.ehrenamt === 'ja' && mehr(w.ehrenaemter, ['art', 'tag'], 2), 'mehrEhrenamt'); wenn(w.vergangen === 'ja' && mehr(w.aenderungen, ['art', 'tag'], 4), 'mehrAenderungen');
    wenn(anspruch(a, 'anspruchDritte', tag) === 'andere', 'anspruchAndere'); wenn(anspruch(a, 'unfall', tag) === 'andere', 'unfallAndere');
    return aus.concat('kontoauszuege', 'unterschrift');
  }
  // ---------- Ausfüllen ohne Sackgasse ----------
  // Felder, die mit einem zu langen Wert zusammen leer bleiben: ganze Tabellenzeile, Name mit seinem Block, Anschrift als Ganzes. null = ganzes Blatt (Name der Hauptperson)
  function gruppe(v, feld) {
    if (/^(txtfPerson(Vorname|Nachname)|datePersonGebDatum)$/.test(feld) || (KOPFPERSON[v] || []).indexOf(feld) >= 0) return null;
    var z = /^(?:txtf|numf|date)(Wohnen|Eink|Ausgaben|Aufwand|EKSozial|Aenderung|KfZ)\w*?(Z\d+)$/.exec(feld); if (z) return new RegExp('^(txtf|numf|date)' + z[1] + '\\w*' + z[2] + '$');
    if (/^txtfPerson(Str|HausNr|Plz|Ort)$/.test(feld)) return /^txtfPerson(Str|HausNr|Plz|Ort)$/;
    if (/^txtfVertretung/.test(feld)) return /^txtfVertretung/; if (/^txtf(BG(Vorname|Nachname)|Verwandschaftsverhaeltnis)$/.test(feld)) return /^txtf(BG(Vorname|Nachname)|Verwandschaftsverhaeltnis)$/;
    if (/^txtfUnterstuetzter/.test(feld)) return /^txtfUnterstuetzter/;
    var b = /^txtf(Eltern2|Eltern|UHBEhe|Kindsvater)(Vorname|Nachname|Str|HausNr|Plz|Ort|Land)$/.exec(feld); if (b) return new RegExp(/name$/.test(b[2]) ? '^(txtf|dat[ea]|txtarea)' + b[1] + '(?!2)' : '^txtf' + b[1] + '(Str|HausNr|Plz|Ort|Land)$');
    return new RegExp('^' + feld + '$');
  }
  // P = PdfAusfuellen, L = pdf-lib → Promise { bytes, zuLang: [Feld], leer }. leer: nichts eingetragen (bytes = null), das Blatt ganz von Hand
  function fuellen(P, L, bytes, v, liste, opt) {
    var fa = P.FASSUNGEN.filter(function (x) { return x.vordruck === v; })[0], lang = [];
    var versuch = function (l) {
      return P.fuellen(L, bytes, fa && fa.id, l, opt).then(function (b) { return { bytes: b, zuLang: lang, leer: false }; }, function (e) {
        var y = l.filter(function (q) { return q.feld === (e && e.feld); })[0]; if (!y || !(e.code === 'zuLang' || (e.code === 'ungueltig' && String(y.wert).length > 200))) throw e;
        lang.push(e.feld); var g = gruppe(v, e.feld); return g ? versuch(l.filter(function (q) { return !g.test(q.feld); })) : { bytes: null, zuLang: lang, leer: true };
      });
    };
    return versuch(liste);
  }
  // Texte zu vonHand() (Deutsch; Übersetzung mit der Einbindung)
  var HAND = { bedarfMehr: 'Für den anderen besonderen Bedarf eine weitere Anlage BB ausfüllen oder ein Extrablatt beilegen', ganz: 'Das ganze Formular', wohnungAlt: 'Alles zur Wohnung: Die Angaben sind noch nicht für die neue Anschrift bestätigt', unterschrift: 'Datum und Unterschrift', geburtsnameAussen: 'Früherer Name des Elternteils oder der früheren Partnerin oder des früheren Partners, wenn anders', wohnhaftBeiAussen: 'Bei wem diese Person wohnt, wenn du es weißt', plzAusland: 'Postleitzahl im Ausland',
    erben: 'Wer geerbt hat, mit Kontaktdaten (unter „Sonstige Mitteilungen“)', landEltern: 'Land des Elternteils im Haushalt', geburtsnameEltern: 'Früherer Name des Elternteils im Haushalt, wenn anders', anschrift: 'Anschrift', gruende: 'Warum ihr nicht füreinander einsteht, falls das so ist',
    gesamtkosten: 'Kosten der ganzen Wohnung, wenn du sie kennst', kasseWaehlen: 'Eine gesetzliche Krankenkasse wählen und den Nachweis in zwei Wochen abgeben', merkblaetter: 'Vor der Unterschrift die zwei Merkblätter zur Krankenversicherung lesen (steht im Formular)', mitbewohner: 'Mit wem du sonst noch zusammenwohnst',
    mehrPersonen: 'Weitere Personen im Haushalt (die Tabelle hat 7 Zeilen)', 'zu:zweiteStelle': 'Zweiter Arbeitgeber mit Lohn', mehrArbeit: 'Weitere Personen mit Arbeit', selbstEinkommen: 'Einkommen aus Selbständigkeit (Anlage EKS)', kinderEinkommen: 'Fragen 16, 18, 19, 21 und 22: eigenes Geld eines Kindes unter 15', bgUnklar: 'Fragen 16 und 18 bis 21, soweit offen: Es ist nicht sicher, wer zu deiner Bedarfsgemeinschaft gehört. Frag das Jobcenter',
    schwangerschaft: 'Schwangerschaft: Weiß das Jobcenter schon davon? Wenn nicht, bei Frage 26 eintragen', unbekanntAussen: 'Angaben zum Elternteil oder zur früheren Partnerin oder zum früheren Partner, die du nicht weißt', zuLang: 'Passt nicht ins Feld. Diese Zeile bitte selbst eintragen', mehrLeistungen: 'Weitere Leistungen (die Tabelle hat 4 Zeilen)',
    mehrAbsetzungen: 'Weitere geänderte Kosten', mehrEhrenamt: 'Weitere Ehrenämter', mehrAenderungen: 'Weitere Änderungen', anspruchAndere: 'Frage 24: Jemand in deinem Haushalt hat Ansprüche gegen andere', unfallAndere: 'Frage 25: Jemand in deinem Haushalt wurde durch andere verletzt', kontoauszuege: 'Kontoauszüge aller Konten der letzten drei Monate beilegen',
    mutterpass: 'Nachweise zur Schwangerschaft in Kopie beilegen, zum Beispiel vom Mutterpass die Seite mit dem Termin', anerkennung: 'Vaterschaftsanerkennung mit Zustimmung der Mutter in Kopie beilegen', unterhaltBelege: 'Nachweise über den Unterhalt beilegen, zum Beispiel Kontoauszüge oder Quittungen', bedarfBelege: 'Belege zum besonderen Bedarf beilegen, zum Beispiel einen Kostenvoranschlag. Das Geld ist nur für diesen Zweck, Quittungen aufheben' };

  // Antworten, die für dieses Blatt gerade gelten (gleicher Lesweg wie eintraege())
  function gueltige(a, v, i, tag) { a = sauber(a); if (!a.personen[i] || sperren(a, v, i).length) return {}; var s = stand(a, v, i, tag), o = s.alt ? {} : Object.assign({}, s.o); if (s.zu) Object.keys(o).forEach(function (k) { if (ELTERN.test(k)) delete o[k]; }); return o; }
  function gueltigeWba(a, tag) { return wbaVon(sauber(a), tag); }
  return { personOffen: personOffen, kartenLeeren: kartenLeeren, gesperrt: gesperrt, hauptOffene: hauptOffene, hauptPassend: hauptPassend, hauptAufraeumen: hauptAufraeumen, ortMerker: ortMerker, gueltige: gueltige, gueltigeWba: gueltigeWba, sauber: sauber, aufraeumen: aufraeumen, vonAussen: vonAussen, verwandt: verwandt, uh2Liste: uh2Liste, vaterHier: vaterHier, FRAGEN: FRAGEN, FRAGENWBA: FRAGENWBA, STIMMT: STIMMT, ABSEHBAR: ABSEHBAR, LEISTUNG: LEISTUNG, HAND: HAND, UNBEKANNT: UNBEKANNT, ablage: ablage, dieselbePerson: antwortPerson, bestaetige: bestaetige, gleicheEltern: gleicheEltern, ablageWba: ablageWba, neuerWba: neuerWba, elternWahl: function (a, i, tag) { return elternWahl(sauber(a), i, tag); },
    formulare: formulare, formulareWba: formulareWba, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, fuellen: fuellen };
})();
if (typeof module !== 'undefined') module.exports = AkteAnlagen;
