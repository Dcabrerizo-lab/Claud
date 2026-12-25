// Weitere Jobcenter-Vordrucke aus der Haushaltsakte (bundesweit, Fassung 10/2026): Weiterbewilligungsantrag WBA und die Anlagen UH3 (Elternteil außerhalb),
// VE (zusammen wohnen ohne Ehe), HG (Verwandte im Haushalt), UH1 (Unterhalt nach Trennung), SV (Kranken- und Pflegeversicherung).
// Reiner Rechenteil ohne Oberfläche und Speicher, baut auf src/akte.js auf. Felder: src/pdf-ausfuellen.js FASSUNGEN. Fragen und Feldhilfen am 25.12.2026 an den
// amtlichen PDFs gelesen (arbeitsagentur.de/datei: weiterbewilligung-sgb2_ba042699, anlageuh3_ba033050, anlageve_ba033130, anlagehg_ba032950, anlageuh1_ba032990, anlagesv_ba033005).
// Grundsätze wie in akte.js, dazu:
//  - Eine Antwort aus der Akte zählt nur, wenn der Vordruck dieselbe Tatsache meint. Sonst eigene Frage. Offene Frage = leeres Feld, nie „nein“.
//  - Tabellen: nur ganze Zeilen. Eine unvollständige Zeile bleibt weg und steht in fehlende().
//  - WBA: Die Akte kann alt sein. Jeder Abschnitt wird erst nach „Stimmt das heute noch?“ = ja eingetragen; „keine Änderung“ nur nach ausdrücklichem „nein“ bzw. „Keine“.
// Ablage (Teil der Akte): a.anlagen[<Personen-Kennung>][UH3|VE|HG|UH1|SV] = Antworten, a.anlagen[<Kennung>].verwandt = 'ja' | 'nein' (Rolle „andere“), a.wba = Antworten
// zum WBA. Schreiben nur über ablage() bzw. ablageWba(): Sie merken sich, zu welchem Menschen die Kennung gehört (a.anlagenWer), damit nichts bei einem anderen landet.
var AkteAnlagen = (function () {
  'use strict';
  /* global Akte */
  var K = function () { return typeof Akte !== 'undefined' ? Akte : (typeof require === 'function' ? require('./akte.js') : null); };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  var jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };
  var plz = function (v) { var t = txt(v); return /^\d{5}$/.test(t) ? t : ''; };
  // Monat MM.JJJJ (Felder „Ende des Bewilligungszeitraums“, „Voraussichtliches Ende/Beginn“)
  var monat = function (v) { var m = /^(\d{1,2})\.(20\d{2})$/.exec(txt(v)); return m && +m[1] >= 1 && +m[1] <= 12 ? ('0' + +m[1]).slice(-2) + '.' + m[2] : ''; };
  // vergangen: Datum darf nicht nach dem Stichtag liegen
  var datum = function (v, vergangen, tag) { var d = K().datum(v); return d && vergangen && tag && d.split('.').reverse().join('-') > tag ? '' : d; };
  var inland = function (v) { return /^(deutschland|brd|bundesrepublik( deutschland)?)$/i.test(txt(v)); };
  var iso = function (d) { return d.split('.').reverse().join('-'); };

  // ---------- Fragen je Anlage ----------
  // art: jn (Ja/Nein-Knopf „feld“) | kreuz (ja = Kreuz „feld“) | wahl (kreuze: Antwort → Ankreuzfeld) | bg (Kennung einer Person der Bedarfsgemeinschaft, feld: [Vorname, Nachname]) |
  // text | datum | monat | betrag | plz. wenn(w, x): nur dann gilt die Frage; w(id) = geprüfte Antwort einer anderen Frage (leer, wenn diese nicht gilt).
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
      { id: v + 'Land', art: 'text', feld: 'txtf' + f + 'Land', wenn: wenn, frage: 'Land' }, { id: v + 'Bei', art: 'text', feld: 'txtarea' + f + 'Anschrift', wenn: wenn, hand: 'wohnhaftBeiAussen', frage: 'Wohnt bei (nur, wenn bekannt)' }];
  }
  function elternteil(v, f, satz) {
    var da = function (w) { return /^(bekannt|verstorben)$/.test(w(v + 'Stand')); };
    return [{ id: v + 'Stand', art: 'wahl', kreuze: { unbekannt: 'chbx' + f + 'Unbekannt', bekannt: 'chbx' + f + 'Bekannt', verstorben: 'chbx' + f + 'Verstorben' }, frage: satz }].concat(aussen(v, f, 'date' + f + 'GebDatum', da));
  }
  function unterhalt(frage) {
    return [
      { id: 'unterhalt', art: 'jn', feld: 'rbtnUH', frage: frage }, { id: 'unterhaltBetrag', art: 'betrag', feld: 'numfUHZahlung', wenn: ist('unterhalt', 'ja'), frage: 'Wie viel Unterhalt kommt wirklich jeden Monat?' },
      { id: 'vereinbarung', art: 'jn', feld: 'rbtnUHVereinbarung', frage: 'Gibt es etwas Schriftliches über den Unterhalt (Vereinbarung, Titel oder Beschluss)?' },
      { id: 'vereinbartBetrag', art: 'betrag', feld: 'numfUHZahlungVereinbart', wenn: ist('vereinbarung', 'ja'), frage: 'Welcher Betrag steht dort im Monat?' }];
  }
  var offenGetrennt = function (w, x) { return x.p.familienstand === 'getrennt'; }, nichtEhelich = ist('elternEhe', 'nein'), ohneVater = function (w) { return w('elternEhe') === 'nein' && w('vaterschaft') === 'nein'; }, lernt = function (w, x) { return x.jn('schueler') === 'ja'; };
  var FRAGEN = {
    // e1 = „der eine Elternteil“ (Nr. 8 bis 18), e2 = „der andere Elternteil“ (Nr. 19 bis 29)
    UH3: elternteil('e1', 'Eltern', 'Was weißt du über den einen Elternteil?').concat(elternteil('e2', 'Eltern2', 'Was weißt du über den anderen Elternteil?'), [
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
      { id: 'schuleEnde', art: 'monat', feld: 'txtfSchuleEnde', wenn: lernt, frage: 'Wann endet das voraussichtlich? (Monat.Jahr)' },
      { id: 'ausbildungGeplant', art: 'jn', feld: 'rbtnAusbildung', frage: 'Beginnt die Person voraussichtlich eine Ausbildung oder ein Studium?' },
      { id: 'ausbildungAb', art: 'monat', feld: 'txtfAusbildungBeginn', wenn: ist('ausbildungGeplant', 'ja'), frage: 'Ab wann? (Monat.Jahr)' }]),
    UH1: [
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
    HG: ['txtfDritteVorname', 'txtfDritteNachname'], SV: ['txtfBGVorname', 'txtfBGNachname', 'dateBGGebDatum'] };

  // ---------- Ablage: Antworten hängen am Menschen, nicht an der Zeile ----------
  function wem(a, id) { return (a.personen || []).filter(function (p) { return p.id === id; })[0]; }
  // Person entfernt oder Karte mit einem anderen Menschen überschrieben (Name UND Geburtsdatum anders): alle Antworten zu ihr und Verweise auf sie verwerfen
  function putzen(a) {
    var an = a.anlagen = a.anlagen || {}, w = a.anlagenWer = a.anlagenWer || {}, w2 = a.wba || {}, weg = function (id) {
      var p = wem(a, id), n = p && K().wer(p); if (p && !(w[id] && w[id][0] !== n[0] && w[id][1] !== n[1])) return;
      delete an[id]; delete w[id]; if (p && a.personen[0] === p) { delete a.wba; w2 = {}; } // andere Person stellt den Antrag
      Object.keys(an).forEach(function (x) { var s = an[x], d = function (o, liste) { if (o) liste.forEach(function (y) { if (o[y] === id) delete o[y]; }); }; d(s.HG, ['mitWem', 'hilfeWer']); d(s.UH3, ['elternWie']); });
      ['lohn', 'leistungen', 'verhaeltnis'].forEach(function (y) { if (w2[y]) delete w2[y][id]; });
      ['absetzungen', 'ehrenaemter', 'aenderungen'].forEach(function (y) { if (Array.isArray(w2[y])) w2[y].forEach(function (z) { if (z && z.wem === id) delete z.wem; }); });
    };
    Object.keys(an).concat(Object.keys(w), Object.keys(w2.lohn || {}), Object.keys(w2.leistungen || {}), Object.keys(w2.verhaeltnis || {})).filter(function (x, i, l) { return l.indexOf(x) === i; }).forEach(weg);
    return a;
  }
  function merken(a) { K().kennungen(a); putzen(a); (a.personen || []).forEach(function (p) { a.anlagenWer[p.id] = K().wer(p); }); return a; }
  function ablage(a, person, vordruck) { merken(a); var id = a.personen[person || 0].id, s = a.anlagen[id] = a.anlagen[id] || {}; return vordruck ? (s[vordruck] = s[vordruck] || {}) : s; }
  function ablageWba(a) { merken(a); return (a.wba = a.wba || {}); }
  function neuerWba(a) { delete a.wba; return ablageWba(a); } // neuer Bewilligungszeitraum: alles neu fragen
  function sauber(a) { var k = JSON.parse(JSON.stringify(a || {})); if (!k.personen) k.personen = []; return putzen(K().kennungen(k)); } // Lesen ändert die Akte nie

  // ---------- Kreis der Personen ----------
  function partnerIndex(a) { for (var i = 1; i < a.personen.length; i++) if (a.personen[i].rolle === 'partner') return i; return -1; }
  // Elternteil im Haushalt, der sich sicher aus der Beziehung ergibt (−1 = keiner)
  function elternIndex(a, p) { return p.rolle !== 'kind' ? -1 : p.beziehung === 'leiblich' ? 0 : p.beziehung === 'partnerkind' ? partnerIndex(a) : -1; }
  function sicht(a, i, tag) {
    var p = a.personen[i], e = i ? elternIndex(a, p) : -1;
    return { a: a, p: p, i: i, tag: tag, alter: K().alter(p.geb, tag), eltern: e, imHaushalt: e >= 0, blatt: K().blatt(p, i, tag), jn: function (id) { return jn((p.jn || {})[id]); } };
  }
  var bgIndex = function (a, id, tag) { for (var i = 0; i < a.personen.length; i++) if (a.personen[i].id === id && K().blatt(a.personen[i], i, tag)) return i; return -1; };

  // Formulare des Hauptantrags; für „andere“ Personen entscheidet die Frage „verwandt?“. Antragstellende Person unter 25 mit Verwandten: Eltern gehörten in die
  // Bedarfsgemeinschaft (HA Nr. 80, Anlage WEP) → weiter „?“
  function formulare(a, tag) {
    a = sauber(a); var x = K().alter((a.personen[0] || {}).geb, tag);
    return K().formulare(a, tag).map(function (f) {
      var p = f.vordruck === '?' && f.person ? a.personen[f.person] : null, v = p && p.rolle === 'andere' ? jn((a.anlagen[p.id] || {}).verwandt) : '';
      return v === 'nein' ? { vordruck: 'VE', person: f.person } : v === 'ja' && x !== null && x >= 25 ? { vordruck: 'HG', person: f.person } : f;
    });
  }
  // Formulare der Weiterbewilligung (WBA Abschnitt F: immer Anlage VM; Nr. 18 EKS, Nr. 25 UF)
  function formulareWba(a, tag) {
    a = sauber(a); var aus = [{ vordruck: 'WBA' }, { vordruck: 'VM' }];
    a.personen.forEach(function (p, i) { var x = sicht(a, i, tag); if (!x.blatt) return; if (x.blatt !== 'KI' && x.jn('selbstJetzt') === 'ja') aus.push({ vordruck: 'EKS', person: i }); if (x.jn('unfall') === 'ja') aus.push({ vordruck: 'UF', person: i }); });
    return aus;
  }
  function noetig(a, v, i, tag) { return formulare(a, tag).filter(function (f) { return f.vordruck === v && f.person === i; })[0] || null; }

  // ---------- Antworten lesen ----------
  function pruefen(q, v, x) {
    if (q.art === 'jn' || q.art === 'kreuz') return jn(v);
    if (q.art === 'wahl') return Object.prototype.hasOwnProperty.call(q.kreuze, v) ? v : '';
    if (q.art === 'bg') return bgIndex(x.a, v, x.tag) >= 0 && v !== x.p.id ? v : '';
    if (q.art === 'datum') { var d = datum(v, q.vergangen, x.tag), t = q.vorTrennung ? datum(x.p.getrenntSeit) : ''; return d && t && iso(d) > iso(t) ? '' : d; }
    return q.art === 'betrag' ? K().betrag(v) : q.art === 'monat' ? monat(v) : q.art === 'plz' ? plz(v) : txt(v);
  }
  // Geschwister mit denselben Eltern: elternWie = Kennung eines früheren Kindes mit gleicher Beziehung und eigener Anlage UH3; 'andere' = andere Eltern
  function elternWahl(a, i, tag) {
    var p = a.personen[i], aus = []; if (!p || p.rolle !== 'kind' || !p.beziehung) return aus;
    for (var j = 1; j < i; j++) { var q = a.personen[j], w = ((a.anlagen || {})[q.id] || {}).UH3 || {}; if (q.rolle === 'kind' && q.beziehung === p.beziehung && noetig(a, 'UH3', j, tag) && (!w.elternWie || w.elternWie === 'andere')) aus.push(q.id); }
    return aus;
  }
  // Alles, was für eine Anlage gilt: { x, w, fragen: [{ q, person }], quelle, wahl }
  function stand(a, v, i, tag) {
    var x = sicht(a, i, tag), o = Object.assign({}, (a.anlagen[x.p.id] || {})[v]), quelle = i, wahl = [], liste = FRAGEN[v];
    if (v === 'UH3') {
      wahl = elternWahl(a, i, tag);
      if (wahl.indexOf(o.elternWie) >= 0) {
        quelle = a.personen.indexOf(wem(a, o.elternWie)); var von = (a.anlagen[o.elternWie] || {}).UH3 || {};
        Object.keys(o).forEach(function (k) { if (/^e[12]/.test(k)) delete o[k]; }); Object.keys(von).forEach(function (k) { if (/^e[12]/.test(k)) o[k] = von[k]; });
      }
      if (x.imHaushalt) liste = liste.filter(function (q) { return !/^e1/.test(q.id); }); // „der eine Elternteil“ steht schon in der Akte
    }
    var w = function (id) { var q = liste.filter(function (y) { return y.id === id; })[0]; return !q || (q.wenn && !q.wenn(w, x)) ? '' : pruefen(q, o[id], x); };
    var offen = wahl.length && quelle === i && o.elternWie !== 'andere'; // erst klären, ob es dieselben Eltern sind
    return { x: x, w: w, o: o, wahl: wahl, wahlOffen: !!offen, fragen: liste.filter(function (q) { return (!q.wenn || q.wenn(w, x)) && !(offen && /^e[12]/.test(q.id)); }).map(function (q) { return { q: q, person: /^e[12]/.test(q.id) ? quelle : i }; }) };
  }

  // ---------- Was fehlt: [{ id, seite, person?, grund? }] ----------
  var GRUND = ['vor', 'nach', 'geb'], ADR = ['str', 'nr', 'plz', 'ort'];
  function grundlage(a, tag, wer, ids) {
    // Angaben, die schon die Akte fragt (gleiche Kennung und Seite wie dort)
    return K().fehlende(a, tag).filter(function (f) { return wer(f) && ids.indexOf(f.id) >= 0; });
  }
  function fehlende(a, v, person, tag) {
    a = sauber(a); if (v === 'WBA') return fehlendeWba(a, tag); var i = person || 0, p = a.personen[i]; if (!p) return [];
    if (v === '?') return p.rolle === 'andere' && !jn((a.anlagen[p.id] || {}).verwandt) ? [{ id: 'verwandt', seite: 'haushalt', person: i }] : [];
    if (!FRAGEN[v]) return []; var f = noetig(a, v, i, tag); if (!f) return [];
    var aus = grundlage(a, tag, function (y) { return y.person === 0 || y.person === i; }, GRUND);
    if (f.vielleicht) return aus.concat(grundlage(a, tag, function (y) { return y.person === 0 || y.person === i; }, ['familienstand'])); // VE: erst klären, ob verheiratet
    var s = stand(a, v, i, tag), x = s.x, da = function (id, seite) { if (!x.jn(id)) aus.push({ id: id, seite: seite, person: i }); };
    if (v === 'VE' && !K().datum(p.geb) && !aus.some(function (y) { return y.id === 'geb' && y.person === i; })) aus.push({ id: 'geb', seite: 'person', person: i }); // die Akte verlangt es bei „andere“ nicht
    if (v === 'UH1' && !datum(p.getrenntSeit, true, tag)) aus.push({ id: 'getrenntSeit', seite: 'familie', person: i });
    if (v === 'UH3') {
      if (x.imHaushalt) { aus = aus.concat(grundlage(a, tag, function (y) { return y.person === 0; }, ADR)); if (x.eltern) aus = aus.concat(grundlage(a, tag, function (y) { return y.person === x.eltern; }, GRUND)); }
      if (p.rolle === 'kind' && !p.beziehung) aus.push({ id: 'beziehung', seite: 'familie', person: i });
      if (x.imHaushalt && x.alter !== null && x.alter < 18) da('wechselmodell', 'lage'); da('schueler', 'lage');
      if (s.wahlOffen) aus.push({ id: 'elternWie', seite: v, person: i });
    }
    s.fragen.forEach(function (y) { if (!y.q.hand && !s.w(y.q.id)) aus.push({ id: y.q.id, seite: v, person: y.person }); });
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
    a = sauber(a); if (!a.personen.length) return []; if (v === 'WBA') return eintraegeWba(a, tag);
    var i = person || 0, f = FRAGEN[v] && a.personen[i] ? noetig(a, v, i, tag) : null; if (!f || f.vielleicht) return [];
    var s = schreiber(), st = stand(a, v, i, tag), x = st.x, p = x.p, kp = KOPFPERSON[v];
    kopf(s, a); s.t(kp[0], txt(p.vor)); s.t(kp[1], txt(p.nach)); if (kp[2]) s.t(kp[2], datum(p.geb));
    if (v === 'VE') { if (p.rolle === 'partner') s.k('rbtnPartner', 'ja'); else if (st.w('partner') === 'ja') return []; }
    if (v === 'HG' && x.imHaushalt) { var mit = a.personen[x.eltern]; s.t('txtfBGVorname', txt(mit.vor)); s.t('txtfBGNachname', txt(mit.nach)); s.t('txtfVerwandschaftsverhaeltnis', 'Kind'); }
    if (v === 'UH1') {
      var seit = datum(p.getrenntSeit, true, tag), g = p.familienstand === 'getrennt';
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
      var q = y.q, w = st.w(q.id); if (!w) return;
      if (q.art === 'jn') s.k(q.feld, w); else if (q.art === 'kreuz') s.x(q.feld, w === 'ja'); else if (q.art === 'wahl') s.x(q.kreuze[w], true);
      else if (q.art === 'bg') { var b = wem(a, w); s.t(q.feld[0], txt(b.vor)); s.t(q.feld[1], txt(b.nach)); } else s.t(q.feld, w);
    });
    return s.aus;
  }

  // ---------- Von Hand (Schlüssel, Texte in HAND) ----------
  function vonHand(a, v, person, tag) {
    a = sauber(a); if (v === 'WBA') return vonHandWba(a, tag);
    var i = person || 0, f = FRAGEN[v] && a.personen[i] ? noetig(a, v, i, tag) : null, aus = []; if (!f || f.vielleicht) return ['ganz', 'unterschrift'];
    var st = stand(a, v, i, tag), x = st.x, w = st.w, dazu = function (k) { if (aus.indexOf(k) < 0) aus.push(k); };
    if (v === 'VE' && x.p.rolle !== 'partner' && w('partner') === 'ja') return ['ganz', 'unterschrift'];
    st.fragen.forEach(function (y) { if (y.q.hand && !w(y.q.id)) dazu(y.q.hand); });
    if (['e1Land', 'e2Land', 'exLand'].some(function (l) { return w(l) && !inland(w(l)); })) dazu('plzAusland');
    if (w('e1Stand') === 'verstorben' || w('e2Stand') === 'verstorben' || w('exVerstorben') === 'ja') dazu('erben');
    if (v === 'UH3' && x.imHaushalt) { dazu('landEltern'); if (!txt(a.personen[x.eltern].geburtsname)) dazu('geburtsnameEltern'); if (!anschrift(a).str && jn((a.personen[0].jn || {}).keinWohnsitz) === 'ja') dazu('anschrift'); }
    if (v === 'SV') { var alle = st.fragen.filter(function (y) { return y.q.id !== 'zuschuss'; }); if (alle.every(function (y) { return w(y.q.id) === 'nein'; })) dazu('kasseWaehlen'); dazu('merkblaetter'); }
    return aus.concat('unterschrift');
  }

  // ---------- Weiterbewilligungsantrag ----------
  // a.wba: { ende, haushaltStimmt, wohnungStimmt, geldStimmt, anspruchStimmt, verhaeltnis: { id: Text }, zinsen, nebenkostenEigentum, heizkostenEigentum, lohn: { id: Betrag },
  //   kinderEinkommen, kinderSozial, leistungen: { id: { <Art>: { stelle, betrag } } }, absetzung + absetzungen: [{ wem, art, betrag, tag }], ehrenaemter: [{ wem, art, tag }], andereArt,
  //   absehbar: ['Familie' …] oder ['Keine'], absehbarText, vergangen + aenderungen: [{ wem, art, tag }] }
  var STIMMT = { haushaltStimmt: 'Stimmen Adresse und Personen im Haushalt heute noch?', wohnungStimmt: 'Stimmen Miete und Wohnkosten heute noch?', geldStimmt: 'Stimmen Arbeit und alles Geld, das ihr bekommt, heute noch?', anspruchStimmt: 'Stimmen die Angaben zu Unfällen und zu Ansprüchen gegen andere heute noch?' };
  var ABSEHBAR = { Familie: 'Jemand heiratet, trennt sich oder lässt sich scheiden', Umzug: 'Ihr zieht in den nächsten 6 Monaten alle um', Auzug: 'Jemand zieht ein oder aus', KV: 'Bei der Kranken- oder Pflegeversicherung ändert sich etwas',
    Erwerb: 'Gesundheit oder Arbeitsfähigkeit ändert sich', Sonstiges: 'Etwas anderes, zum Beispiel Ausbildung oder Studium' };
  var FRAGENWBA = { ende: 'Bis wann läuft dein Bescheid? (Monat.Jahr)', verhaeltnis: 'Wie ist die Person mit dir verwandt?', zinsen: 'Zahlt ihr Zinsen für das Haus oder die Wohnung?', nebenkostenEigentum: 'Habt ihr Nebenkosten, zum Beispiel Grundsteuer oder Wasser?',
    heizkostenEigentum: 'Habt ihr Heizkosten?', lohn: 'Wie viel Lohn im Monat?', kinderEinkommen: 'Hat ein Kind unter 15 eigenes Geld aus Arbeit, Selbständigkeit, Ehrenamt, Vermietung oder Online-Plattformen?',
    kinderSozial: 'Bekommt ein Kind unter 15 selbst Leistungen, zum Beispiel Unterhalt, Unterhaltsvorschuss, Kindergeld oder Rente?', leistungen: 'Wer zahlt das Geld, und wie viel im Monat?', absetzung: 'Haben sich Kosten für die Arbeit geändert, zum Beispiel für den Arbeitsweg?',
    absetzungen: 'Welche Kosten, bei wem, wie viel im Monat, seit wann?', ehrenaemter: 'Welches Ehrenamt, bei wem, wann kam das Geld?', andereArt: 'Was für anderes Geld ist das?', absehbar: 'Ändert sich bald etwas?', absehbarText: 'Was ändert sich?',
    vergangen: 'Gab es seit dem letzten Antrag Änderungen, die das Jobcenter noch nicht weiß? Zum Beispiel Vermögen, Schwangerschaft, neues Konto, Familienstand, Todesfall oder Schwerbehinderung', aenderungen: 'Was hat sich geändert, bei wem und wann?', bgNr: 'Nummer der Bedarfsgemeinschaft (steht auf dem Bescheid)' };
  // Nr. 20 nennt Sozialleistungen, Unterhalt, Renten und Sachbezüge; Nr. 21 „andere (nicht aufgeführte)“, darunter digitale Plattformen und Vermietung
  var LEISTUNG = { Wohngeld: 'Wohngeld', Arbeitslosengeld: 'Arbeitslosengeld', Krankengeld: 'Krankengeld', 'Übergangsgeld': 'Übergangsgeld', Kurzarbeitergeld: 'Kurzarbeitergeld', Insolvenzgeld: 'Insolvenzgeld', Elterngeld: 'Elterngeld', Kindergeld: 'Kindergeld',
    Kinderzuschlag: 'Kinderzuschlag', Unterhalt: 'Unterhalt', Unterhaltsvorschuss: 'Unterhaltsvorschuss', BAfoeG: 'BAföG', BAB: 'BAB', Ausbildungsgeld: 'Ausbildungsgeld', Renten: 'Rente', Sozialhilfe: 'Sozialhilfe', Sachbezuege: 'Sachbezüge' };
  var ANDERE = { Vermietung: 'Vermietung oder Verpachtung', Digital: 'digitale Plattformen' };
  function name(p) { var v = txt(p.vor), n = txt(p.nach); return v && n ? v + ' ' + n : ''; }
  function verhaeltnis(a, i) {
    var p = a.personen[i], ich = a.personen[0], f = p.familienstand;
    if (p.rolle === 'partner') return !f || !ich.familienstand ? '' : f === ich.familienstand && f === 'verheiratet' ? 'Ehepartner/in' : f === ich.familienstand && f === 'eingetragen' ? 'Lebenspartner/in' : 'Partner/in';
    if (p.rolle === 'kind' && p.beziehung === 'leiblich') return 'Kind'; if (p.rolle === 'kind' && p.beziehung === 'partnerkind') return 'Kind Partner/in';
    return txt(((a.wba || {}).verhaeltnis || {})[p.id]);
  }
  // Alles Geld der Bedarfsgemeinschaft. ''= noch nicht zu sagen. „nein“ nur, wenn alle ab 15 „nein“ gesagt haben UND die Frage zu Kindern unter 15 verneint ist
  function lage(a, tag) {
    var w = a.wba || {}, xs = a.personen.map(function (p, i) { return sicht(a, i, tag); }), gross = xs.filter(function (x) { return x.blatt === 'HA' || x.blatt === 'WEP'; }), kinder = xs.filter(function (x) { return x.blatt === 'KI'; }), unklar = xs.some(function (x) { return x.blatt === null; });
    var ein = function (x) { return Array.isArray(x.p.einnahmen) ? x.p.einnahmen : []; }, bekannt = function (x) { return ein(x).some(function (y) { return K().EINNAHMEN.indexOf(y) >= 0; }) || ein(x).indexOf('Keine') >= 0; };
    var alle = function (lies, kind) { var l = gross.map(lies); return l.indexOf('ja') >= 0 ? 'ja' : unklar || l.indexOf('') >= 0 ? '' : !kinder.length ? 'nein' : jn(w[kind]) === 'nein' ? 'nein' : ''; };
    var habe = function (arten) { return function (x) { return !bekannt(x) ? '' : ein(x).some(function (y) { return arten.indexOf(y) >= 0; }) ? 'ja' : 'nein'; }; };
    var sozial = alle(habe(Object.keys(LEISTUNG)), 'kinderSozial'); if (kinder.length && jn(w.kinderSozial) === 'ja') sozial = 'ja';
    var zeilen = []; // Nr. 20: [Person, Art, Stelle, Betrag]; Reihenfolge der Personen, dann wie im Vordruck EK
    gross.concat(kinder).sort(function (x, y) { return x.i - y.i; }).forEach(function (x) {
      var von = (w.leistungen || {})[x.p.id] || {}, arten = x.blatt === 'KI' ? (jn(w.kinderSozial) === 'ja' ? Object.keys(von) : []) : ein(x);
      Object.keys(LEISTUNG).forEach(function (art) { if (arten.indexOf(art) < 0) return; var z = von[art] || {}; zeilen.push({ person: x.i, art: art, werte: [name(x.p), LEISTUNG[art], txt(z.stelle), K().betrag(z.betrag)] }); });
    });
    return { w: w, gross: gross, kinder: kinder, arbeit: alle(function (x) { return x.p.arbeit === 'ja' || x.jn('selbstJetzt') === 'ja' ? 'ja' : x.jn('selbstJetzt') ? jn(x.p.arbeit) : ''; }, 'kinderEinkommen'), // wie EK Nr. 8 (gleicher Wortlaut)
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
      tabelle(a.personen.map(function (p, i) { return i ? [txt(p.vor), txt(p.nach), datum(p.geb, true, tag), verhaeltnis(a, i)] : []; }).slice(1).filter(function (z) { return z.every(Boolean); }), ['txtfWohnenVorname', 'txtfWohnenName', 'dateWohnenGeb', 'txtfWohnenVerwandt'], 1, 7);
    }
    if (jn(w.wohnungStimmt) === 'ja') {
      aus(ha, /^rbtnBedarfUnterkunft$/); var miete = a.wohnen === 'miete', eigen = a.wohnen === 'eigentum';
      if (miete || eigen) { s.k('rbtnMiete', miete ? 'ja' : 'nein'); s.k('rbtnEigentum', eigen ? 'ja' : 'nein'); }
      if (miete) aus(kdu, /^(chbx|numf)Bedarf/);
      if (eigen) { s.x('chbxEigentumZinsen', w.zinsen === 'ja'); s.x('chbxEigentumNebenkosten', w.nebenkostenEigentum === 'ja'); s.x('chbxEigentumHeizkosten', w.heizkostenEigentum === 'ja'); }
    }
    if (jn(w.geldStimmt) === 'ja') {
      s.k('rbtnBGEinkommen', l.arbeit); tabelle(l.lohn.filter(voll).map(function (z) { return z.werte; }), ['txtfEinkName', 'txtfEinkAG', 'numfEinkEuro'], 1, 4);
      s.k('rbtnBGEinkommenFreiberuf', l.selbst); s.k('rbtnBGEinkommenEhrenamt', l.ehrenamt);
      if (l.ehrenamt === 'ja') tabelle(liste(a, w.ehrenaemter, ['art', 'tag'], tag).ganz, ['txtfAufwandName', 'txtfAufwandArt', 'dateAufwandZahlung'], 1, 2);
      s.k('rbtnBGEinkommenSozial', l.sozial); tabelle(l.zeilen.filter(voll).map(function (z) { return z.werte; }), ['txtfEKSozialName', 'txtfEKSozialArt', 'txtfEKSozialStelle', 'numfEKSozialEuro'], 2, 4); // FALLE: Zeile 1 heißt im PDF Z2
      s.k('rbtnBGEinkommenAndere', l.andere);
      if (l.andere === 'ja' && (l.andereArten.indexOf('Sonstige') < 0 || txt(w.andereArt))) s.t('txtfBGEinkommenAndere', l.andereArten.map(function (y) { return ANDERE[y] || txt(w.andereArt); }).join(', '));
    }
    s.k('rbtnAusgaben', w.absetzung); if (w.absetzung === 'ja') tabelle(liste(a, w.absetzungen, ['art', 'betrag', 'tag'], tag).ganz, ['txtfAusgabenName', 'txtfAusgabenArt', 'numfAusgabenEuro', 'dateAusgabenAenderung'], 1, 4);
    absehbar(w).forEach(function (y) { if (y !== 'Keine' && (y !== 'Sonstiges' || txt(w.absehbarText))) s.x('chbxAenderung' + y, true); }); if (absehbar(w).indexOf('Sonstiges') >= 0) s.t('txtfAenderungSonstiges', txt(w.absehbarText));
    if (jn(w.anspruchStimmt) === 'ja') { s.k('rbtnBGAenderungAnspruch', anspruch(a, 'anspruchDritte', tag)); s.k('rbtnBGAenderungUnfall', anspruch(a, 'unfall', tag)); }
    s.k('rbtnAenderungVergangen', w.vergangen); if (w.vergangen === 'ja') tabelle(liste(a, w.aenderungen, ['art', 'tag'], tag).ganz, ['txtfAenderungName', 'txtfAenderungArt', 'dateAenderungTag'], 2, 4); // FALLE: Zeile 1 heißt im PDF Z2
    return s.aus;
  }
  var AKTEWBA = GRUND.concat(ADR, ['familienstand', 'beziehung', 'keinWohnsitz', 'wohnen', 'personenWohnung', 'pauschal', 'grundmiete', 'nebenkosten', 'heizkosten', 'pauschalmiete', 'sonstigeKosten', 'sonstigerBetrag', 'arbeit', 'ag', 'selbstJetzt', 'zweiteStelle', 'ehrenamt', 'einnahmen', 'anspruchDritte', 'unfall']);
  function fehlendeWba(a, tag) {
    var l = lage(a, tag), w = l.w, aus = grundlage(a, tag, function () { return true; }, AKTEWBA), f = function (id, person, mehr) { var y = Object.assign({ id: id, seite: 'WBA' }, mehr); if (person != null) y.person = person; aus.push(y); };
    if (!txt(a.bgNr)) f('bgNr'); if (!monat(w.ende)) f('ende');
    Object.keys(STIMMT).forEach(function (y) { if (jn(w[y]) !== 'ja') f(y, null, jn(w[y]) ? { grund: 'aktualisieren' } : null); });
    a.personen.forEach(function (p, i) {
      if (!i) return; if (!K().datum(p.geb) && !aus.some(function (y) { return y.id === 'geb' && y.person === i; })) aus.push({ id: 'geb', seite: 'person', person: i });
      if (p.rolle === 'andere' || (p.rolle === 'kind' && /^(geschwister|sonstig)$/.test(p.beziehung))) { if (!verhaeltnis(a, i)) f('verhaeltnis', i); }
    });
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
    wenn(jn((a.personen[0].jn || {}).keinWohnsitz) === 'ja', 'anschrift');
    wenn(mitbewohner(a, tag), 'mitbewohner'); wenn(a.personen.length > 8, 'mehrPersonen');
    wenn(l.gross.some(function (x) { return x.p.arbeit === 'ja' && x.jn('zweiteStelle') === 'ja'; }), 'zu:zweiteStelle'); wenn(l.lohn.length > 4, 'mehrArbeit'); wenn(l.selbst === 'ja', 'selbstEinkommen');
    wenn(l.kinder.length && w.kinderEinkommen === 'ja', 'kinderEinkommen'); wenn(l.zeilen.length > 4, 'mehrLeistungen');
    wenn(w.absetzung === 'ja' && mehr(w.absetzungen, ['art', 'betrag', 'tag'], 4), 'mehrAbsetzungen'); wenn(l.ehrenamt === 'ja' && mehr(w.ehrenaemter, ['art', 'tag'], 2), 'mehrEhrenamt'); wenn(w.vergangen === 'ja' && mehr(w.aenderungen, ['art', 'tag'], 4), 'mehrAenderungen');
    wenn(anspruch(a, 'anspruchDritte', tag) === 'andere', 'anspruchAndere'); wenn(anspruch(a, 'unfall', tag) === 'andere', 'unfallAndere');
    return aus.concat('kontoauszuege', 'unterschrift');
  }
  // Texte zu vonHand() (Deutsch; Übersetzung mit der Einbindung)
  var HAND = { ganz: 'Das ganze Formular', unterschrift: 'Datum und Unterschrift', geburtsnameAussen: 'Früherer Name des Elternteils oder der früheren Partnerin oder des früheren Partners, wenn anders', wohnhaftBeiAussen: 'Bei wem diese Person wohnt, wenn du es weißt', plzAusland: 'Postleitzahl im Ausland',
    erben: 'Wer geerbt hat, mit Kontaktdaten (unter „Sonstige Mitteilungen“)', landEltern: 'Land des Elternteils im Haushalt', geburtsnameEltern: 'Früherer Name des Elternteils im Haushalt, wenn anders', anschrift: 'Anschrift', gruende: 'Warum ihr nicht füreinander einsteht, falls das so ist',
    gesamtkosten: 'Kosten der ganzen Wohnung, wenn du sie kennst', kasseWaehlen: 'Eine gesetzliche Krankenkasse wählen und den Nachweis in zwei Wochen abgeben', merkblaetter: 'Vor der Unterschrift die zwei Merkblätter zur Krankenversicherung lesen (steht im Formular)', mitbewohner: 'Mit wem du sonst noch zusammenwohnst',
    mehrPersonen: 'Weitere Personen im Haushalt (die Tabelle hat 7 Zeilen)', 'zu:zweiteStelle': 'Zweiter Arbeitgeber mit Lohn', mehrArbeit: 'Weitere Personen mit Arbeit', selbstEinkommen: 'Einkommen aus Selbständigkeit (Anlage EKS)', kinderEinkommen: 'Eigenes Geld eines Kindes unter 15', mehrLeistungen: 'Weitere Leistungen (die Tabelle hat 4 Zeilen)',
    mehrAbsetzungen: 'Weitere geänderte Kosten', mehrEhrenamt: 'Weitere Ehrenämter', mehrAenderungen: 'Weitere Änderungen', anspruchAndere: 'Frage 24: Jemand in deinem Haushalt hat Ansprüche gegen andere', unfallAndere: 'Frage 25: Jemand in deinem Haushalt wurde durch andere verletzt', kontoauszuege: 'Kontoauszüge aller Konten der letzten drei Monate beilegen' };

  return { FRAGEN: FRAGEN, FRAGENWBA: FRAGENWBA, STIMMT: STIMMT, ABSEHBAR: ABSEHBAR, LEISTUNG: LEISTUNG, HAND: HAND, ablage: ablage, ablageWba: ablageWba, neuerWba: neuerWba, elternWahl: function (a, i, tag) { return elternWahl(sauber(a), i, tag); },
    formulare: formulare, formulareWba: formulareWba, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand };
})();
if (typeof module !== 'undefined') module.exports = AkteAnlagen;
