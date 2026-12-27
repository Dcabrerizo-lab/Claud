// Grundsicherung im Alter und bei Erwerbsminderung und Hilfe zum Lebensunterhalt (SGB XII, 4. und 3. Kapitel) aus der Haushaltsakte. Auftrag David 25.12.2026.
// Es gibt kein bundesweites Muster und keinen Landesvordruck: Jedes Sozialamt hat einen eigenen, meist einen für beide Leistungen (docs/VORDRUCKE-LAENDER.md).
//   form 'H'  = Region Hannover 50.02_001 (09-2026), 'SR' = Landkreis Straubing-Bogen (Bayern, Stand 01.03.2020); beide Dateien gelesen am 25.12.2026
//   form ''   = jedes andere Sozialamt: datenblatt() mit allen üblichen Angaben zum Abschreiben oder Beilegen
// Füllen: SozialhilfeAntrag.fuellen(P, L, bytes, eintraege(…)) mit P = pdf.js, L = pdf-lib (nur SR). Reiner Rechenteil, keine Oberfläche, kein Speicher.
// Grundsätze wie src/akte.js: nie raten, offene Frage nie „nein“, keine halbe Zeile, nie Unterschrift, ihr Datum, Vollmacht oder Einwilligung.
// Gesundheit (Behinderung, Pflege, Schwangerschaft, Ernährung …) wird hier eigens gefragt (p.gs), nie still aus den Antworten für andere Anträge übernommen; bekannte Angaben zeigt src/fragen-bekannt.js als Vorschlag, der erst nach der Bestätigung gilt.
//   a.gs = { leistung: gsa | hlu, wohnart, flaeche, … }; p.gs = { <Frage>: ja | nein, geld: { <Art>: { da, betrag, turnus } }, abzug: { <Art>: { da, betrag } }, vermoegen: { <Art>: { da, anzahl, betrag } } }
//   Beträge sind Monatsbeträge; turnus 'jahr' | 'einmal' nur, wenn etwas nicht monatlich kommt (passt in keine Monatsspalte → von Hand)
//   Stand: Wechselndes (Lebenslage, Einnahmen, Vermögen, Miete) gilt nur im Kalendermonat der Bestätigung (a.gs.stand, bestaetige(a, tag)); danach eine Frage (id 'stand') und nichts davon wird eingetragen
//   Die beiden Vordrucke gelten nur für das genannte Sozialamt (nurStelle). Andere Stelle oder unbekannte Fassung (Fehler 'fassung') → datenblatt()
var SozialhilfeAntrag = (function () {
  'use strict';
  /* global Akte, WohngeldAntrag, Rules, Gehoert, PersonenStand */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; }, GE = function () { return typeof Gehoert !== 'undefined' ? Gehoert : node ? require('./gehoert.js') : null; };
  var gs = function (o) { return (o && o.gs) || {}; }, hat = function (l, form) { return l.indexOf(form === 'H' ? 'H' : form === 'SR' ? 'S' : 'D') >= 0; }; // Kürzel: H, S (SR), D (Datenblatt)
  var LEISTUNG = { gsa: 'Grundsicherung im Alter und bei Erwerbsminderung', hlu: 'Hilfe zum Lebensunterhalt' };
  var WOHNART = { miete: 'zur Miete', untermiete: 'zur Untermiete', eigentum: 'im eigenen Haus oder in der eigenen Wohnung', mietfrei: 'mietfrei', wohnform: 'in einer besonderen Wohnform', heim: 'in einem Pflegeheim oder einer anderen stationären Einrichtung', ohne: 'ohne feste Wohnung' };
  var HEIZART = { oel: 'Öl', gas: 'Gas', strom: 'Strom', fern: 'Fernwärme', wp: 'Wärmepumpe', holz: 'Holz', kohle: 'Kohle', sonst: 'Sonstiges' };
  var KV = { pflicht: 'pflichtversichert', freiwillig: 'freiwillig versichert', familie: 'familienversichert', privat: 'privat versichert', rentner: 'versichert als Rentnerin/Rentner', keine: 'zurzeit nicht krankenversichert' };
  var FAMTEXT = { ledig: 'ledig', verheiratet: 'verheiratet', getrennt: 'getrennt lebend', eingetragen: 'eingetragene Lebenspartnerschaft', geschieden: 'geschieden', verwitwet: 'verwitwet', aufgehoben: 'Lebenspartnerschaft aufgehoben' };
  var EX = { nein: 'nein', verzicht: 'auf Unterhalt verzichtet', erhalte: 'ja, Unterhalt wird schon gezahlt', offen: 'ja, noch nicht geltend gemacht', geltend: 'ja, schon geltend gemacht', titel: 'ja, es gibt einen Unterhaltstitel' };
  var TURNUS = { monat: 'im Monat', jahr: 'im Jahr', einmal: 'einmalig' }, ENDE = /^(getrennt|geschieden|aufgehoben)$/;

  // ---------- Ja/Nein-Fragen je Person (antragstellende Person und zweite Spalte): [id, Wortlaut, Vordrucke, wenn, Einzelheiten von Hand bei „ja“] ----------
  var ja = function (id) { return function (p) { return gs(p)[id] === 'ja'; }; };
  var FRAGEN = [
    ['sozialleistungen', 'Schon früher Sozialleistungen erhalten', 'H', null, 1], ['sgb2oder12', 'Schon früher Grundsicherung oder andere Leistungen nach SGB II oder SGB XII erhalten', 'SD', null, 1],
    ['spaetaussiedler', 'Spätaussiedlerin/Spätaussiedler', 'HSD', null, 1], ['ausland', 'Zeiten im Ausland gelebt', 'HD', null, 1], ['arbeitAusland', 'Früher im Ausland gearbeitet', 'HSD', function (p, form) { return form !== 'H' || ja('ausland')(p); }, 1],
    ['betreuung', 'Rechtliche Betreuung, Bevollmächtigte oder Beistand', 'HSD', null, 1],
    ['stationaer', 'Lebt in einer stationären Pflegeeinrichtung oder besonderen Wohnform', 'HSD', null, 1], ['unterbringung', 'Voll- oder teilstationär untergebracht (z. B. Werkstatt, Tagesstätte, Heim, Krankenhaus)', 'S', null, 1],
    ['teilstationaer', 'Besucht eine Werkstatt für behinderte Menschen, Tagesstätte oder Tagesförderstätte', 'HD', null, 1], ['verlassen2Monate', 'In den letzten zwei Monaten eine stationäre Einrichtung verlassen', 'HSD', null, 1],
    ['minderjaehrigAussen', 'Bis vor zwei Monaten als Minderjährige/r außerhalb des elterlichen Haushalts gelebt', 'HSD', null, 1], ['umzug12', 'In den letzten 12 Monaten umgezogen', 'SD', null, 1], ['eingliederung', 'Bezieht ambulante Eingliederungshilfe', 'SD', null, 1],
    ['angehoerige100000', 'Ein Elternteil oder ein Kind hat mehr als 100.000 € Einkommen im Jahr', 'HSD', null, 1],
    ['erwerbsgemindert', 'Erwerbsgemindert oder arbeitsunfähig', 'HSD'], ['emDauer', 'Voll erwerbsgemindert auf Dauer', 'HSD', ja('erwerbsgemindert')], ['behindert', 'Behindert', 'SD'], ['pflegebeduerftig', 'Pflegebedürftig', 'SD'],
    ['fremdverschulden', 'Durch Fremdverschulden verursacht', 'SD', function (p) { return ja('erwerbsgemindert')(p) || ja('behindert')(p) || ja('pflegebeduerftig')(p); }, 1],
    ['ausweis', 'Schwerbehindertenausweis', 'HSD'], ['merkG', 'Merkzeichen G oder aG', 'HD', ja('ausweis')],
    ['schwanger', 'Schwanger', 'HSD'], ['alleinerziehend', 'Allein erziehend', 'HD'], ['ernaehrung', 'Braucht wegen Krankheit oder Behinderung eine besondere, teure Ernährung', 'HSD', null, 1],
    ['mittagessen', 'Nimmt am Mittagessen in einer Werkstatt oder Tagesstruktur teil', 'HD', null, 1], ['hilfePflege', 'Braucht Leistungen der Hilfe zur Pflege', 'HD', null, 1], ['altenhilfe', 'Hat wegen des Alters Schwierigkeiten im täglichen Leben', 'H', null, 1],
    ['beihilfe', 'Beihilfeberechtigt bei Krankheit oder Pflege', 'HD', null, 1], ['taetig', 'Übt zurzeit eine Tätigkeit aus', 'HD'],
    ['leistungOffen', 'Leistung beantragt, aber noch keine Zahlung erhalten', 'HD', null, 1], ['uebertragen', 'In den letzten zehn Jahren Vermögen auf andere übertragen (z. B. Schenkung)', 'HSD', null, 1]
  ];
  // Zeile 126 in Hannover zählt auf, was gemeint ist (Reihenfolge = Kreuz). Der Arbeitsbereich einer Werkstatt steht dort nicht: „nein“ und Hinweis, aber wichtig für stelle(). p.gs.tagsueber; ältere Antwort p.gs.teilstationaer ja/nein gilt weiter
  var TAGSUEBER = { werkstattEb: 'Eingangs- oder Berufsbildungsbereich einer Werkstatt für behinderte Menschen', anbieterEb: 'Eingangs- oder Berufsbildungsbereich bei einem anderen Leistungsanbieter', ausbildung: 'Ausbildung mit Budget für Ausbildung', foerder: 'Tagesförderstätte', tagesstaette: 'Tagesstätte', heimintern: 'heiminterne Tagesstruktur', werkstattArbeit: 'Arbeitsbereich einer Werkstatt für behinderte Menschen', nein: 'nein' };
  // Nur gefragt, im Vordruck kein eigenes Feld: H erwerbsgemindert, SR stationaer, beide emDauer (für stelle() und die Zahl der Bewohner)
  var OHNE_FELD = { H: ['erwerbsgemindert', 'emDauer'], SR: ['stationaer', 'emDauer'] };
  // ---------- Einnahmen je Monat: [Art, Wortlaut, Vordrucke mit eigener Zeile, Zeile in SR] ----------
  // Gefragt werden in JEDER Fassung alle Arten: „Kein Einkommen“ stimmt nur, wenn alles verneint ist. Art ohne eigene Zeile → in H und SR unter „Sonstige Einkünfte“ mitgezählt
  // und in vonHand genannt ('unterSonstige:…'). Ausnahme Grundrentenzuschlag in SR: steckt meist schon in der Rente → nicht zählen, nur nennen ('nichtEingetragen:…')
  var GELD = [
    ['emrente', 'Erwerbsminderungsrente', 'HSD', 'Renten'], ['altersrente', 'Altersrente oder Pension', 'HSD', 'Renten'], ['grundrente', 'Grundrentenzuschlag (steckt meist schon in der Rente)', 'HD'], ['landwirt', 'Landwirtschaftliches Altersgeld', 'HSD', 'Renten'],
    ['unfallrente', 'Unfallrente', 'HSD', 'Renten'], ['witwenrente', 'Witwen-, Witwer- oder Waisenrente', 'HSD', 'Renten'], ['betriebsrente', 'Betriebs- oder Werksrente', 'HSD', 'Renten'], ['auslandsrente', 'Ausländische Rente', 'HSD', 'Renten'],
    ['sonstrente', 'Sonstige Rente', 'HSD', 'Renten'], ['privatrente', 'Private Rente (z. B. Riester)', 'HSD', 'Altersvorsorge'], ['kindergeld', 'Kindergeld', 'HSD', 'Kindergeld'], ['kinderzuschlag', 'Kinderzuschlag', 'HSD', 'Kindergeld'],
    ['elterngeld', 'Elterngeld oder Familiengeld', 'HSD', 'Elterngeld'], ['mutterschaft', 'Mutterschaftsgeld', 'SD', 'Mutterschaftsgeld'], ['wohngeld', 'Wohngeld', 'HSD', 'Wohngeld'], ['krankenkasse', 'Leistung der Krankenkasse (z. B. Krankengeld)', 'HSD', 'Krankenversicherung'],
    ['pflegekasse', 'Leistung der Pflegekasse (z. B. Pflegegeld)', 'HSD', 'Pflegeversicherung'], ['uebergangsgeld', 'Übergangsgeld', 'SD', 'Übergangsgeld'], ['ggeld', 'Grundsicherungsgeld (SGB II)', 'HSD', 'GrundsicherungSGBII'],
    ['alg', 'Leistung der Arbeitsagentur (z. B. Arbeitslosengeld, Berufsausbildungsbeihilfe)', 'HSD', 'Arbeitsförderung_SGBIII'], ['bafoeg', 'BAföG', 'HSD', 'Bafög'], ['uvg', 'Unterhaltsvorschuss', 'HSD', 'UVG'], ['unterhalt', 'Unterhalt', 'HSD', 'Unterhalt'],
    ['lohn', 'Lohn, Gehalt oder Ausbildungsvergütung', 'HSD', 'Einkommen'], ['wfbm', 'Entgelt der Werkstatt für behinderte Menschen', 'HSD', 'Einkommen'], ['gewerbe', 'Gewerbe oder selbständige Tätigkeit', 'HSD', 'Selbstständig'],
    ['landforst', 'Land- und Forstwirtschaft', 'HSD', 'Land_Forst'], ['ehrenamt', 'Ehrenamtliche Tätigkeit', 'SD', 'Ehrenamt'], ['sonstTaetig', 'Sonstige Tätigkeit (z. B. Kinderbetreuung, Unterricht)', 'HD', 'Sonstige'], ['vermietung', 'Vermietung und Verpachtung (ohne Untermiete)', 'HSD', 'Vermietung'],
    ['kapital', 'Zinsen und andere Kapitalerträge', 'HSD', 'Kapitalerträge'], ['steuer', 'Steuererstattung', 'HSD', 'Steuererstattung'], ['geldwert', 'Geldwerte Ansprüche (z. B. freies Essen, Wohnrecht, Leibrente)', 'HSD', 'Geldwerte_Ansprüche'],
    ['asylblg', 'Asylbewerberleistungen', 'SD', 'Asylbewerberleistungen'], ['versorgung', 'Leistungen nach dem Bundesversorgungsgesetz', 'SD', 'Bundesversorgungsgesetz'], ['lastenausgleich', 'Leistungen des Lastenausgleichsamts', 'SD', 'Lastenausgleichsamt'], ['usg', 'Unterhaltssicherung (USG)', 'SD', 'USG'],
    ['online', 'Einnahmen aus Onlineverkäufen', 'HD', 'Sonstige'], ['sonst', 'Sonstige Einkünfte', 'HSD', 'Sonstige']
  ];
  var ABZUG = [
    ['steuern', 'Steuern auf das Einkommen', 'HSD', 'Steuern'], ['sv', 'Sozialversicherungsbeiträge', 'HSD', 'SV-Beiträge'], ['arbeitsmittel', 'Arbeitsmittel', 'HSD', 'Arbeitsmittel'], ['verbaende', 'Beiträge für Gewerkschaft oder Verbände', 'HSD', 'Berufsverbände'],
    ['haftpflicht', 'Private Haftpflichtversicherung', 'HSD', 'Haftpflicht'], ['hausrat', 'Hausratversicherung', 'HSD', 'Hausrat'], ['altersvorsorge', 'Altersvorsorgebeiträge', 'HSD', 'Altersvorsorge'], ['sterbe', 'Sterbeversicherung oder Bestattungsvorsorge', 'HSD', 'Sterbegeld'],
    ['kfz', 'Kfz-Haftpflichtversicherung', 'HSD', 'Sonstiges_Versicherung'], ['unfall', 'Unfallversicherung', 'SD', 'Unfallversicherung'], ['versicherung', 'Sonstige Versicherungen', 'SD', 'Sonstiges_Versicherung'], ['abzugSonst', 'Sonstige Ausgaben', 'SD', 'Sonstiges']
  ];
  // ---------- Vermögen: [Art, Wortlaut, Angabe in H: b Betrag, a Anzahl, j nur ja/nein] ---------- (SR verlangt dafür das eigene Formblatt „Vermögenserklärung“)
  var VERM = [['bargeld', 'Bargeld', 'b'], ['giro', 'Girokonten', 'a'], ['onlinekonto', 'Guthaben auf Onlinekonten', 'b'], ['verwahr', 'Verwahrgeld- oder Barbetragskonto im Heim', 'a'], ['spar', 'Sparguthaben', 'a'], ['sparvertrag', 'Sparverträge', 'a'], ['bauspar', 'Bausparverträge', 'a'],
    ['wertpapier', 'Wertpapiere, Aktien, Fonds, Depots', 'a'], ['leben', 'Lebensversicherungen', 'a'], ['bestattung', 'Sterbeversicherungen, Bestattungsvorsorge', 'a'], ['haus', 'Haus oder Eigentumswohnung (auch im Ausland)', 'a'], ['grund', 'Sonstiger Grundbesitz (auch im Ausland)', 'a'],
    ['garten', 'Campingplatz oder Kleingarten', 'a'], ['kfz', 'Kraftfahrzeuge', 'a'], ['privatvorsorge', 'Private Altersvorsorge (z. B. Riester)', 'j'], ['rechte', 'Ansprüche aus Übertragungsverträgen (z. B. Wohnrecht, Nießbrauch)', 'j'], ['forderung', 'Forderungen gegen andere (z. B. Lohn, Erbe)', 'j'], ['vermSonst', 'Sonstiges Vermögen', 'j']];
  // ---------- Wohnung, ja/nein mit Monatsbetrag ----------
  var ENTHALTEN = [['strom', 'Haushaltsstrom in der Miete enthalten', 'SD'], ['garage', 'Garage oder Stellplatz in der Miete enthalten', 'SD'], ['kabel', 'Kabelfernsehen in der Miete enthalten', 'SD'], ['moebliert', 'Möbliert gemietet (Zuschlag)', 'HD'], ['stromVermieter', 'Zahlt Nebenkosten für Haushaltsstrom an die Vermieterin/den Vermieter', 'H'],
    ['heizStrom', 'Haushaltsstrom oder Kochenergie in den Heizkosten enthalten', 'SD'], ['heizWarmwasser', 'Warmwasser in den Heizkosten enthalten', 'SD'], ['untermieter', 'Einnahmen aus Untervermietung', 'HSD']];

  // ---------- Personen ----------
  // Kind, das nicht hier lebt (Rolle kindAussen vom Fragen-Bildschirm, p.lebtWoanders oder „nein“ beim Kindergeld): gehört nicht zum Haushalt, zählt nicht als Bewohner und stellt keinen Antrag mit. Der Platz in a.personen bleibt
  function aussen(p) { return p.rolle === 'kindAussen' || (p.rolle === 'kind' && (p.lebtWoanders === true || (p.kg || {}).beiMir === 'nein')); }
  function haushalt(a) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return !x.i || !aussen(x.p); }); }
  function partner(a) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.i && x.p.rolle === 'partner'; })[0] || null; }
  // Zwei Spalten: antragstellende Person und Partner. Nur Hannover: ohne Partner das erste eigene minderjährige Kind (kein Enkel), für das auch beantragt wird
  function spalten(a, tag, form) {
    var l = [{ p: (a.personen || [])[0] || {}, i: 0 }], z = partner(a);
    if (!z && form === 'H') z = haushalt(a).filter(function (x) { var y = A().alter(x.p.geb, tag); return x.i && x.p.rolle === 'kind' && x.p.beziehung === 'leiblich' && gs(x.p).mit === 'ja' && y !== null && y < 18; })[0];
    return z ? l.concat(z) : l;
  }
  function weitere(a, tag, form) { var s = spalten(a, tag, form).map(function (x) { return x.i; }); return haushalt(a).filter(function (x) { return s.indexOf(x.i) < 0 && !(form === 'SR' && imHeim(x.p)); }); } // SR „weitere Personen im Haushalt“: ohne Personen im Heim
  // Weitere Personen mit Angaben zum Einkommen: Datenblatt alle, SR zwei Spalten, Hannover keine (Ergänzungsbogen)
  function weitereGeld(a, tag, form) { return form === 'H' ? [] : weitere(a, tag, form).slice(0, form === 'SR' ? 2 : 99); }
  // Wer in einer stationären Einrichtung lebt, wohnt nicht in der Wohnung: zählt nicht zur Personenzahl und steht nicht in der Bewohnerliste
  function imHeim(p) { return gs(p).stationaer === 'ja'; }
  function bewohner(a) { return haushalt(a).filter(function (x) { return !imHeim(x.p); }).length; }
  function ichImHeim(a) { return imHeim((a.personen || [])[0]); }
  // Antragstellende Person im Heim, Partner zu Hause: Die Angaben zur Wohnung gehören dem Partner (H Seite 4, Hinweis 1) → von Hand
  function wohnungPartner(a) { var z = partner(a); return ichImHeim(a) && !!z && gs(z.p).stationaer === 'nein' && !/^(heim|wohnform|ohne)$/.test(gs(a).wohnart); }
  function ehe(a) { var i = (a.personen || [])[0] || {}, z = partner(a); return z && /^(verheiratet|eingetragen)$/.test(i.familienstand) && z.p.familienstand === i.familienstand ? i.familienstand : ''; }
  function kind15(p, tag) { var x = A().alter(p.geb, tag); return p.rolle === 'kind' && x !== null && x < 15; }
  function familienstand(p, tag) { return FAMTEXT[p.familienstand] ? p.familienstand : kind15(p, tag) ? 'ledig' : ''; }
  // Verhältnis erst, wenn der Familienstand beider bekannt ist und zusammenpasst
  function standKlar(a) { var z = partner(a); var i = ((a.personen || [])[0] || {}).familienstand; return !!z && !!FAMTEXT[i] && !!FAMTEXT[z.p.familienstand] && !eheUnklar(a); }
  // Nur eine Person des Paars ist verheiratet oder verpartnert: passt nicht zusammen
  function eheUnklar(a) { var z = partner(a), i = ((a.personen || [])[0] || {}).familienstand, e = /^(verheiratet|eingetragen)$/; return !!z && !!FAMTEXT[i] && !!FAMTEXT[z.p.familienstand] && i !== z.p.familienstand && (e.test(i) || e.test(z.p.familienstand)); }
  function verhaeltnis(p, a) {
    if (p.rolle === 'partner') return !standKlar(a) ? '' : { verheiratet: 'Ehepartner/in', eingetragen: 'Lebenspartner/in' }[ehe(a)] || 'Partner/in';
    // „geschwister“ meint in der Akte auch deren Kinder: Welches von beiden, wird gefragt, nie geraten
    if (p.rolle === 'kind' && p.beziehung === 'geschwister') return { geschwister: 'Bruder/Schwester', neffe: 'Neffe/Nichte' }[p.geschwisterArt] || (/^(Bruder\/Schwester|Neffe\/Nichte)$/.test(gs(p).verhaeltnis) ? gs(p).verhaeltnis : ''); // geschwisterArt gilt für alle Anträge; gs.verhaeltnis: ältere Antwort
    return p.rolle === 'kind' ? { leiblich: 'Kind', partnerkind: 'Kind der Partnerin/des Partners' }[p.beziehung] || txt(gs(p).verhaeltnis) : txt(gs(p).verhaeltnis);
  }
  function fremd(p) { return !!txt(p.staat) && !/^(deutsch|brd\b|bundesrepublik)/i.test(txt(p.staat)); }
  function gilt(q, p, form) { return hat(q[2], form) && (!q[3] || q[3](p, form)); }
  // Tätigkeit: Lohnarbeit in der Akte heißt „ja“; „nein“ nur, wenn auch Selbständigkeit verneint ist
  function wert(p, id) {
    var v = jn(gs(p)[id]), tu = gs(p).tagsueber; if (id === 'teilstationaer' && TAGSUEBER[tu]) return /^(nein|werkstattArbeit)$/.test(tu) ? 'nein' : 'ja'; if (v) return v; var j = p.jn || {};
    if (id === 'taetig') return p.arbeit === 'ja' || j.selbstJetzt === 'ja' ? 'ja' : p.arbeit === 'nein' && j.selbstJetzt === 'nein' ? 'nein' : '';
    if (/^(emDauer|angehoerige100000)$/.test(id) && gs(p)[id] === 'weiss') return 'weiss';
    return id === 'alleinerziehend' ? jn(j.alleinerziehend) : '';
  }

  // ---------- Stand ----------
  function frisch(stand, tag) { var s = String(stand || ''), t = String(tag || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) && /^\d{4}-\d{2}-\d{2}$/.test(t) && s <= t && s.slice(0, 7) === t.slice(0, 7); }
  function bestaetige(a, tag) { (a.gs = a.gs || {}).stand = tag; }
  // Anderer Mensch auf derselben Karte (src/personen-stand.js): seine Angaben sind weg. Andere erste Person: welche Leistung sie beantragt und wer wie mit ihr verwandt ist, neu; die Wohnung bleibt, alles Übrige erst nach „Stimmen diese Angaben noch?“
  var BEREICHE = [{ bereich: 'gs', alt: function (a) { return [a.gs]; }, weg: function (a, w) { var neu = w.karten.indexOf(((a.personen || [])[0] || {}).id) >= 0; (a.personen || []).forEach(function (p) { if (w.karten.indexOf(p.id) >= 0) delete p.gs; else if (neu && p.gs) delete p.gs.verhaeltnis; }); if (neu && a.gs) { delete a.gs.leistung; if (a.gs.stand) a.gs.stand = '2000-01-01'; } } }];
  function aufraeumen(a) { PS().aufraeumen(a, BEREICHE); bezuege(a).forEach(GE().nachfuehren); return a; }
  // Angaben, die zur Wohnung oder zur Krankenkasse gehören (src/gehoert.js). „miete“ steht für die Beträge der Akte (a.grundmiete …), wohnart für „zur Miete“: Nach einem Umzug bleiben sie stehen, aber der Stand fällt weg, damit alles noch einmal gezeigt und bestätigt wird
  var MIETE = ['personenWohnung', 'pauschal', 'grundmiete', 'nebenkosten', 'heizkosten', 'sonstigeKosten', 'sonstigerBetrag', 'pauschalmiete'];
  function zeileMiete(f) { return f.indexOf('enthalten:') === 0 ? f.slice(10) : ''; }
  function bezuege(a) {
    var i = (a.personen || [])[0] || {}, o = a.gs, teile = ((i.jn || {}).keinWohnsitz === 'ja' ? ['', '', '', ''] : [i.str, i.nr, i.plz, i.ort]).map(txt), voll0 = teile.every(Boolean), leer = !teile.some(Boolean), wo = teile[0] + ' ' + teile[1] + ', ' + teile[2] + ' ' + teile[3], l = [], mietDa = function () { return MIETE.some(function (k) { return !!txt(a[k]); }); };
    if (o && (voll0 || leer)) l.push({ id: 'gleich:wohnung', seite: 'gsWohnung', o: o, fest: [], text: [voll0 ? wo : ''], leeren: true, felder: (o.wohnart === 'ohne' ? [] : ['wohnart']).concat(['flaeche', 'einzug', 'baujahr', 'heizart', 'heizungAn', 'heizmittel', 'abfall', 'miete'].concat(ENTHALTEN.map(function (q) { return 'enthalten:' + q[0]; }))), // jede Zeile zur Miete für sich
      da: function (f) { return f === 'miete' ? mietDa() : zeileMiete(f) ? !!(o.enthalten || {})[zeileMiete(f)] : !(o[f] == null || o[f] === ''); }, weg: function (f) { if (zeileMiete(f)) delete (o.enthalten || {})[zeileMiete(f)]; else if (f !== 'miete' && f !== 'wohnart') delete o[f]; }, danach: function () { delete o.stand; } });
    // „ohne feste Wohnung“ gilt nicht mehr, wenn eine Anschrift dazukommt
    if (o && o.wohnart === 'ohne') l.push({ id: '', seite: 'gsWohnung', o: o, fest: [voll0 ? 'mit' : 'ohne'], text: [], felder: ['wohnart'] });
    (a.personen || []).forEach(function (p, n) { if (p.gs) l.push({ id: 'gleich:kasse', seite: 'kasse', person: n, o: p.gs, fest: [p.gs.kvArt], text: [p.kasse], felder: ['kvBeitrag'] }); }); return l;
  }
  // Kopie ohne Angaben, bei denen offen ist, ob sie noch dazugehören
  function ohneOffene(a) {
    if (!bezuege(a).some(function (r) { return GE().wartet(r).length || GE().gewechselt(r).length; })) return a; var b = JSON.parse(JSON.stringify(a));
    bezuege(b).forEach(function (r) { GE().wartet(r).concat(GE().gewechselt(r)).forEach(function (f) { if (f === 'miete') MIETE.concat('warmwasser').forEach(function (k) { delete b[k]; }); else if (zeileMiete(f)) delete r.o.enthalten[zeileMiete(f)]; else delete r.o[f]; }); }); return b;
  }
  // Kopie ohne alles Wechselnde, solange der Stand nicht aus diesem Kalendermonat ist: Was nicht da ist, kann nirgends eingetragen werden
  function aktuell(a, tag) {
    a = ohneOffene(PS().passend(a, BEREICHE));
    // Offene Nachfrage svPruefen: „keine Beiträge“ gilt noch nicht als beantwortet
    if (frisch(gs(a).stand, tag)) { if (!(a.personen || []).some(svFraglich)) return a; var o = JSON.parse(JSON.stringify(a)); o.personen.forEach(function (p) { if (svFraglich(p)) delete p.gs.abzug.sv; }); return o; }
    var b = JSON.parse(JSON.stringify(a)), nur = function (o, l) { var x = {}; l.forEach(function (k) { if (o && o[k] !== undefined) x[k] = o[k]; }); return x; };
    b.gs = nur(b.gs, ['leistung', 'wohnart', 'flaeche', 'baujahr', 'einzug', 'heizart']); MIETE.forEach(function (k) { delete b[k]; });
    (b.personen || []).forEach(function (p) { p.gs = nur(p.gs, ['mit', 'verhaeltnis']); delete p.arbeit; if (p.jn) { delete p.jn.selbstJetzt; delete p.jn.alleinerziehend; } }); return b;
  }
  function ohneWohnung(a) { return gs(a).wohnart === 'ohne' || jn((((a.personen || [])[0] || {}).jn || {}).keinWohnsitz) === 'ja'; }

  // ---------- Richtige Stelle? (nur Hinweis: keine Sperre, keine Zusage) ----------
  // Altersgrenze § 41 Abs. 2 SGB XII (gesetze-im-internet.de/sgb_12/__41.html, gelesen 25.12.2026) = Tabelle RULES.rag in src/rules.js: Monate über 65 je Jahrgang
  function altErreicht(geb, tag) {
    var g = A().datum(geb), R = typeof Rules !== 'undefined' ? Rules : node ? require('./rules.js') : null; if (!g || !tag || !R) return null; var t = g.split('.'), j = +t[2], m = j < 1947 ? 0 : j >= 1964 ? 24 : R.RULES.rag[j];
    var monat = +t[1] - 1 + m, tage = new Date(Date.UTC(j + 65, monat + 1, 0)).getUTCDate(); return new Date(Date.UTC(j + 65, monat, Math.min(+t[0], tage))) <= new Date(tag + 'T00:00:00Z');
  }
  // → [{ person, grund }] für jede Person, für die beantragt wird. jobcenter: erwerbsfähig im Alter von 15 bis zur Altersgrenze (§ 21 SGB XII). zeit: erwerbsgemindert, aber nicht auf Dauer. unklar: nicht bekannt, ob auf Dauer.
  // kind: unter 18 gibt es keine Grundsicherung nach § 41; Kinder erwerbsfähiger Eltern gehören meist zum Jobcenter. gsa: beantragt ist Hilfe zum Lebensunterhalt, möglich ist Grundsicherung
  // Vorschläge für die Oberfläche: immer „möglicherweise“, nie eine Zusage oder Absage
  var STELLE_TEXT = {
    jobcenter: 'Möglicherweise ist für diese Person das Jobcenter zuständig. Frag beim Sozialamt nach.', kind: 'Für Kinder kommt möglicherweise eine andere Leistung infrage. Das Sozialamt sagt dir, welche Stelle zuständig ist.',
    zeit: 'Ist die Erwerbsminderung nicht auf Dauer, kommt möglicherweise Hilfe zum Lebensunterhalt oder das Jobcenter infrage. Frag beim Sozialamt nach.', unklar: 'Ob die Erwerbsminderung auf Dauer ist, steht im Bescheid der Rentenversicherung. Davon hängt möglicherweise ab, welche Leistung infrage kommt.',
    gsa: 'Möglicherweise kommt für diese Person Grundsicherung im Alter und bei Erwerbsminderung infrage. Frag beim Sozialamt nach.' };
  function stelle(a, tag) {
    var l = haushalt(a).filter(function (x) { return !x.i || gs(x.p).mit === 'ja'; }), hlu = gs(a).leistung === 'hlu';
    var art = l.map(function (x) {
      var q = gs(x.p), j = A().alter(x.p.geb, tag), alt = altErreicht(x.p.geb, tag); if (j === null || alt === null) return ''; if (j < 15) return 'u15'; if (alt) return hlu ? 'gsa' : '';
      if (j >= 18 && (q.emDauer === 'ja' && q.erwerbsgemindert === 'ja')) return hlu ? 'gsa' : ''; if (j >= 18 && (wert(x.p, 'teilstationaer') === 'ja' || q.tagsueber === 'werkstattArbeit' || q.unterbringung === 'ja' || posten(q.geld, 'wfbm').da === 'ja')) return ''; // Werkstatt: § 41 Abs. 3a möglich
      if (j < 18 && !hlu) return 'kind'; return q.erwerbsgemindert === 'ja' ? (q.emDauer === 'nein' ? 'zeit' : q.emDauer === 'weiss' ? 'unklar' : '') : q.erwerbsgemindert === 'nein' ? 'jobcenter' : '';
    });
    return l.map(function (x, n) { return { person: x.i, grund: art[n] === 'u15' ? (!hlu || art.indexOf('jobcenter') >= 0 ? 'kind' : '') : art[n] }; }).filter(function (x) { return x.grund; });
  }

  // ---------- Beträge ----------
  function cent(b) { return Math.round(+A().betrag(b).replace(/\./g, '').replace(',', '.') * 100); }
  function euro(c) { return A().betrag((c / 100).toFixed(2).replace('.', ',')); }
  // { da, b } ; b nur bei „ja“ mit gültigem Betrag über 0; anders = nicht monatlich
  function posten(o, k) { var e = (o || {})[k] || {}, da = jn(e.da), b = da === 'ja' && e.ohneBetrag !== 'ja' ? A().betrag(e.betrag) : ''; if (b && !cent(b)) b = ''; return { da: da, u: e.da === 'unbekannt', b: b, anders: !!b && (e.turnus === 'jahr' || e.turnus === 'einmal') ? e.turnus : '' }; }
  // Rente oder Lohn, aber keine Sozialversicherungsbeiträge: Oft gehen sie gleich ab und werden übersehen → einmal nachfragen (svOhne: Liste der Einnahmen, für die das ausdrücklich verneint ist; kommt eine dazu, wird neu gefragt)
  function mitBeitrag(p) { return ['altersrente', 'emrente', 'witwenrente', 'betriebsrente', 'lohn'].filter(function (k) { return posten(gs(p).geld, k).da === 'ja'; }); }
  function svFraglich(p) { var q = gs(p), ohne = Array.isArray(q.svOhne) ? q.svOhne : []; return posten(q.abzug, 'sv').da === 'nein' && mitBeitrag(p).some(function (k) { return ohne.indexOf(k) < 0; }); }
  function unbekannt(p) { var q = gs(p); return q.geldUnbekannt === 'ja' || GELD.some(function (x) { return posten(q.geld, x[0]).u; }) || ABZUG.some(function (x) { return posten(q.abzug, x[0]).u; }); }
  function ohneBetrag(g) { var e = ((g || {}).enthalten || {}).moebliert || {}; return e.da === 'ja' && e.ohneBetrag === 'ja'; } // möbliert, aber der Mietvertrag nennt keinen Betrag → von Hand
  function postenOk(x) { return x.da === 'nein' || !!x.b; }
  function verm(p, q) { var e = (gs(p).vermoegen || {})[q[0]] || {}, x = posten(gs(p).vermoegen, q[0]); x.n = x.da === 'ja' && /^[1-9]\d{0,2}$/.test(txt(e.anzahl)) ? txt(e.anzahl) : ''; return x; }
  function vermOk(x, q, form) { return x.da === 'nein' || (x.da === 'ja' && (q[2] === 'j' || (form === 'H' && q[2] === 'a' ? !!x.n : !!x.b))); }
  function mieter(a) { return /^(miete|untermiete)$/.test(gs(a).wohnart); }
  // Miete aus denselben Fragen der Akte (Anlage KDU: Grundmiete, Nebenkosten, Heizkosten, sonstige Wohnkosten je Monat)
  function kosten(a) {
    var K = A(), k = {}; if (!mieter(a) || a.wohnen !== 'miete' || a.pauschal !== 'nein') return k;
    k.kalt = K.betrag(a.grundmiete); k.neben = K.betrag(a.nebenkosten); k.heiz = K.betrag(a.heizkosten); k.sonst = a.sonstigeKosten === 'ja' ? K.betrag(a.sonstigerBetrag) : '';
    if (k.kalt && k.neben && (a.sonstigeKosten === 'nein' || k.sonst)) k.ohneHeizung = euro(cent(k.kalt) + cent(k.neben) + (k.sonst ? cent(k.sonst) : 0));
    return k;
  }
  // Sehr schmale Betragsfelder (H Zeilen 313 bis 315, SR Untermiete): höchstens 4 Ziffern ohne „,00“; sonst '' → ganze Zeile von Hand, kein Kreuz ohne Betrag
  function schmal(q, form) { return form === 'H' || (form === 'SR' && q[0] === 'untermieter'); }
  function kurz(b) { var t = b.replace(/\./g, '').replace(/,00$/, ''); return t.length <= 4 ? t : ''; }
  function flaeche(v) { var t = txt(v).replace(/\s*(m²|qm)$/i, ''); return /^\d{1,3}(,\d{1,2})?$/.test(t) && parseFloat(t.replace(',', '.')) >= 5 ? t : ''; }
  function personenzahl(a) { var t = txt(a.personenWohnung); return /^\d{1,2}$/.test(t) && +t >= bewohner(a) && +t > 0 ? String(+t) : ''; }
  // Einzug: Tag, Monat (04.2010) oder nur Jahr (2010); lage: 'vor' = schon eingezogen (auch in diesem Monat), 'nach' = später
  function einzug(v, lage, tag) { var t = txt(v), m = /^(?:(\d{1,2})[./])?(\d{4})$/.exec(t), d; if (!m) return lage ? A().datumLage(v, lage, tag) : A().datum(v); if (+m[2] < 1900 || (m[1] && (+m[1] < 1 || +m[1] > 12))) return ''; t = m[1] ? ('0' + m[1]).slice(-2) + '.' + m[2] : m[2]; if (!lage || !tag) return t; d = m[1] ? m[2] + '-' + ('0' + m[1]).slice(-2) : m[2]; return (d <= tag.slice(0, d.length)) === (lage === 'vor') ? t : ''; }
  function jahr(v, tag) { var t = txt(v); return /^\d{4}$/.test(t) && +t >= 1200 && (!tag || t <= tag.slice(0, 4)) ? t : ''; }

  // Zeile eines Vordrucks, in der diese Art steht: { l: alle Arten dieser Zeile, voll: Summe steht wirklich im Vordruck, eigen: Zeile trägt den Namen der Art }; null = keine Zeile
  // Ein Teil offen, ohne Betrag oder nicht monatlich → die ganze Zeile bleibt leer
  function zeileVon(p, b, q, form) {
    var alle = b === 'geld' ? GELD : ABZUG, H = form === 'H', l; if (H ? b === 'abzug' && !hat(q[2], 'H') : !q[3]) return null;
    l = alle.filter(function (x) { return H ? (b === 'geld' && (q[0] === 'sonst' || !hat(q[2], 'H')) ? x[0] === 'sonst' || !hat(x[2], 'H') : x === q) : x[3] === q[3]; });
    var pp = l.map(function (x) { return posten(gs(p)[b], x[0]); }), c = pp.reduce(function (n, e) { return n + (e.b ? cent(e.b) : 0); }, 0), voll = pp.every(function (e) { return postenOk(e) && !e.anders; });
    return { l: l, voll: voll, summe: voll && c ? euro(c) : '', eigen: hat(q[2], form) };
  }

  // ---------- Was noch fehlt: [{ id, seite, person?, grund? }] ----------
  function fehlende(a, tag, form) {
    form = form || ''; var aus = PS().offene(a, BEREICHE); a = PS().passend(a, BEREICHE, true); var K = A(), g = gs(a), dazu = function (id, seite, i, grund) { var x = { id: id, seite: seite }; if (i != null) x.person = i; if (grund) x.grund = grund; aus.push(x); };
    var ich = (a.personen || [])[0] || {}, sp = spalten(a, tag, form), rest = weitere(a, tag, form), mitGeld = weitereGeld(a, tag, form);
    var stamm = function (x, l) { l.forEach(function (f) { if (f === 'geb' ? !K.datumLage(x.p.geb, 'vor', tag) : f === 'plz' ? !K.plz(x.p.plz) : !txt(x.p[f])) dazu(f, 'person', x.i); }); };
    var geld = function (x, darf) { // darf: weitere Personen, deren Einkommen (ganz oder zum Teil) unbekannt bleiben darf
      var ok = function (e) { return postenOk(e) || (darf && e.u); };
      GELD.forEach(function (q) { if (!ok(posten(gs(x.p).geld, q[0]))) dazu('geld:' + q[0], 'gsGeld', x.i); });
      if (posten(gs(x.p).geld, 'kindergeld').da === 'ja' && !jn(gs(x.p).weitergabe)) dazu('weitergabe', 'gsGeld', x.i);
      ABZUG.forEach(function (q) { if (!ok(posten(gs(x.p).abzug, q[0]))) dazu('abzug:' + q[0], 'gsAbzug', x.i); });
      if (svFraglich(x.p)) dazu('svPruefen', 'gsAbzug', x.i);
    };
    bezuege(a).forEach(function (r) { if (r.id && GE().wartet(r).length && !aus.some(function (x) { return x.id === r.id && x.person === r.person; })) dazu(r.id, r.seite, r.person); }); // Umzug oder nur anders geschrieben?
    if (!LEISTUNG[g.leistung]) dazu('leistung', 'gsArt');
    if (!frisch(g.stand, tag)) dazu('stand', 'gsArt', null, g.stand ? 'veraltet' : ''); if (!ohneWohnung(a)) stamm({ p: ich, i: 0 }, ['str', 'nr', 'plz', 'ort']);
    // Datenblatt: auch weitere Personen, für die beantragt wird, mit Lebenslage, Krankenkasse und Vermögen (H, SR: Ergänzungsbogen bzw. Zusatzblatt)
    sp.concat(form ? [] : rest.filter(function (x) { return gs(x.p).mit === 'ja'; })).forEach(function (x) {
      var p = x.p, q = gs(p), haupt = sp.indexOf(x) >= 0; if (haupt) stamm(x, ['nach', 'vor', 'geb', 'geburtsort', 'staat']); if (haupt && !familienstand(p, tag)) dazu('familienstand', 'familie', x.i);
      if (ENDE.test(p.familienstand)) { if (PS().seitFehlt(p, tag)) dazu('familienstandSeit', 'familie', x.i); // gilt nur für genau diesen Stand; p.getrenntSeit ist höchstens ein Vorschlag im Bildschirm
        if (!EX[q.unterhaltEx]) dazu('unterhaltEx', 'gsPerson', x.i); }
      FRAGEN.forEach(function (f) { if (gilt(f, p, form) && !wert(p, f[0])) dazu(f[0], 'gsPerson', x.i); });
      if (q.ausweis === 'ja') { if (!gdb(q.gdb)) dazu('gdb', 'gsPerson', x.i); if (form !== 'SR' && !gueltig(q.ausweisBis, tag)) dazu('ausweisBis', 'gsPerson', x.i, gueltig(q.ausweisBis) ? 'widerspruch' : ''); if (form !== 'H' && q.behindert === 'nein') dazu('behindert', 'gsPerson', x.i, 'widerspruch'); }
      if (form === 'SR' && q.stationaer === 'ja' && q.unterbringung === 'nein') dazu('unterbringung', 'gsPerson', x.i, 'widerspruch');
      if (q.pflegebeduerftig === 'ja' && hat('SD', form) && !/^([1-5]|beantragt|keiner)$/.test(txt(q.pflegegrad))) dazu('pflegegrad', 'gsPerson', x.i);
      if (q.schwanger === 'ja' && form !== 'SR' && !K.datumLage(q.entbindung, 'nach', tag)) dazu('entbindung', 'gsPerson', x.i, K.datum(q.entbindung) ? 'widerspruch' : '');
      if (form !== 'SR' && wert(p, 'taetig') === 'ja' && !txt(q.taetigkeit)) dazu('taetigkeit', 'gsPerson', x.i);
      if (q.kvArt !== 'keine' && !txt(p.kasse)) dazu('kasse', 'kasse', x.i); if (!KV[q.kvArt] && q.kvArt !== 'weiss') dazu('kvArt', 'kasse', x.i); if (form !== 'SR' && /^(freiwillig|privat)$/.test(q.kvArt) && !K.betrag(q.kvBeitrag)) dazu('kvBeitrag', 'kasse', x.i);
      if (haupt) geld(x);
      if (form !== 'SR') { VERM.forEach(function (v) { if (!vermOk(verm(p, v), v, form)) dazu('verm:' + v[0], 'gsVermoegen', x.i); }); if (hatLand(p) && !jn(q.ertragLand)) dazu('ertragLand', 'gsVermoegen', x.i); }
    });
    rest.forEach(function (x) {
      if (x.p.rolle === 'kind' && (form || gs(x.p).mit !== 'ja') && !jn(gs(x.p).stationaer)) dazu('stationaer', 'gsPerson', x.i);
      stamm(x, form === 'H' || x.p.rolle === 'andere' ? ['nach', 'vor'] : ['nach', 'vor', 'geb', 'geburtsort', 'staat']); if (form === 'H') return;
      if (x.p.rolle !== 'andere' && !familienstand(x.p, tag)) dazu('familienstand', 'familie', x.i); if (!verhaeltnis(x.p, a)) dazu('verhaeltnis', 'familie', x.i);
    });
    mitGeld.forEach(function (x) { if (gs(x.p).geldUnbekannt !== 'ja') geld(x, true); });
    haushalt(a).forEach(function (x) { if (x.i && !jn(gs(x.p).mit)) dazu('mit', 'gsArt', x.i); });
    if (partner(a) && form !== 'SR') sp.forEach(function (x) { if (wert(x.p, 'alleinerziehend') === 'ja') dazu('alleinerziehend', 'gsPerson', x.i, 'widerspruch'); });
    if (eheUnklar(a)) dazu('familienstand', 'familie', partner(a).i, 'widerspruch');
    if (ohneWohnung(a)) return aus; // keine Fragen zur Wohnung
    if (!WOHNART[g.wohnart]) dazu('wohnart', 'gsWohnung');
    else if (ichImHeim(a) && !/^(heim|wohnform)$/.test(g.wohnart) && !wohnungPartner(a)) dazu('wohnart', 'gsWohnung', null, 'widerspruch'); else if (/^(heim|wohnform)$/.test(g.wohnart) && gs(ich).stationaer === 'nein') dazu('stationaer', 'gsPerson', 0, 'widerspruch');
    if (g.wohnart === 'heim') return aus;
    if ((g.wohnart === 'eigentum' && a.wohnen === 'miete') || (g.wohnart === 'mietfrei' && /^(miete|eigentum)$/.test(a.wohnen))) dazu('wohnen', 'wohnen', null, 'widerspruch');
    if (g.wohnart !== 'wohnform') { if (!personenzahl(a)) dazu('personenWohnung', 'wohnen'); if (!flaeche(g.flaeche) && g.flaeche !== 'weiss') dazu('flaeche', 'gsWohnung'); }
    if (mieter(a)) {
      if (a.wohnen !== 'miete') dazu('wohnen', 'wohnen', null, a.wohnen ? 'widerspruch' : '');
      if (!jn(a.pauschal)) dazu('pauschal', 'miete');
      if (a.pauschal === 'nein') { ['grundmiete', 'nebenkosten', 'heizkosten'].forEach(function (k) { if (!K.betrag(a[k])) dazu(k, 'miete'); }); if (!jn(a.sonstigeKosten)) dazu('sonstigeKosten', 'miete'); if (a.sonstigeKosten === 'ja' && !K.betrag(a.sonstigerBetrag)) dazu('sonstigerBetrag', 'miete'); }
      if (a.pauschal === 'ja' && !K.betrag(a.pauschalmiete)) dazu('pauschalmiete', 'miete');
      ENTHALTEN.forEach(function (q) { if (hat(q[2], form) && !postenOk(posten(g.enthalten, q[0])) && !(q[0] === 'moebliert' && ohneBetrag(g))) dazu('enthalten:' + q[0], 'gsWohnung'); });
      if (form === 'H' && ['tonne', 'saecke'].indexOf(g.abfall) < 0) dazu('abfall', 'gsWohnung');
      if (form !== 'SR' && ['vermieter', 'versorger'].indexOf(g.heizungAn) < 0) dazu('heizungAn', 'gsWohnung'); if (form === 'SR' && ['mieter', 'vermieter'].indexOf(g.heizmittel) < 0) dazu('heizmittel', 'gsWohnung');
    }
    if (g.wohnart && g.wohnart !== 'wohnform') { if (!HEIZART[g.heizart] && g.heizart !== 'weiss') dazu('heizart', 'gsWohnung'); if (form !== 'SR' && ['zentral', 'dezentral'].indexOf(a.warmwasser) < 0) dazu('warmwasser', 'heizung'); if (form !== 'SR' && !einzug(g.einzug)) dazu('einzug', 'gsWohnung'); }
    return aus;
  }
  function gdb(v) { var t = txt(v).replace(/\s*%$/, ''); return /^(50|60|70|80|90|100)$/.test(t) ? t : ''; } // Ausweis nur für schwerbehinderte Menschen (§ 152 Abs. 5 SGB IX, gesetze-im-internet.de/sgb_9_2018/__152.html, gelesen 25.12.2026); schwerbehindert erst ab GdB 50 (§ 2 Abs. 2 SGB IX)
  // tag: abgelaufener Ausweis zählt nicht
  function gueltig(v, tag) { var g = gueltig0(v), t = g.split(/[./]/); if (!tag || !g || g === 'unbefristet') return g; var iso = t.length === 2 ? t[1] + '-' + ('0' + t[0]).slice(-2) : t.reverse().join('-'); return iso >= tag.slice(0, iso.length) ? g : ''; }
  function gueltig0(v) { return /^unbefristet$/i.test(txt(v)) ? 'unbefristet' : /^\d{1,2}[./]\d{4}$/.test(txt(v)) ? txt(v) : A().datum(v); }
  function hatLand(p) { return ['haus', 'grund', 'garten'].some(function (k) { return posten(gs(p).vermoegen, k).da === 'ja'; }); }

  // ---------- Privates (Konto, Geschlecht) ----------
  function priv(a, privat) { return A().privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }; }
  function teile(n) { return txt(n).toLowerCase().split(/[\s,]+/).filter(Boolean).sort().join(' '); } // Namensteile ohne Reihenfolge
  function voll(p) { return txt(p.vor) && txt(p.nach) ? txt(p.vor) + ' ' + txt(p.nach) : ''; }
  // Konto nur, wenn es der antragstellenden Person oder dem Partner gehört → { inhaber, iban }
  function konto(a, pr) {
    var K = A(), ich = (a.personen || [])[0] || {}, z = partner(a), i = txt(pr.inhaber); if (!K.iban(pr.iban) || !voll(ich)) return null;
    if (!i || teile(i) === teile(voll(ich))) return { inhaber: voll(ich), iban: K.iban(pr.iban), spalte: 1 };
    return z && teile(i) === teile(voll(z.p)) ? { inhaber: voll(z.p), iban: K.iban(pr.iban), spalte: 2 } : null;
  }
  function geschlecht(pr, p) { return { w: 'w', m: 'm', d: 'd' }[((pr.personen || {})[p.id] || {}).geschlecht] || ''; }
  function ortLand(p) { var o = txt(p.geburtsort), l = txt(p.geburtsland); return o && l && !/^deutschland$/i.test(l) ? o + ', ' + l : o; }
  function strasse(p) { return (p.jn || {}).keinWohnsitz !== 'ja' && txt(p.str) && txt(p.nr) ? txt(p.str) + ' ' + txt(p.nr) : ''; }
  function plzOrt(p) { return A().plz(p.plz) && txt(p.ort) ? A().plz(p.plz) + ' ' + txt(p.ort) : ''; }
  // Gleiche Anschrift nur, wenn die zweite Person ausdrücklich nicht (und die erste nicht) in einer Einrichtung lebt
  function gleicheAnschrift(p, a) { return gs(p).stationaer === 'nein' && !ichImHeim(a); }

  // ---------- Einträge mit neutralen Schlüsseln: { k, wert } Text, { k } Kreuz ----------
  function eintraege(a, privat, tag, form) {
    var aus = [], K = A(), g = gs(a), t = function (k, v) { v = txt(v); if (v) aus.push({ k: k, wert: v }); }, x = function (k) { aus.push({ k: k }); }; aus.art = form;
    if (form !== 'H' && form !== 'SR') return aus;
    a = aktuell(a, tag); g = gs(a); var pr = priv(a, privat), ich = (a.personen || [])[0] || {}, ohne = ohneWohnung(a), H = form === 'H', sp = spalten(a, tag, form), rest = weitere(a, tag, form), k = kosten(a), nk = konto(a, pr);
    if (LEISTUNG[g.leistung]) x('la_' + g.leistung);
    sp.forEach(function (s, n) {
      var p = s.p, q = gs(p), v = 'p' + (n + 1) + '_', geb = K.datumLage(p.geb, 'vor', tag), gn = txt(p.geburtsname), fs = familienstand(p, tag), sg = geschlecht(pr, p);
      t(v + 'nach', H || !gn || !txt(p.nach) || gn === txt(p.nach) ? p.nach : txt(p.nach) + ', geb. ' + gn); if (H) t(v + 'gn', gn); t(v + 'vor', p.vor); if (sg) x(v + 'g_' + sg);
      if (H) t(v + 'gebgebort', geb && ortLand(p) ? geb + ', ' + ortLand(p) : ''); else { t(v + 'geb', geb); t(v + 'gebort', ortLand(p)); }
      if (!ohne && (!n || gleicheAnschrift(p, a))) { t(v + 'str', strasse(ich)); t(v + 'ort', plzOrt(ich)); } t(v + 'tel', p.tel); t(v + 'staat', p.staat);
      if (fs && (H ? fs !== 'aufgehoben' : fs !== 'getrennt')) x(v + 'fs_' + fs); if (fs === p.familienstand) t(v + 'seit', PS().seit(p, tag));
      if (n && (p.rolle === 'kind' || standKlar(a))) x('z_' + (p.rolle === 'kind' ? 'kind' : ehe(a) || 'partner'));
      FRAGEN.forEach(function (f) { var w = gilt(f, p, form) ? wert(p, f[0]) : ''; if (!w || w === 'weiss' || OHNE_FELD[form].indexOf(f[0]) >= 0 || (f[0] === 'alleinerziehend' && w === 'ja' && partner(a)) || (!H && (f[0] === 'betreuung' || (f[0] === 'spaetaussiedler' && w === 'ja'))) || (!H && f[0] === 'uebertragen' && w === 'ja') || (H && (f[0] === 'ausweis' || (f[0] === 'taetig' && w === 'ja')))) return; x(v + f[0] + '_' + (w === 'ja' ? 'j' : 'n')); });
      if (q.ausweis === 'ja') { if (H && gueltig(q.ausweisBis, tag)) { x(v + 'ausweis_j'); t(v + 'ausweisBis', gueltig(q.ausweisBis, tag)); } t(v + 'gdb', gdb(q.gdb)); if (!H) t(v + 'merk', q.merkzeichen); }
      if (!H && q.pflegebeduerftig === 'ja' && /^[1-5]$/.test(txt(q.pflegegrad))) t(v + 'grad', q.pflegegrad);
      if (H && wert(p, 'teilstationaer') === 'ja' && TAGSUEBER[q.tagsueber]) x(v + 'ts_' + q.tagsueber);
      if (H && q.schwanger === 'ja') t(v + 'entbindung', K.datumLage(q.entbindung, 'nach', tag)); if (H && wert(p, 'taetig') === 'ja' && txt(q.taetigkeit)) { x(v + 'taetig_j'); t(v + 'taetigkeit', q.taetigkeit); }
      if (ENDE.test(fs) && EX[q.unterhaltEx] && (H || q.unterhaltEx !== 'erhalte')) x(v + 'ex_' + q.unterhaltEx);
      if (q.kvArt !== 'keine') t(v + 'kasse', p.kasse); if (KV[q.kvArt] && q.kvArt !== 'keine' && !(H && q.kvArt === 'rentner')) x(v + 'kv_' + q.kvArt); if (H && /^(freiwillig|privat)$/.test(q.kvArt)) t(v + 'kvBeitrag', K.betrag(q.kvBeitrag));
      if (H) {
        geldH(p, v);
        VERM.forEach(function (d) { var e = verm(p, d); if (d[0] === 'bargeld') { t(v + 'v_bargeld_b', e.da === 'nein' ? '0,00' : e.b); return; } if (!vermOk(e, d, form)) return; x(v + 'v_' + d[0] + (e.da === 'ja' ? '_j' : '_n')); if (e.da === 'ja' && d[2] !== 'j') t(v + 'v_' + d[0] + '_b', d[2] === 'a' ? e.n : e.b); });
        if (hatLand(p) && jn(q.ertragLand)) x(v + 'ertragLand_' + (q.ertragLand === 'ja' ? 'j' : 'n'));
        var vl = VERM.map(function (d) { return verm(p, d).da; }); if (vl.indexOf('ja') >= 0) x(v + 'v_kein_n'); else if (vl.indexOf('') < 0) x(v + 'v_kein_j');
      } else geldSR(p, v);
    });
    if (H) {
      // Zeile „In der Unterkunft leben“: Kreuz = auch für diese Person beantragen
      sp.concat(rest).slice(0, 6).forEach(function (s, n) { if (!voll(s.p) || imHeim(s.p)) return; t('u' + (n + 1), voll(s.p)); if (!s.i || gs(s.p).mit === 'ja') x('u' + (n + 1) + 'x'); });
    } else {
      if (rest.length) x('w_j'); else if (personenzahl(a) === String(bewohner(a))) x('w_n');
      rest.slice(0, 4).forEach(function (s, n) { var p = s.p, v = 'w' + (n + 1) + '_', geb = K.datumLage(p.geb, 'vor', tag), gn = txt(p.geburtsname), fs = familienstand(p, tag);
        t(v + 'nach', gn && txt(p.nach) && gn !== txt(p.nach) ? txt(p.nach) + ', geb. ' + gn : p.nach); t(v + 'vor', p.vor); t(v + 'gebgebort', geb && ortLand(p) ? geb + ', ' + ortLand(p) : ''); t(v + 'staat', p.staat); if (fs && fs !== 'aufgehoben') x(v + 'fs_' + fs); t(v + 'zu', verhaeltnis(p, a)); if (p.arbeit === 'ja') t(v + 'ag', p.ag); if (wert(p, 'taetig') === 'ja') t(v + 'taetigkeit', gs(p).taetigkeit); });
      weitereGeld(a, tag, form).forEach(function (s, n) { if (gs(s.p).geldUnbekannt !== 'ja') geldSR(s.p, 'p' + (n + 3) + '_'); });
    }
    function geldH(p, v) {
      var alle = GELD.map(function (q) { return posten(gs(p).geld, q[0]).da; }); GELD.concat(ABZUG).forEach(function (q) { if (!hat(q[2], 'H')) return; var ab = ABZUG.indexOf(q) >= 0, e = !ab && q[0] === 'sonst' ? sonstH(p) : posten(gs(p)[ab ? 'abzug' : 'geld'], q[0]), s = v + (ab ? 'a_' : 'g_') + q[0];
        if (e.da === 'nein') x(s + '_n'); else if (e.b && !e.anders) { x(s + '_j'); t(s + '_b', e.b); } });
      if (alle.indexOf('ja') >= 0) x(v + 'g_kein_n'); else if (alle.indexOf('') < 0) x(v + 'g_kein_j'); weiter(p, v);
    }
    // Zeile 831 „Sonstige Einkünfte“: mit allen Arten ohne eigene Zeile; offen, solange eine davon offen ist
    function sonstH(p) {
      var z = zeileVon(p, 'geld', GELD.filter(function (q) { return q[0] === 'sonst'; })[0], 'H'); return z.voll ? { da: z.summe ? 'ja' : 'nein', b: z.summe } : { da: '' };
    }
    function weiter(p, v) { if (posten(gs(p).geld, 'kindergeld').da === 'ja' && jn(gs(p).weitergabe)) x(v + 'weitergabe_' + (gs(p).weitergabe === 'ja' ? 'j' : 'n')); }
    // SR hat eine Zeile je Gruppe: Summe nur, wenn alle Teile beantwortet und monatlich sind; „Kein Einkommen“ nur, wenn alles verneint ist
    function geldSR(p, v) {
      [[GELD, 'geld', 'g_'], [ABZUG, 'abzug', 'a_']].forEach(function (b) {
        var z = {}, alle = b[0].map(function (q) { return posten(gs(p)[b[1]], q[0]).da; });
        b[0].forEach(function (q) { if (!q[3] || z[q[3]]) return; z[q[3]] = true; t(v + b[2] + q[3], zeileVon(p, b[1], q, 'SR').summe); });
        if (alle.every(function (d) { return d === 'nein'; })) x(v + b[2] + 'kein');
      }); weiter(p, v);
    }
    if (ohne || g.wohnart === 'heim' || wohnungPartner(a)) { bank(); return aus; }
    if (WOHNART[g.wohnart] && !(H && /^(untermiete|mietfrei)$/.test(g.wohnart)) && !(!H && g.wohnart === 'wohnform')) x('wa_' + g.wohnart);
    if (H && g.wohnart === 'mietfrei') x('mietfrei_j'); if (H && mieter(a)) x('mietfrei_n');
    t('personen', personenzahl(a)); t('flaeche', flaeche(g.flaeche)); t('baujahr', jahr(g.baujahr, tag)); if (H) t('einzug', einzug(g.einzug, 'vor', tag));
    if (H) { t('kalt', k.kalt); t('sonstKosten', k.sonst); } else t('ohneHeizung', k.ohneHeizung); t('neben', k.neben); t('heiz', k.heiz); if (!H && k.heiz) x('heizMonat');
    if (mieter(a)) {
      ENTHALTEN.forEach(function (q) { if (!hat(q[2], form)) return; var e = posten(g.enthalten, q[0]); if (e.da === 'nein') x('en_' + q[0] + '_n'); else if (e.b) { var b = schmal(q, form) ? kurz(e.b) : e.b; if (b) { x('en_' + q[0] + '_j'); t('en_' + q[0] + '_b', b); } } });
      if (H && /^(tonne|saecke)$/.test(g.abfall)) x('abfall_' + g.abfall); if (H && /^(vermieter|versorger)$/.test(g.heizungAn)) x('an_' + g.heizungAn); if (!H && /^(mieter|vermieter)$/.test(g.heizmittel)) x('hm_' + g.heizmittel);
    }
    if (HEIZART[g.heizart] && g.wohnart !== 'wohnform') { x('ha_' + ((H && /^(holz|kohle)$/.test(g.heizart)) || (!H && g.heizart === 'wp') ? 'sonst' : g.heizart)); if (H && /^(zentral|dezentral)$/.test(a.warmwasser)) x('ww_' + a.warmwasser); }
    bank();
    function bank() { if (nk && !(H && nk.spalte === 2 && sp.length < 2)) { t('k' + (H ? nk.spalte : 1) + '_inhaber', nk.inhaber); t('k' + (H ? nk.spalte : 1) + '_iban', nk.iban); } }
    return aus;
  }

  // ---------- Was SoLo nicht einträgt (Kürzel für die Oberfläche); ergebnis = Rückgabe von fuellen() ----------
  function vonHand(a, privat, tag, form, ergebnis) {
    form = form || ''; a = aktuell(a, tag); var aus = ['begruendung', 'unterschrift'], dazu = function (k) { if (aus.indexOf(k) < 0) aus.push(k); }, pr = priv(a, privat), g = gs(a), H = form === 'H', SR = form === 'SR', sp = spalten(a, tag, form), rest = weitere(a, tag, form);
    (H ? ['vollmachtPartner', 'direktzahlung', 'datenschutz'] : SR ? ['datenschutz', 'anlageVermoegen', 'streitigeAnsprueche'] : ['streitigeAnsprueche']).forEach(dazu); dazu('unterhaltAngehoerige'); dazu('bank'); if (!jahr(g.baujahr, tag)) dazu('baujahr');
    sp.forEach(function (s, n) {
      var p = s.p, q = gs(p), fs = familienstand(p, tag);
      if (n) { if (p.rolle === 'partner' || (A().alter(p.geb, tag) || 0) >= 18) dazu('unterschriftPartner'); if (!gleicheAnschrift(p, a)) dazu('anschriftPartner'); } if (!geschlecht(pr, p)) dazu('geschlecht'); if (!txt(p.geburtsname)) dazu('geburtsname'); if (!txt(p.tel)) dazu('telefon');
      if (fs && fs !== 'ledig' && !PS().seit(p, tag)) dazu('familienstandSeit'); if ((H && fs === 'aufgehoben') || (SR && fs === 'getrennt')) dazu('familienstand');
      if (fremd(p)) dazu('aufenthalt'); if (ENDE.test(fs)) dazu('zu:unterhaltEx');
      FRAGEN.forEach(function (f) { if (f[4] && gilt(f, p, form) && wert(p, f[0]) === 'ja' && !(f[0] === 'teilstationaer' && TAGSUEBER[q.tagsueber])) dazu('zu:' + f[0]); if (gilt(f, p, form) && f[0] === 'angehoerige100000' && wert(p, f[0]) === 'weiss') dazu('offen:angehoerige100000'); }); if (H && q.tagsueber === 'werkstattArbeit') dazu('werkstattArbeit');
      if (H && ['stationaer', 'verlassen2Monate', 'teilstationaer', 'minderjaehrigAussen'].some(function (k) { return wert(p, k) === 'ja'; })) dazu('kostentraeger'); if (H && wert(p, 'ausland') === 'ja' && posten(q.geld, 'auslandsrente').da === 'nein') dazu('auslandsrente'); // Zeile 812 meint auch bloße Ansprüche
      if (H && q.ausweis === 'ja') { dazu('ursacheBehinderung'); dazu('drittverschulden'); } if (SR && q.ausweis === 'ja' && !txt(q.merkzeichen)) dazu('merkzeichen'); if (SR && q.schwanger === 'ja') dazu('schwangerschaftswoche'); if (SR && q.pflegegrad === 'beantragt') dazu('pflegegrad'); if (!H && q.pflegebeduerftig === 'ja' && q.pflegegrad === 'keiner') dazu('pflegekasse'); if (q.kvArt === 'weiss') dazu('offen:kvArt');
      if ((H && q.kvArt === 'rentner') || q.kvArt === 'keine') dazu('kvArt'); if (SR) dazu('kvBeitrag');
      if (['lohn', 'wfbm'].some(function (k) { return posten(q.geld, k).da === 'ja'; })) dazu('arbeitsweg'); if (H && posten(q.geld, 'kindergeld').da === 'ja') dazu('kindergeldAlter'); if (H) dazu('grundrentenzeiten');
      if (H && verm(p, ['kfz', '', 'a']).da === 'ja') dazu('kilometerstand');
    });
    if (form) sp.concat(weitereGeld(a, tag, form)).forEach(function (s) { ['geld', 'abzug'].forEach(function (b) { (b === 'geld' ? GELD : ABZUG).forEach(function (q) {
      var e = posten(gs(s.p)[b], q[0]), z = zeileVon(s.p, b, q, form); if (e.da !== 'ja') return; // jede Art mit „ja“ steht im Vordruck oder hier
      if (e.anders) dazu('andererZeitraum:' + q[0]); else if (!z) dazu('nichtEingetragen:' + q[0]); else if (!z.voll) dazu('zeileVonHand:' + q[0]); else if (!z.eigen) dazu('unterSonstige:' + q[0]); }); }); });
    if (SR && haushalt(a).some(function (x) { return x.i && x.p.rolle !== 'partner' && imHeim(x.p); })) dazu('personImHeim');
    if (stelle(a, tag).length) dazu('stellePruefen'); if (form && haushalt(a).some(function (x) { return gs(x.p).mit === 'ja' && !sp.some(function (s) { return s.i === x.i; }); })) dazu('weitereAntragsteller');
    if (rest.length && H) dazu('ergaenzungsbogen'); if (rest.length && SR) dazu('mitgliederRest'); if (rest.length > 4) dazu('mehrPersonen'); if (SR && rest.length > 2) dazu('zusatzblattEinkommen');
    if (rest.some(function (s) { return s.p.rolle === 'andere' && (!A().datum(s.p.geb) || !txt(s.p.geburtsort) || !txt(s.p.staat) || !familienstand(s.p, tag)); }) && !H) dazu('mitgliederRest'); if (rest.some(function (s) { return unbekannt(s.p); })) dazu('einkommenAndere');
    if (ohneWohnung(a)) dazu('zu:ohneWohnung'); if (H && einzug(g.einzug, 'nach', tag)) dazu('zu:einzug'); // zieht erst ein
    if (+personenzahl(a) > bewohner(a)) dazu('mitbewohner'); if (!ohneWohnung(a) && !/^(heim|wohnform)$/.test(g.wohnart)) ['flaeche', 'heizart'].forEach(function (k) { if (g[k] === 'weiss') dazu('offen:' + k); });
    if (H) dazu('flaecheAufteilung'); if (H && g.wohnart === 'untermiete') dazu('wohnart'); if (g.wohnart === 'eigentum') dazu('kostenEigentum'); if (g.wohnart === 'mietfrei') dazu('zu:mietfrei'); if (g.wohnart === 'wohnform') dazu('kostenWohnform'); if (g.wohnart === 'heim') dazu('kostenHeim'); if (wohnungPartner(a)) dazu('wohnungPartner'); if (H && haushalt(a).some(function (x) { return imHeim(x.p); })) dazu('bewohnerliste'); if (form && mieter(a) && a.pauschal === 'ja') dazu('pauschalmiete');
    if (H && posten(g.enthalten, 'untermieter').da === 'ja') dazu('zu:untermieter'); if (mieter(a) && !SR && ohneBetrag(g)) dazu('zu:moebliert'); if (form && mieter(a)) ENTHALTEN.forEach(function (q) { var e = posten(g.enthalten, q[0]); if (hat(q[2], form) && schmal(q, form) && e.b && !kurz(e.b)) dazu('enthalten:' + q[0]); }); if (!konto(a, pr)) dazu('konto');
    if (ergebnis) { (ergebnis.zuLang || []).forEach(function (k) { dazu('zuLang:' + k); }); (ergebnis.ohneFeld || []).forEach(function (k) { dazu('feld:' + k); }); }
    return aus;
  }

  // ---------- Datenblatt für alle anderen Sozialämter: [{ gruppe, name, wert }]; Offenes nennt fehlende(a, tag) ----------
  function datenblatt(a, privat, tag) {
    a = aktuell(a, tag); var aus = [], K = A(), g = gs(a), pr = priv(a, privat), ich = (a.personen || [])[0] || {}, ohne = ohneWohnung(a), k = kosten(a), nk = konto(a, pr), grp = '', t = function (n, v) { v = txt(v); if (v) aus.push({ gruppe: grp, name: n, wert: v }); };
    var eu = function (b) { return b ? b + ' €' : ''; }, seit = function (p) { return PS().seit(p, tag); };
    var stamm = function (p) { t('Familienname', p.nach); t('Geburtsname', p.geburtsname); t('Vorname', p.vor); t('Geburtsdatum', K.datumLage(p.geb, 'vor', tag)); t('Geburtsort', ortLand(p)); t('Staatsangehörigkeit', p.staat); t('Geschlecht', { w: 'weiblich', m: 'männlich', d: 'divers' }[geschlecht(pr, p)]); t('Familienstand', (FAMTEXT[familienstand(p, tag)] || '') + (seit(p) ? ' seit ' + seit(p) : '')); };
    var geld = function (p, wer) {
      [[GELD, 'geld', 'Einnahmen: '], [ABZUG, 'abzug', 'Ausgaben, die vom Einkommen abgehen: ']].forEach(function (b) { grp = b[2] + wer; var l = b[0].map(function (q) { return [q[1], posten(gs(p)[b[1]], q[0])]; });
        if (l.every(function (e) { return e[1].da === 'nein'; })) { t(b[1] === 'geld' ? 'Einkommen' : 'Ausgaben', 'keine'); return; } l.forEach(function (e) { if (e[1].b) t(e[0], eu(e[1].b) + ' ' + TURNUS[e[1].anders || 'monat']); }); if (l.some(function (e) { return e[1].u; })) t(b[1] === 'geld' ? 'Weiteres Einkommen' : 'Weitere Ausgaben', 'nicht bekannt'); });
      if (posten(gs(p).geld, 'kindergeld').da === 'ja') { grp = 'Einnahmen: ' + wer; t('Kindergeld wird an das Kind weitergegeben', gs(p).weitergabe && jn(gs(p).weitergabe)); }
    };
    grp = 'Antrag'; t('Beantragte Leistung', LEISTUNG[g.leistung]);
    spalten(a, tag, '').forEach(function (s, n) {
      var p = s.p, q = gs(p), wer = n ? 'Partnerin/Partner' : 'Antragstellende Person'; grp = wer; stamm(p); if (n) { t('Verhältnis zur antragstellenden Person', verhaeltnis(p, a)); t('Auch für diese Person beantragt', jn(q.mit)); }
      if (!ohne && (!n || gleicheAnschrift(p, a))) { t('Straße, Hausnummer', strasse(ich)); t('PLZ, Ort', plzOrt(ich)); } t('Telefon', p.tel);
      if (ENDE.test(p.familienstand)) t('Unterhaltsanspruch gegen die frühere Partnerin/den früheren Partner', EX[q.unterhaltEx]);
      lage(p, wer);
    });
    function lage(p, wer) {
      var q = gs(p); grp = 'Lebenslage: ' + wer;
      FRAGEN.forEach(function (f) { if (!gilt(f, p, '') || (f[0] === 'arbeitAusland' && wert(p, 'ausland') === 'nein') || (f[0] === 'alleinerziehend' && wert(p, f[0]) === 'ja' && partner(a))) return; t(f[1], f[0] === 'teilstationaer' && TAGSUEBER[q.tagsueber] && q.tagsueber !== 'nein' ? 'ja: ' + TAGSUEBER[q.tagsueber] : wert(p, f[0]).replace('weiss', 'nicht bekannt')); if (f[0] === 'ausweis' && q.ausweis === 'ja') { t('Grad der Behinderung', gdb(q.gdb)); t('Merkzeichen', q.merkzeichen); t('Ausweis gültig bis', gueltig(q.ausweisBis, tag)); }
        if (f[0] === 'pflegebeduerftig' && q.pflegebeduerftig === 'ja' && /^([1-5]|beantragt|keiner)$/.test(txt(q.pflegegrad))) t('Pflegegrad', q.pflegegrad === 'keiner' ? 'noch keiner, nicht beantragt' : q.pflegegrad); if (f[0] === 'schwanger' && q.schwanger === 'ja') t('Voraussichtlicher Entbindungstermin', K.datumLage(q.entbindung, 'nach', tag)); if (f[0] === 'taetig' && wert(p, 'taetig') === 'ja') t('Tätigkeit', q.taetigkeit); });
      grp = 'Kranken- und Pflegeversicherung: ' + wer; if (q.kvArt !== 'keine') t('Kasse', p.kasse); t('Art der Versicherung', q.kvArt === 'weiss' ? 'nicht bekannt' : KV[q.kvArt]); if (/^(freiwillig|privat)$/.test(q.kvArt)) t('Beitrag im Monat', eu(K.betrag(q.kvBeitrag)));
      if (gs(p).geldUnbekannt === 'ja' && p !== ich) { grp = 'Einnahmen: ' + wer; t('Einkommen', 'nicht bekannt'); } else geld(p, wer); grp = 'Vermögen: ' + wer; var vl = VERM.map(function (d) { return [d, verm(p, d)]; });
      if (vl.every(function (e) { return e[1].da === 'nein'; })) t('Vermögen', 'keines'); else vl.forEach(function (e) { if (e[1].da === 'ja' && vermOk(e[1], e[0], '')) t(e[0][1], e[0][2] === 'j' ? 'ja' : eu(e[1].b) + (e[1].n && e[0][2] === 'a' ? ' (Anzahl: ' + e[1].n + ')' : '')); });
      if (hatLand(p)) t('Einkünfte aus dem Grundbesitz', jn(q.ertragLand));
    }
    weitere(a, tag, '').forEach(function (s, n) { var wer = 'Weitere Person ' + (n + 1); grp = wer; stamm(s.p); t('Verhältnis zur antragstellenden Person', verhaeltnis(s.p, a)); t('Auch für diese Person beantragt', jn(gs(s.p).mit)); if (gs(s.p).mit === 'ja') lage(s.p, voll(s.p) || wer); else if (gs(s.p).geldUnbekannt === 'ja') t('Einkommen', 'nicht bekannt'); else geld(s.p, voll(s.p) || wer); });
    grp = wohnungPartner(a) ? 'Wohnung der Partnerin/des Partners' : 'Wohnung'; t('Wohnt', WOHNART[ohne ? 'ohne' : g.wohnart]); if (!ohne && g.wohnart !== 'heim') wohnung(); if (nk) { grp = 'Bankverbindung'; t('Kontoinhaber', nk.inhaber); t('IBAN', nk.iban.replace(/(.{4})(?=.)/g, '$1 ')); }
    return aus;
    function wohnung() {
    t('Personen in der Wohnung', personenzahl(a)); t('Wohnfläche', g.flaeche === 'weiss' ? 'nicht bekannt' : flaeche(g.flaeche) && flaeche(g.flaeche) + ' m²'); t('Eingezogen', einzug(g.einzug, 'vor', tag)); t('Zieht ein', einzug(g.einzug, 'nach', tag)); t('Baujahr des Hauses', jahr(g.baujahr, tag));
    t('Kaltmiete im Monat', eu(k.kalt)); t('Nebenkosten im Monat (ohne Heizung)', eu(k.neben)); t('Heizkosten im Monat', eu(k.heiz)); t('Sonstige Wohnkosten im Monat', eu(k.sonst)); if (mieter(a) && a.wohnen === 'miete' && a.pauschal === 'ja') t('Pauschalmiete im Monat (alles zusammen)', eu(K.betrag(a.pauschalmiete)));
    if (mieter(a)) { ENTHALTEN.forEach(function (q) { if (!hat(q[2], '')) return; var e = posten(g.enthalten, q[0]); t(q[1], e.da === 'nein' ? 'nein' : e.b ? 'ja, ' + eu(e.b) + ' im Monat' : q[0] === 'moebliert' && ohneBetrag(g) ? 'ja, der Mietvertrag nennt keinen Betrag' : ''); }); t('Heizkosten gehen an', { vermieter: 'Vermieterin/Vermieter', versorger: 'Energieversorger' }[g.heizungAn]); }
    if (g.wohnart !== 'wohnform') { t('Heizung mit', g.heizart === 'weiss' ? 'nicht bekannt' : HEIZART[g.heizart]); t('Warmwasser', { zentral: 'zentral über die Heizung', dezentral: 'dezentral (z. B. Durchlauferhitzer)' }[a.warmwasser]); }
    }
  }

  // ---------- Felder ----------
  function feldH() {
    var f = { la_hlu: ['opt. Antrag auf', '0'], la_gsa: ['opt. Antrag auf', '1'], z_verheiratet: ['opt.103 2. Person', '0'], z_eingetragen: ['opt.103 2. Person', '1'], z_partner: ['opt.103 2. Person', '2'], z_kind: ['opt.103 2. Person', '3'], mietfrei_j: ['opt.301 1.Person', '0'], mietfrei_n: ['opt.301 1.Person', '1'],
      wa_wohnform: ['opt.302', '0'], wa_miete: ['opt.302', '1'], wa_eigentum: ['opt.302', '2'], personen: '303 Wie viele Personen leben \ninsgesamt in der Unterkunft?', flaeche: '304 Wie groß ist die Gesamtfläche \rder Unterkunft?', einzug: '306 Wann sind Sie eingezogen?', baujahr: '307 Baujahr des Gebäudes',
      kalt: '307 Kaltmiete (ohne Heiz- und Nebenkosten) bzw. Schuldzinsen ohne Tilgungsraten: 1. Person', neben: '308 Nebenkosten 1. Person', sonstKosten: '309 Sonstige Wohnkosten: 1. Person', heiz: '319 Hähe Heizkostenvorauszahlung', abfall_tonne: ['opt.310', '0'], abfall_saecke: ['opt.310', '1'],
      en_moebliert_b: '312 Ist die Unterkunft möbliert \ngemietet?', en_stromVermieter_b: '313 Zahlen Sie Nebenkosten für \rden Haushaltsstrom an Ihre*n \rVermieter*in', en_untermieter_b: '314 Haben Sie Einnahmen aus \rUntervermietung?', an_vermieter: ['opt.317', '0'], an_versorger: ['opt.317', '1'], ww_zentral: ['opt.320', '0'], ww_dezentral: ['opt.320', '1'] };
    var jnf = function (k, n) { f[k + '_j'] = [n, '0']; f[k + '_n'] = [n, '1']; };
    jnf('en_moebliert', 'opt.312'); jnf('en_stromVermieter', 'opt.313'); jnf('en_untermieter', 'opt.314'); ['oel', 'gas', 'strom', 'fern', 'wp', 'sonst'].forEach(function (h, i) { f['ha_' + h] = ['opt.316', String(i)]; });
    [2, 3, 4, 8, 9, 10].forEach(function (n, i) { f['u' + (i + 1)] = 'vom ' + n; f['u' + (i + 1) + 'x'] = 'ch.' + (i + 1) + '. Person'; });
    // Zeilennummern des Vordrucks. Abweichende Namen im PDF (Zählung, Leerzeichen) stehen in X
    var X = { '808 EUR 2.Person': '804 EUR 2.Person 5', '814 EUR 2.Person': '804 EUR 2.Person 11', '844 EUR 2.Person': '833 EUR 2.Person 10', '816 EUR 1.Person': '816 EUR 1.Person 2', '819 EUR 1.Person': '819 EUR 1.Person ', '828 Gewerbebetrieb EUR 1.Person': '828 Gewerbebetrieb EUR 1.Person ', '815 EUR 1.Person': '815 Kindergeld 1.Person ', '815 EUR 2.Person': '815 Kindergeld 2.Person',
      '904 Höhe 1.Person': '904 Höhe 1.Person ', '904 Höhe 2.Person': '904 Höhe 2.Person ', '907 Anzahl 1.Person': '907 Anzahl 1.Perso', '916 Anzahl 2.Person': '916 Anzahl 2.Person ' };
    [1, 2].forEach(function (c) {
      var v = 'p' + c + '_', P = c + '.Person', Q = c + '. Person', n = function (s) { return X[s] || s; };
      ['w', 'm', 'd'].forEach(function (s, i) { f[v + 'g_' + s] = ['opt.102 ' + P + ' Geschlecht', String(i)]; }); ['ledig', 'verheiratet', 'verwitwet', 'getrennt', 'geschieden', 'eingetragen'].forEach(function (s, i) { f[v + 'fs_' + s] = ['opt.111 Familienstand ' + Q, String(i)]; });
      [['nach', '104 Familienname '], ['gn', '105 Geburtsname '], ['vor', '106 Vorname '], ['gebgebort', '107 Geburtsdatum und Geburtsort '], ['str', '108 Straße, Hausnummer '], ['ort', '109 PLZ, Ort '], ['tel', '110 Telefonnummer '], ['staat', '113 Staatsangehörigkeit '], ['kasse', '402 Wo sind Sie versichert? '], ['entbindung', '508 Falls ja: Wann ist der voraussichtliche Entbindungstermin? '], ['taetigkeit', '802 Welche '], ['gdb', '502 Grad der Behinderung ']].forEach(function (z) { f[v + z[0]] = z[1] + P; });
      f[v + 'seit'] = c === 1 ? '111 seit:' : '111 seit: 2'; f[v + 'kvBeitrag'] = '403 Wie hoch ist der monatliche Beitrag? ' + Q; f[v + 'ausweisBis'] = '502 gültig bis ' + Q; f[v + 'ausweis_j'] = 'ch.502 Haben Sie einen Schwer\nbehindertenausweis? ' + P;
      [['sozialleistungen', '112 Sozialleistungen ' + Q], ['spaetaussiedler', '114 Sind Sie Spätaussiedler*in? ' + Q], ['ausland', '115 Hatten Sie Aufenthaltszeiten im Ausland?' + (c === 1 ? '' : ' ') + Q], ['arbeitAusland', '115 Haben Sie in dieser Zeit dort \rgearbeitet? ' + Q], ['betreuung', '120 Haben Sie eine*n Betreuer*in oder einen Beistand? ' + (c === 1 ? ' ' : '') + Q],
        ['stationaer', '124 Leben Sie in einer stationären \rPflegeeinrichtung, einer besonderen Wohnform? ' + Q], ['verlassen2Monate', '125 Haben Sie in den letzten \rzwei Monaten eine stationäre \rEinrichtung verlassen? ' + Q], ['teilstationaer', '126 Besuchen Sie eine der folgenden teilstationären Einrichtungen oder Maßnahmen? ' + Q],
        ['minderjaehrigAussen', '127 ' + P], ['angehoerige100000', '213 ' + P], ['beihilfe', '404 ' + P], ['merkG', '503 ' + P], ['schwanger', '507 ' + P], ['alleinerziehend', '509 ' + P], ['ernaehrung', '510 ' + P], ['mittagessen', '511 ' + P], ['hilfePflege', '602 ' + P], ['altenhilfe', '702 ' + P], ['taetig', '802 ' + P], ['weitergabe', '815 ' + P],
        ['g_kein', '833 ' + P], ['leistungOffen', '834 ' + P], ['ertragLand', '915 ' + P], ['v_kein', '921 ' + P], ['uebertragen', '923 ' + P]].forEach(function (z) { jnf(v + z[0], 'opt.' + z[1]); });
      ['werkstattEb', 'anbieterEb', 'ausbildung', 'foerder', 'tagesstaette', 'heimintern'].forEach(function (z, i) { f[v + 'ts_' + z] = c === 1 && i === 5 ? ['Optionsfeld 25', '0'] : ['opt.126 Welche der folgenden teilstationären Einrichtungen oder Maßnahmen? ' + Q, String(i)]; }); // das sechste Kreuz der ersten Spalte heißt im PDF anders
      if (c === 2) delete f.p2_mittagessen_n; // im PDF falsch an Frage 510 (Ernährung) gehängt: ein Kreuz würde jene Antwort löschen → von Hand
      ['nein', 'verzicht', 'erhalte', 'offen', 'geltend', 'titel'].forEach(function (s, i) { f[v + 'ex_' + s] = ['opt.207 ' + P, String(i)]; }); ['pflicht', 'freiwillig', 'familie', 'privat'].forEach(function (s, i) { f[v + 'kv_' + s] = ['opt.402 ' + P, String(i)]; });
      [['g_emrente', 804], ['g_altersrente', 805], ['g_grundrente', 806], ['g_landwirt', 808], ['g_unfallrente', 809], ['g_witwenrente', 810], ['g_betriebsrente', 811], ['g_auslandsrente', 812], ['g_sonstrente', 813], ['g_privatrente', 814], ['g_kindergeld', 815], ['g_kinderzuschlag', 816], ['g_elterngeld', 817], ['g_wohngeld', 818], ['g_krankenkasse', 819], ['g_pflegekasse', 820],
        ['g_ggeld', 821], ['g_alg', 822], ['g_bafoeg', 823], ['g_uvg', 824], ['g_unterhalt', 825], ['g_lohn', 826], ['g_wfbm', 827], ['g_steuer', 829], ['g_geldwert', 830], ['g_sonst', 831], ['g_online', 832], ['a_steuern', 836], ['a_sv', 837], ['a_arbeitsmittel', 838], ['a_verbaende', 839], ['a_haftpflicht', 840], ['a_hausrat', 841], ['a_altersvorsorge', 842], ['a_sterbe', 843], ['a_kfz', 844]].forEach(function (z) {
        jnf(v + z[0], 'opt.' + z[1] + (z[1] === 815 ? ' Kindergeld ' : ' ') + P); f[v + z[0] + '_b'] = n(z[1] + ' EUR ' + P); });
      [['g_gewerbe', 'Gewerbebetrieb'], ['g_landforst', 'Land- und Forstwirtschaft'], ['g_vermietung', 'Vermietung und Verpachtung'], ['g_kapital', 'Kapitalvermögen'], ['g_sonstTaetig', 'Sonstiger Tätigkeit']].forEach(function (z) { jnf(v + z[0], 'opt.828 ' + z[1] + (z[0] === 'g_sonstTaetig' ? '  ' : ' ') + P); f[v + z[0] + '_b'] = n('828 ' + z[1] + ' EUR ' + P); });
      f[v + 'v_bargeld_b'] = '901 Eur ' + P; f['k' + c + '_inhaber'] = '1001 Kontoinhaber ' + P; f['k' + c + '_iban'] = '1001 IBAN ' + P;
      [['giro', 903], ['onlinekonto', 904], ['verwahr', 905], ['spar', 906], ['sparvertrag', 907], ['bauspar', 908], ['wertpapier', 909], ['leben', 910], ['bestattung', 911], ['haus', 912], ['grund', 913], ['garten', 914], ['kfz', 916], ['privatvorsorge', 917], ['rechte', 918], ['forderung', 919], ['vermSonst', 920]].forEach(function (z) {
        jnf(v + 'v_' + z[0], 'opt.' + z[1] + ' ' + P); if (z[1] < 917) f[v + 'v_' + z[0] + '_b'] = n(z[1] + (z[1] === 904 ? ' Höhe ' : ' Anzahl ') + P); });
    });
    return f;
  }
  function feldSR() {
    var S = function (n) { return 'topmostSubform[0].Page' + n + '[0].'; }, a = S(1), b = S(2), c = S(3), d = S(4), e = S(5), f = { la_gsa: [a + 'Leistungsart[0]', 'Grundischerung'], la_hlu: [a + 'Leistungsart[0]', 'Hilfe'], z_verheiratet: [a + 'Antragsteller2[0]', '2'], z_eingetragen: [a + 'Antragsteller2[0]', '3'], z_partner: [a + 'Antragsteller2[0]', '4'], w_n: [b + 'weitere_Personen[0]', '2'], w_j: [b + 'weitere_Personen[0]', '1'],
      wa_miete: [c + 'Wohnart[0]', 'miete'], wa_untermiete: [c + 'Wohnart[0]', 'Untermiete'], wa_eigentum: [c + 'Wohnart[0]', 'wohneigentum'], wa_mietfrei: [c + 'Wohnart[0]', 'mietfrei'], personen: c + 'Personen[0]', flaeche: c + 'Wohnflaeche[0]', baujahr: c + 'Baujahr[0]', ohneHeizung: c + 'Gesamtkosten[0]', neben: c + 'Nebenkosten[0]', heiz: c + 'Höhe_Heizkosten[0]', heizMonat: [c + 'Heizkosten[0]', '1'],
      hm_mieter: [c + 'Beschaffer_Heizmittel[0]', '1'], hm_vermieter: [c + 'Beschaffer_Heizmittel[0]', '2'], k1_inhaber: e + 'Kontoinhaber[0]', k1_iban: e + 'IBAN[0]' };
    var jnf = function (k, n) { f[k + '_j'] = [n + '[0]', '1']; f[k + '_n'] = [n + '[0]', '2']; };
    ['holz', 'kohle', 'oel', 'gas', 'strom', 'fern', 'sonst'].forEach(function (h, i) { f['ha_' + h] = [c + 'Heizart[0]', String(i + 1)]; });
    // Betragsfelder heißen im PDF anders als ihre Zeile (z. B. Kabelfernsehen[2] = Strom in den Heizkosten): am Seitenbild geprüft
    [['strom', 'Haushaltsstrom', 'Strom[1]'], ['garage', 'Garage', 'Garage[1]'], ['kabel', 'Kabelempfang', 'Kabelfernsehen[0]'], ['untermieter', 'Untervermietet', 'Einnahme[0]'], ['heizStrom', 'Strom', 'Kabelfernsehen[2]'], ['heizWarmwasser', 'Warmwasser', 'Kabelfernsehen[1]']].forEach(function (z) { jnf('en_' + z[0], c + z[1]); f['en_' + z[0] + '_b'] = c + z[2]; });
    [1, 2].forEach(function (p) {
      var v = 'p' + p + '_', z = p === 2 ? '2' : '', i = function (n, um) { return n + '[' + (um ? 2 - p : p - 1) + ']'; };
      ['m', 'w', 'd'].forEach(function (s, k) { f[v + 'g_' + s] = [a + 'Geschlecht' + p + '[0]', String(k + 1)]; });
      [['nach', 'Familienname', 0], ['vor', 'Vorname', 1], ['str', 'Strasse', 1], ['ort', 'Ort', 1], ['tel', 'Telefon', 1], ['gebort', 'Geburtsort', 1], ['geb', 'Geburtsdatum', 1], ['seit', 'seit', 0], ['staat', 'Staatsangehörigkeit', 0], ['grad', 'Grad', 1], ['gdb', 'GdB', 0], ['merk', 'Merkzeichen', 1]].forEach(function (q) { f[v + q[0]] = a + i(q[1], q[2]); });
      [['ledig', 1], ['verheiratet', 2], ['eingetragen', 3], ['verwitwet', 4], ['geschieden', 7], ['aufgehoben', 8]].forEach(function (q) { f[v + 'fs_' + q[0]] = [a + i('Familienstand1'), String(q[1])]; });
      [['arbeitAusland', 'Erwerbstätigkeit_im_ausland' + z], ['fremdverschulden', 'Fremdverschulden' + p], ['ausweis', 'Schwerbehindertenausweis' + p], ['unterbringung', 'Unterbringung' + p]].forEach(function (q) { jnf(v + q[0], a + q[1]); });
      f[v + 'spaetaussiedler_n'] = [a + (p === 1 ? 'Spätaussiedler1[1]' : 'Spätaussiedler1[0]'), '2'];
      [['erwerbsgemindert', 'Erwerbsgemindert', 0], ['behindert', 'Behindert1', 1], ['pflegebeduerftig', 'pflegebedürftig1', 1]].forEach(function (q) { f[v + q[0] + '_j'] = [a + i(q[1], q[2]), '1']; f[v + q[0] + '_n'] = [a + i(q[1], q[2]), '2']; });
      jnf(v + 'angehoerige100000', b + 'erhebliches_einkommen' + z); f[v + 'ex_nein'] = b + i('Nein'); [['verzicht', 1], ['offen', 3], ['geltend', 4], ['titel', 5]].forEach(function (q) { f[v + 'ex_' + q[0]] = [b + i('Unterhaltsansprüche'), String(q[1])]; });
      f[v + 'kasse'] = c + i('Krankekasse'); ['pflicht', 'freiwillig', 'rentner', 'privat', 'familie'].forEach(function (s, k) { f[v + 'kv_' + s] = [c + 'Versicherungsart' + p + '[0]', String(k + 1)]; }); jnf(v + 'ernaehrung', c + 'Ernährung' + p); jnf(v + 'schwanger', c + 'Schwangerschaft' + z);
      f[v + 'uebertragen_n'] = [e + 'Vermögen' + p + '[0]', '1']; [['verlassen2Monate', 'Stationäre_Einrichtung'], ['minderjaehrigAussen', 'MInderjährig'], ['sgb2oder12', 'Grundsicherung'], ['eingliederung', 'Eingliederungshilfe'], ['umzug12', 'Umzug']].forEach(function (q) { jnf(v + q[0], e + q[1] + z); });
    });
    // Reihenfolge der Spalten: Ziffer n = Index des Feldes in Spalte n
    var UM = { kein: '0321', Einkommen: '0321', Krankenversicherung: '3012', Pflegeversicherung: '0321', Altersvorsorge: '0321', Elterngeld: '3021', Bafög: '0321' };
    [0, 1, 2, 3].forEach(function (s) {
      var v = 'p' + (s + 1) + '_', w = 'w' + (s + 1) + '_', um = function (r) { return '[' + (UM[r] || '3201').charAt(s) + ']'; };
      GELD.forEach(function (q) { if (q[3]) f[v + 'g_' + q[3]] = d + q[3] + um(q[3]); }); ABZUG.forEach(function (q) { f[v + 'a_' + q[3]] = e + q[3] + '[' + (q[3] === 'Steuern' ? '0321' : '3201').charAt(s) + ']'; }); f[v + 'g_kein'] = d + 'kein_einkommen' + um('kein'); f[v + 'a_kein'] = e + 'kein_einkommen' + um('kein');
      jnf(v + 'weitergabe', d + 'Weitergabe_Kinder' + (s ? s + 1 : ''));
      [['nach', 'Familienname', '0321'], ['vor', 'Vorname', '3201'], ['gebgebort', 'Geburtsdatum_Ort', '3201'], ['staat', 'Staatsangehörigkeit', '3201'], ['zu', 'Verwandschaftverhältnis', '0312'], ['ag', 'Arbeitgeber_oder_art_der_Rende', '0321'], ['taetigkeit', 'Derzeitige_Tätogkeit', '3201']].forEach(function (q) { f[w + q[0]] = b + q[1] + '[' + q[2].charAt(s) + ']'; });
      ['ledig', 'verheiratet', 'verwitwet', 'getrennt', 'geschieden', 'eingetragen'].forEach(function (x, k) { f[w + 'fs_' + x] = [b + 'Familienstand' + (s ? s + 1 : '') + '[0]', s ? String(k + 1) : x === 'eingetragen' ? 'Lebenspartnerschaft' : x]; });
    });
    return f;
  }
  var FASSUNGEN = [
    { id: 'H-2026-09', art: 'H', name: 'Antrag auf Leistungen nach SGB XII (Region Hannover, 50.02_001)', stand: '09-2026', land: 'NI', stelle: 'Region Hannover', nurStelle: true, pruef: [[814, '1195ac5de18ebd']], felder: feldH() },
    { id: 'SR-2020-03', art: 'SR', name: 'Antrag auf Leistungen nach dem SGB XII (Landkreis Straubing-Bogen)', stand: '01.03.2020', land: 'BY', stelle: 'Landratsamt Straubing-Bogen', nurStelle: true, pruef: [[573, 'c0945b1f7cfea']], felder: feldSR() }
  ];
  // FALLE (gefunden 25.12.2026): SR enthält neben den Feldern eine zweite Fassung der Daten (XFA). pdf.js ordnet dort gleichnamige Felder falsch zu (Vorname des Kindes beim
  // Partner), und Adobe zeigt die XFA-Daten statt der Felder. Deshalb wird XFA vor dem Füllen mit pdf-lib entfernt; übrig bleiben die gewöhnlichen Felder.
  function ohneXfa(L, bytes) {
    return L.PDFDocument.load(new Uint8Array(bytes).slice(), { updateMetadata: false }).then(function (d) { var f = d.catalog.getAcroForm(); if (f) f.dict.delete(L.PDFName.of('XFA')); return d.save({ updateFieldAppearances: false }); }).catch(function () { var e = new Error('kaputt'); e.code = 'kaputt'; throw e; });
  }
  function fuellen(P, L, bytes, liste, zeichner) {
    var W = typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('./wohngeld-antrag.js') : null;
    return Promise.resolve(liste.art === 'SR' ? ohneXfa(L, bytes) : bytes).then(function (b) { 
      return W.fuellen(P, b, liste, FASSUNGEN, zeichner).then(function (e) {
        // „Müller, geb. Kaya“ zu lang: ohne Geburtsnamen noch einmal, Geburtsname von Hand
        var kurz = [], neu = liste.map(function (x) { if (e.zuLang.indexOf(x.k) < 0 || !/_nach$/.test(x.k) || x.wert.indexOf(', geb. ') < 0) return x; kurz.push(x.k.replace('nach', 'geburtsname')); return { k: x.k, wert: x.wert.split(', geb. ')[0] }; });
        if (kurz.length) { neu.art = liste.art; return fuellen(P, L, bytes, neu, zeichner).then(function (e3) { e3.zuLang = e3.zuLang.concat(kurz); return e3; }); }
        var weg = ganzeZeilen(e.zuLang); if (!weg.length) return e; if (weg.indexOf('p1_') >= 0) { var f = new Error('nameZuLang'); f.code = 'nameZuLang'; throw f; } // Name der antragstellenden Person passt nicht: Datenblatt nehmen
        var rest = liste.filter(function (x) { return !weg.some(function (v) { return x.k.indexOf(v) === 0; }); }); rest.art = liste.art;
        return W.fuellen(P, b, rest, FASSUNGEN, zeichner).then(function (e2) { e2.zuLang = e.zuLang.concat(weg.map(function (v) { return 'zeile:' + v.replace(/_$/, ''); })); return e2; });
      });
    });
  }
  // Passt ein Name nicht ins Feld, bleibt alles zu dieser Person leer (nie eine halbe Zeile); passt ein Betrag nicht, auch das Kreuz davor
  function ganzeZeilen(zuLang) {
    var weg = [], dazu = function (v) { if (weg.indexOf(v) < 0) weg.push(v); };
    zuLang.forEach(function (k) {
      var m = /^([pw])(\d)_(nach|vor)$/.exec(k); if (m) { dazu(m[1] + m[2] + '_'); if (m[1] === 'p' && m[2] === '2') { dazu('z_'); dazu('k2_'); } if (m[1] === 'w' && +m[2] <= 2) dazu('p' + (+m[2] + 2) + '_'); }
      if (/^u\d$/.test(k)) dazu(k); if (/^k\d_/.test(k)) dazu(k.slice(0, 3)); if (/_b$/.test(k)) dazu(k.slice(0, -1)); if (/_taetigkeit$/.test(k)) dazu(k.replace('taetigkeit', 'taetig_'));
    }); return weg;
  }
  return { TAGSUEBER: TAGSUEBER, haushalt: haushalt, bezuege: bezuege, gueltige: aktuell, aufraeumen: aufraeumen, svFraglich: svFraglich, mitBeitrag: mitBeitrag, stelle: stelle, STELLE_TEXT: STELLE_TEXT, altErreicht: altErreicht, frisch: frisch, bestaetige: bestaetige, fuellen: fuellen, FASSUNGEN: FASSUNGEN, FRAGEN: FRAGEN, GELD: GELD, ABZUG: ABZUG, VERM: VERM, ENTHALTEN: ENTHALTEN, WOHNART: WOHNART, HEIZART: HEIZART, KV: KV, EX: EX, spalten: spalten, weitere: weitere, kosten: kosten, hat: hat, gilt: gilt, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, datenblatt: datenblatt };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = SozialhilfeAntrag;
