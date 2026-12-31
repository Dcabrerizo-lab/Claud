// Haushaltsakte: Angaben für amtliche Anträge, einmal erfasst, in allen Formularen genutzt (Entscheidung David 25.12.2026, vor dem Pilot).
// Reiner Rechenteil ohne Oberfläche und ohne Speicher. Übergibt bestätigte Antworten an src/pdf-ausfuellen.js (eintraege → fuellen).
// Grundsätze:
//  - Jede Frage meint genau das, was im Vordruck steht. Werte aus dem Check werden nie still übernommen (Prüfvermerk 03.12.2026: Heizkosten,
//    Personenzahl und Auto-Wert meinen im Check etwas anderes). Was die Person hier beantwortet, darf ins Formular.
//  - Nie eingetragen: Unterschrift und ihr Datum → vonHand().
//  - Konto, Steuer-ID, Rentenversicherungsnummer, Geschlecht (David 25.12.2026, 14:45 Uhr): im Vorgang speichern, damit sie für weitere Anträge da sind. Sie stehen in
//    einem eigenen Objekt „privat“ mit eigenem Speicherplatz, nie in der Akte: Bei der Weitergabe gehen sie nur mit eigenem Haken mit.
//    Zugeordnet über personen[].id, nicht über die Reihenfolge.
//  - „Nein“ steht nur dort, wo die Person „nein“ gesagt hat. Nicht beantwortet = Feld bleibt leer und die Frage steht in fehlende().
//  - Nur fragen, was fehlt und was für diesen Haushalt gilt (fehlende()).
// Bedeutung der Felder: Vordrucke 10/2026 der Bundesagentur für Arbeit (HA ba042689, KDU ba032980, EK ba032960, VM ba033055), Texte abgerufen
// 25.12.2026. FALLE: HA Nr. 62–66 (txtfAG…) meint den Arbeitgeber, der noch Lohn schuldet, nicht den jetzigen. Nur EK Nr. 9–13 ist der jetzige.
var Akte = (function () {
  'use strict';
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };

  // ---------- Prüfen und Schreibweise ----------
  function datum(v) {
    var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(txt(v)); if (!m) return '';
    var d = new Date(Date.UTC(+m[3], m[2] - 1, +m[1]));
    if (d.getUTCFullYear() !== +m[3] || d.getUTCMonth() !== m[2] - 1 || d.getUTCDate() !== +m[1] || +m[3] < 1900) return '';
    return ('0' + m[1]).slice(-2) + '.' + ('0' + m[2]).slice(-2) + '.' + m[3];
  }
  // Betrag in deutscher Schreibweise: „530“, „530,50“, „1.250,00“. Mehrdeutiges („1.25“, „12,345“) → leer, nie raten
  function betrag(v) {
    var t = txt(v).replace(/\s?€$/, ''); if (!/^(\d+|[1-9]\d{0,2}(\.\d{3})+)(,\d{1,2})?$/.test(t)) return '';
    var p = t.replace(/\./g, '').split(','), ganz = p[0].replace(/^0+(?=\d)/, '');
    return ganz.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + ((p[1] || '') + '00').slice(0, 2);
  }
  // Datum mit Lage zum Stichtag: 'vor' = nicht nach heute (Geburt, Trennung), 'nach' = nach heute (späterer Beginn). Ohne Stichtag keine Prüfung
  function datumLage(v, lage, tag) { var g = datum(v); if (!g || !tag) return g; var iso = g.split('.').reverse().join('-'); return (lage === 'vor' ? iso <= tag : iso > tag) ? g : ''; }
  function zahl(v) { var t = txt(v); return /^\d{1,3}$/.test(t) && +t > 0 ? String(+t) : ''; }
  function plz(v) { var t = txt(v); return /^\d{5}$/.test(t) ? t : ''; }
  // Quadratmeter: „62“, „62,5“; unter 5 oder über 999 ist es keine Wohnung
  function flaeche(v) { var t = txt(v).replace(/\s*(m²|qm)$/i, ''); return /^\d{1,3}(,\d{1,2})?$/.test(t) && parseFloat(t.replace(',', '.')) >= 5 ? t : ''; }
  var FORM = { flaeche: flaeche, text: txt, datum: datum, betrag: betrag, zahl: zahl, plz: plz };

  // Alter in vollen Jahren am Stichtag (ISO jjjj-mm-tt); null, wenn unbekannt oder nach dem Stichtag geboren
  function alter(geb, tag) {
    var g = datum(geb), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tag || '')); if (!g || !m) return null;
    var p = g.split('.'), a = +m[1] - +p[2]; if (+(m[2] + m[3]) < +(p[1] + p[0])) a--;
    return a < 0 ? null : a;
  }

  // ---------- Fragen ----------
  // seite: Fragen mit gleicher Seite stehen zusammen auf einem Bildschirm. wenn: nur fragen, wenn es für den Haushalt gilt. frei: darf leer bleiben
  var W = function (k) { return function (a) { return a.wohnen === k; }; };
  var warm = function (a) { return a.wohnen === 'miete' && a.pauschal === 'nein'; };
  var FRAGEN = [
    { id: 'beginn', seite: 'beginn', wahl: ['sofort', 'spaeter'] },
    { id: 'beginnAb', seite: 'beginn', art: 'datum', lage: 'nach', wenn: function (a) { return a.beginn === 'spaeter'; } },
    { id: 'wohnen', seite: 'wohnen', wahl: ['miete', 'eigentum', 'keine'] },
    { id: 'personenWohnung', seite: 'wohnen', art: 'zahl', wenn: function (a) { return !!a.wohnen; } },
    { id: 'pauschal', seite: 'miete', wahl: ['nein', 'ja'], wenn: W('miete') },
    { id: 'grundmiete', seite: 'miete', art: 'betrag', wenn: warm }, { id: 'nebenkosten', seite: 'miete', art: 'betrag', wenn: warm }, { id: 'heizkosten', seite: 'miete', art: 'betrag', wenn: warm },
    { id: 'pauschalmiete', seite: 'miete', art: 'betrag', wenn: function (a) { return a.wohnen === 'miete' && a.pauschal === 'ja'; } },
    { id: 'sonstigeKosten', seite: 'miete', wahl: ['nein', 'ja'], wenn: warm }, // KDU Nr. 20 „Sonstige Wohnkosten“
    { id: 'sonstigerBetrag', seite: 'miete', art: 'betrag', wenn: function (a) { return warm(a) && a.sonstigeKosten === 'ja'; } },
    { id: 'warmwasser', seite: 'heizung', wahl: ['zentral', 'dezentral'], wenn: function (a) { return a.wohnen === 'miete' || a.wohnen === 'eigentum'; } },
    // KDU Nr. 14 und 24, eine Angabe mit Wohngeld, Wohnberechtigungsschein und Sozialhilfe (src/fragen-bekannt.js). Darf offen bleiben: dann von Hand
    { id: 'flaeche', seite: 'heizung', art: 'flaeche', frei: true, wenn: function (a) { return a.wohnen === 'miete' || a.wohnen === 'eigentum'; } },
    { id: 'heizart', seite: 'heizung', wahl: ['gas', 'fern', 'oel', 'strom', 'wp', 'holz', 'kohle', 'sonst'], frei: true, wenn: function (a) { return a.wohnen === 'miete' || a.wohnen === 'eigentum'; } }
  ];
  // KDU Nr. 24 kennt nur Strom, Gas, Heizöl, Fernwärme, Holz und „Sonstiges“ mit Text; „etwas anderes“ ohne Namen bleibt von Hand
  var HEIZUNG = { gas: ['Gas'], fern: ['Fernwaerme'], oel: ['Oel'], strom: ['Strom'], holz: ['Holz'], wp: ['Sonstiges', 'Wärmepumpe'], kohle: ['Sonstiges', 'Kohle'] };
  // Haushalt: personen[0] = antragstellende Person. rolle: ich | partner | kind | andere. Alle Angaben je Person stehen bei der Person.
  // jn: { id: 'ja' | 'nein' }. arbeit: 'ja' | 'nein' (jetzt); dazu ag, agStr, agNr, agPlz, agOrt, lohnMonat: 'laufend' | 'folge'.
  // einnahmen: [Kürzel wie im Vordruck EK Nr. 23], ['Keine'] = ausdrücklich keine. beziehung (Kind): leiblich | partnerkind | geschwister | sonstig
  // Feste Kennung je Person im Vorgang (Zuordnung von Konto und Nummern, auch wenn jemand dazukommt oder geht); nie wiederverwendet
  function kennungen(a) { (a.personen || []).forEach(function (p) { a.zaehler = Math.max(a.zaehler || 0, +String(p.id || '').slice(1) || 0); }); (a.personen || []).forEach(function (p) { if (!p.id) { a.zaehler = (a.zaehler || 0) + 1; p.id = 'p' + a.zaehler; } }); return a; }
  function leer() { return { v: 1, zaehler: 1, personen: [{ id: 'p1', rolle: 'ich', jn: {} }], autos: [], vermoegen: {} }; }
  var FAM = ['ledig', 'verheiratet', 'verwitwet', 'eingetragen', 'getrennt', 'geschieden', 'aufgehoben'], ENDE = /^(getrennt|geschieden|aufgehoben)$/;
  // Welche Anlage beschreibt die Person? HA (antragstellend), WEP (Partner; unverheiratetes Kind 15 bis 24), KI (Kind unter 15), '' (gehört nicht sicher dazu),
  // null = noch nicht zu sagen (Geburtsdatum, Familienstand oder Beziehung fehlt). WEP Nr. 13: ab 15 nur eigene Kinder und Kinder der Partnerin/des Partners;
  // Geschwister sind „Verwandte“ (HG), andere „Sonstige Person“ (VE)
  // „Seit wann?“ gilt nur für genau den Familienstand, zu dem es eingetragen wurde: p.familienstandSeit = { stand, am } (wie src/personen-stand.js bei Kindergeld,
  // Kinderzuschlag). Sonst stünde nach einer Scheidung das Datum der Trennung da. getrenntSeit ohne Stand (ältere Akten) wird nur zum Bestätigen gezeigt (seitAlt).
  function seit(p, tag) { var s = p.familienstandSeit || {}; return ENDE.test(p.familienstand) && s.stand === p.familienstand ? datumLage(s.am, 'vor', tag) : ''; }
  function seitSetzen(p, v) { p.familienstandSeit = { stand: p.familienstand, am: v }; p.getrenntSeit = v; }
  function seitAlt(p, tag) { var s = p.familienstandSeit || {}; return s.stand === p.familienstand ? '' : datumLage(p.getrenntSeit, 'vor', tag) || datumLage(s.am, 'vor', tag); }
  function blatt(p, i, tag) {
    if (!i) return 'HA';
    if (p.rolle === 'partner') return 'WEP';
    if (p.rolle !== 'kind') return '';
    var x = alter(p.geb, tag); if (x === null) return null;
    if (x < 15) return 'KI'; if (x >= 25) return '';
    if (FAM.indexOf(p.familienstand) < 0 || !BEZIEHUNG[p.beziehung]) return null;
    return /^(leiblich|partnerkind)$/.test(p.beziehung) && !/^(verheiratet|eingetragen|getrennt)$/.test(p.familienstand) ? 'WEP' : ''; // „getrennt“ = noch verheiratet
  }
  var fremd = function (p) { return !!txt(p.staat) && !/^(deutsch|brd\b|bundesrepublik)/i.test(txt(p.staat)); };
  var unter = function (n) { return function (p, tag) { var x = alter(p.geb, tag); return x !== null && x < n; }; };
  var hat = function (id) { return function (p) { return (p.jn || {})[id] === 'ja'; }; };
  // Ja/Nein-Fragen je Person: [id, seite, Feld in HA, WEP, KI, Anlage bei „ja“, wenn]. Einmal gefragt, im passenden Vordruck eingetragen.
  // Fragen im Wortlaut der Feldhilfe (amtliche PDFs, ausgelesen 25.12.2026). folge: Bei „ja“ fragt der Vordruck Einzelheiten → vonHand
  var JN = [
    ['keinWohnsitz', 'person', 'rbtnWohnsitz', '', '', ''],
    ['betreuer', 'person', 'rbtnBetreuer', 'rbtnBGBetreuer', 'rbtnKindVormund', ''],
    ['aufenthalt', 'aufenthalt', 'rbtnAufenthalt', 'rbtnAufenthalt', 'rbtnAufenthalt', '', fremd],
    ['asylblg', 'aufenthalt', 'rbtnAsylbLG', 'rbtnAsylbLG', 'rbtnAsylbLG', '', fremd],
    ['kostenzusage', 'aufenthalt', 'rbtnKostenUebernahme', 'rbtnKostenUebernahme', 'rbtnKostenUebernahme', '', fremd],
    ['erwerbsfaehig', 'lage', 'rtbnErwerbsfaehig', 'rbtnErwerbsfaehig', '', ''],
    ['alleinerziehend', 'lage', 'rbtnAlleinerziehend', '', '', ''],
    ['schwanger', 'lage', 'rbtnSchwanger', 'rbtnSchwanger', '', ''],
    ['wechselmodell', 'lage', '', 'rbtnElternHaushalt', 'rbtnElternHaushalt', '', function (p, tag) { return p.rolle === 'kind' && unter(18)(p, tag); }],
    ['elternteilAussen', 'lage', 'rbtnElternAusserhalb', 'rbtnBGElternAusserhalb', 'rbtnBGElternAusserhalb', 'UH3', unter(25)],
    ['schueler', 'lage', 'rbtnSchueler', 'rbtnSchueler', 'rbtnSchueler', ''],
    ['andereLeistung', 'lage', 'rbtnLeistungAndere', 'rbtnLeistungAndere', '', ''],
    ['ernaehrung', 'gesundheit', 'rbtnMEB', 'rbtnMEB', 'rbtnMEB', 'MEB'],
    ['behinderung', 'gesundheit', 'rbtnBehinderung', 'rbtnBehinderung', '', ''],
    ['teilhabe', 'gesundheit', 'rbtnLeistungTeilhabe', 'rbtnLeistungTeilhabe', '', '', hat('behinderung')],
    ['merkzeichenG', 'gesundheit', '', 'rbtnMEBBehinderung', '', '', function (p) { return hat('behinderung')(p) && (p.jn || {}).erwerbsfaehig === 'nein'; }], // WEP Nr. 36
    ['besondererBedarf', 'gesundheit', 'rbtnBB', 'rbtnBB', 'rbtnBB', 'BB'],
    ['einrichtung', 'gesundheit', 'rbtnStationaer', 'rbtnStationaer', 'rbtnStationaer', ''],
    ['unfall', 'gesundheit', 'rbtnSchadenDritte', 'rbtnSchadenDritte', 'rbtnSchadenDritte', 'UF'],
    ['bezug3Jahre', 'frueher', 'rbtnBUEG', 'rbtnBUEG', 'rbtnBUEG', ''],
    ['angestellt5Jahre', 'frueher', 'rbtnAngestellt', 'rbtnAngestellt', '', ''],
    ['lohnOffen', 'frueher', 'rbtnLohnanspruch', 'rbtnLohnanspruch', '', '', hat('angestellt5Jahre')],
    ['selbst5Jahre', 'frueher', 'rbtnSelbstaendig', 'rbtnSelbstaendig', '', ''], // EKS nur bei jetzt ausgeübter Tätigkeit (HA Abschnitt H, EK Nr. 21)
    ['ersatzleistung5Jahre', 'frueher', 'rbtnEntgeltersatz', 'rbtnEntgeltersatz', '', ''],
    ['dienst5Jahre', 'frueher', 'rbtnWehrdienst', 'rbtnWehrdienst', '', ''],
    ['pflege5Jahre', 'frueher', 'rbtnPflege', 'rbtnPflege', '', ''],
    ['anspruchDritte', 'frueher', 'rbtnAnspruchDritte', 'rbtnAnspruchDritte', 'rbtnAnspruchDritte', ''],
    ['gesetzlich', 'kasse', 'rbtnKVPV', 'rbtnKVPV', 'rbtnKVPV', ''],
    ['nichtPflicht', 'kasse', 'rbtnPKV', 'rbtnPKV', 'rbtnPKV', 'SV']
  ];
  var SPALTE = { HA: 2, WEP: 3, KI: 4 };
  // Ja/Nein in der Anlage EK, je Person ab 15 (arbeit → rbtnEinkommen)
  var EKJN = [['zweiteStelle', '', '', function (p) { return p.arbeit === 'ja'; }], ['selbstJetzt', 'rbtnEinkommenFreiberuflich', 'EKS'], ['ehrenamt', 'rbtnAufwandEhrenamtlich', ''], ['fahrtkosten', 'rbtnAusgabeFahrt', '', function (p) { return p.arbeit === 'ja'; }],
    ['arbeitsausgaben', 'rbtnAusgabe', '', function (p) { return p.arbeit === 'ja'; }], ['kindAussen', 'rbtnKind', ''], ['zahltUnterhalt', 'rbtnUnterhaltszahlung', '']];
  // Ja/Nein in der Anlage VM, einmal für alle in der Bedarfsgemeinschaft
  var VMJN = [['eigenheim', 'rbtnBGImmobBewohnt'], ['weitereImmobilie', 'rbtnBGImmobWeitere'], ['grundstueck', 'rbtnBGGrund'], ['auto', 'rbtnBGKfZ'], ['schenkung10Jahre', 'rbtnSchenkung'], ['bargeld', 'rbtnBargeld'],
    ['konto', 'rbtnKonto'], ['sparen', 'rbtnSparEinlagen'], ['wertpapiere', 'rbtnSparBrief'], ['bausparen', 'rbtnBauspar'], ['altersvorsorge', 'rbtnAltersvorsorge'], ['versicherung', 'rbtnVersicherung'],
    ['sonstigesVermoegen', 'rbtnVermoegen'], ['selbstImHaushalt', 'rbtnSelbstaendig']];
  var EINNAHMEN = ['Wohngeld', 'Arbeitslosengeld', 'Krankengeld', 'Übergangsgeld', 'Kurzarbeitergeld', 'Insolvenzgeld', 'Elterngeld', 'Kindergeld', 'Kinderzuschlag', 'Unterhalt', 'Unterhaltsvorschuss', 'BAfoeG', 'BAB',
    'Ausbildungsgeld', 'Renten', 'Vermietung', 'Sozialhilfe', 'Sachbezuege', 'Digital', 'Sonstige'];

  function gilt(f, a) { return !f.wenn || f.wenn(a); }
  function wert(f, a, tag) {
    var v = a[f.id];
    if (f.id === 'personenWohnung') { v = zahl(v); return v && +v >= (a.personen || []).length ? v : ''; } // nie weniger als die erfassten Personen: noch einmal fragen
    return f.wahl ? (f.wahl.indexOf(v) >= 0 ? v : '') : f.lage ? datumLage(v, f.lage, tag) : FORM[f.art](v);
  }
  var jnVon = function (o, id) { var v = (o || {})[id]; return v === 'ja' || v === 'nein' ? v : ''; };
  function einnahmen(p) { var l = Array.isArray(p.einnahmen) ? p.einnahmen : [], g = EINNAHMEN.filter(function (x) { return l.indexOf(x) >= 0; }); return g.length ? g : l.indexOf('Keine') >= 0 ? ['Keine'] : []; }
  var NAME = [['vor', 'text'], ['nach', 'text'], ['geb', 'datum']], ANSCHRIFT = [['str', 'text'], ['nr', 'text'], ['plz', 'plz'], ['ort', 'text']], HERKUNFT = [['geburtsort', 'text'], ['geburtsland', 'text'], ['staat', 'text']];
  var ARBEIT = [['ag', 'text'], ['agStr', 'text'], ['agNr', 'text'], ['agPlz', 'plz'], ['agOrt', 'text']];
  function jnFragen(p, b, tag) { return JN.filter(function (q) { return q[SPALTE[b]] && (!q[6] || q[6](p, tag)); }); }

  // ---------- Wohnung und Anschrift ----------
  // Miete, Nebenkosten, Heizung, Personenzahl, Warmwasser gehören zu einer Wohnung (Fehlerart „alte Miete nach dem Umzug“, 25.12.2026). a.wohnungFuer = Anschrift, für die sie
  // gelten. Ist die Anschrift jetzt eine andere, egal wo sie geändert wurde, fragt SoLo einmal: andere Wohnung oder nur anders geschrieben (src/gleich.js)? Bis zur Antwort und,
  // bei anderer Wohnung, bis zur Bestätigung (a.wohnungPruefen) steht nichts davon in HA, KDU, VM oder im Weiterbewilligungsantrag. Die Beträge bleiben sichtbar, gelöscht wird nichts.
  var WOHNKOSTEN = ['personenWohnung', 'pauschal', 'grundmiete', 'nebenkosten', 'heizkosten', 'sonstigeKosten', 'sonstigerBetrag', 'pauschalmiete'], WOHNUNG = WOHNKOSTEN.concat(['wohnen', 'warmwasser', 'flaeche', 'heizart']);
  /* global AkteAnlagen, Gleich, LeistungenBekannt */
  function gl() { return typeof Gleich !== 'undefined' ? Gleich : require('./gleich.js'); }
  function wohnort(a) { var p = (a.personen || [])[0] || {}; return jnVon(p.jn, 'keinWohnsitz') === 'ja' ? { ohne: true } : { str: txt(p.str), nr: txt(p.nr), plz: txt(p.plz), ort: txt(p.ort) }; }
  function wohnortText(o) { return !o ? '' : typeof o === 'string' ? o : o.ohne ? 'kein fester Wohnsitz' : [txt(o.str + ' ' + o.nr), txt(o.plz + ' ' + o.ort)].filter(Boolean).join(', '); }
  function andererOrt(alt, neu) {
    if (!alt) return false; if (typeof alt === 'string') return !neu.ohne && !!neu.str && !!neu.plz && !!neu.ort && !gl().anschrift(alt, wohnortText(neu));
    if (!!alt.ohne !== !!neu.ohne) return !!neu.ohne || !!(neu.str || neu.ort); if (alt.ohne) return false;
    var ohneNr = !/\d/.test(alt.str + alt.nr) || !/\d/.test(neu.str + neu.nr), haus = function (o) { return ohneNr ? o.str.replace(/\s*\d+\s*[a-z]?$/i, '') : o.str + ' ' + o.nr; };
    return [[haus(alt), haus(neu)], [alt.plz, neu.plz], [alt.ort, neu.ort]].some(function (x) { return !!txt(x[0]) && !!txt(x[1]) && gl().text(x[0]) !== gl().text(x[1]); }); // leer = noch nicht eingetragen
  }
  function hatWohnkosten(a) { return !!txt(a.flaeche) || !!txt(a.heizart) || !!a.mieteDirekt || WOHNKOSTEN.some(function (k) { return !leerWert(a[k]) && (a._auto || {})[k] !== a[k]; }) || (!!a.wohnen && !!(a.gesehen || {}).wohnen); } // selbst Gefolgertes zählt nicht
  // Wofür gelten die Angaben? Eigener Merker, sonst der eines anderen Antrags, in dem die Miete zuerst eingegeben wurde
  function wohnungBisher(a) {
    if (a.wohnungFuer) return a.wohnungFuer; var gs = (((a.gs || {}).zu || {}).miete || {}).t, l = [(a.kiz || {}).wohnFuer, (a.wbs || {}).wohnung, (a.wg || {}).schonDa === 'ja' ? a.wg.wohnung : '', Array.isArray(gs) && gs[0] !== '?' ? gs[0] : ''], neu = wohnort(a);
    return l.filter(function (x) { return !!x && andererOrt(x, neu); })[0] || '';
  }
  function umzugOffen(a) { return hatWohnkosten(a) && andererOrt(wohnungBisher(a), wohnort(a)); }
  function wohnungGilt(a) { return !a.wohnungPruefen && !umzugOffen(a); }
  function ohneWohnung(a) { var b = Object.assign({}, a); WOHNUNG.forEach(function (k) { delete b[k]; }); return b; }
  // Fehlt gerade ein Teil (Hausnummer gelöscht), bleibt der alte Teil gemerkt: Kommt dann eine andere, fällt es auf
  // Merker setzen bzw. um später Eingetragenes (z. B. Postleitzahl) ergänzen; nie, solange die Frage offen ist
  function wohnungMerken(a) { var o = wohnort(a); if (!hatWohnkosten(a) || umzugOffen(a) || !(o.ohne || (o.str && o.ort))) return; var alt = a.wohnungFuer; if (alt && !alt.ohne && !o.ohne) { if (!/\d/.test(o.str + o.nr) || !o.str) { o.str = alt.str; o.nr = alt.nr; } o.plz = o.plz || alt.plz; o.ort = o.ort || alt.ort; } a.wohnungFuer = o; }
  // Antwort: andere = true (andere Wohnung: Angaben zeigen und bestätigen lassen) oder false (nur anders geschrieben: alles gilt weiter)
  // ---------- Besitz mit Einzelheiten (Anlage VM Nr. 13, 18 bis 25), Weg zur Arbeit und Versicherungen (Anlage EK Nr. 25 bis 34), Miete direkt (Anlage KDU Nr. 30 bis 35) ----------
  // a.besitz[<Art>] = [{ wem: Kennung, fuer: Akte.wer beim Auswählen, art, wert }]. Art → [Zeilen im Vordruck, Name, Bezeichnung, Betrag]. Kontonummern fragt SoLo hier nicht ab
  var BESITZLISTE = { bargeld: [7, 'txtfBargeldName', '', 'numfBargeldGesamt'], konto: [10, 'txtfKontoName', 'txtfKontoNr', 'numfKontoStand'], sparen: [8, 'txtfSparEinlageName', 'txtfSparEinlageKontoNr', 'numfSparEinlageStand'], wertpapiere: [5, 'txtfSparBriefName', 'txtfSparBriefKontoNr', 'numfSparBriefWert'],
    bausparen: [5, 'txtfBausparName', 'txtfBausparKonto', 'numfBausparStand'], altersvorsorge: [5, 'txtfAltersvorsorgeName', 'txtfAltersvorsorgeVermoegenArt', 'numfAltersvorsorgeWert'], versicherung: [4, 'txtfVersicherungName', 'txtfVersicherungArt', 'numfVersicherungWert'], sonstigesVermoegen: [3, 'txtfVermoegenName', 'txtfVermoegenArt', 'numfVermoegenWert'] };
  // Ein Konto kann im Minus sein, alles andere nicht
  function stand(v, art) { var t = txt(v).replace(/^[\u2212\u2013-]\s*/, '-'); if (t.charAt(0) !== '-') return betrag(t); return art === 'konto' && betrag(t.slice(1)) ? (betrag(t.slice(1)) === '0,00' ? '' : '-') + betrag(t.slice(1)) : ''; }
  // Nur Zeilen zu Menschen, für die das Jobcenter zusammen rechnet; steht auf der Karte jetzt jemand anderes, gilt die Zeile nicht mehr
  function besitzZeilen(a, art, tag) {
    var l = (a.besitz || {})[art]; return (Array.isArray(l) ? l : []).map(function (z) {
      var p = null; z = z || {}; (a.personen || []).forEach(function (y, i) { if (y.id && y.id === z.wem && blatt(y, i, tag)) p = y; }); if (p && passung(z.fuer, p) !== 'gleich') p = null;
      return { p: p, name: p ? txt(txt(p.vor) + ' ' + txt(p.nach)) : '', art: txt(z.art).length <= 36 ? txt(z.art) : '', wert: stand(z.wert, art) }; // länger passt nicht in die Spalte → von Hand
    });
  }
  function besitzVoll(a, art, tag) { var l = besitzZeilen(a, art, tag); return l.length > 0 && l.length <= BESITZLISTE[art][0] && l.every(function (z) { return z.p && z.wert && (z.art || !BESITZLISTE[art][2]); }); }
  function baujahr(v, tag) { var t = txt(v); return /^(19|20)\d\d$/.test(t) && (!tag || t <= String(tag).slice(0, 4)) ? t : ''; }
  function kmStand(v) { var t = txt(v).replace(/\s*km$/i, ''); return /^(\d{1,7}|[1-9]\d{0,2}(\.\d{3})+)$/.test(t) ? t.replace(/\./g, '').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''; }
  // Weg zur Arbeit: { wo: gleich | anders, str, nr, plz, ort, km, tage, wie: [kfz, oeffis, sonst], sonst, zuschuss }
  function fahrt(p) {
    var f = ekLage(p) !== 'gleich' ? {} : p.fahrt || {}, o = { str: '', nr: '', plz: '', ort: '' }, km = txt(f.km).replace(/\s*km$/i, '').replace('.', ','), wie = (Array.isArray(f.wie) ? f.wie : []).filter(function (x) { return /^(kfz|oeffis|sonst)$/.test(x); });
    if (f.wo === 'gleich') o = { str: txt(p.agStr), nr: txt(p.agNr), plz: plz(p.agPlz), ort: txt(p.agOrt) }; else if (f.wo === 'anders') o = { str: txt(f.str), nr: txt(f.nr), plz: plz(f.plz), ort: txt(f.ort) };
    o.km = /^\d{1,3}(,\d)?$/.test(km) && parseFloat(km.replace(',', '.')) > 0 ? km : ''; o.tage = /^[1-7]$/.test(txt(f.tage)) ? txt(f.tage) : ''; o.wie = wie; o.sonst = wie.indexOf('sonst') >= 0 ? txt(f.sonst) : ''; o.zuschuss = f.zuschuss === 'ja' || f.zuschuss === 'nein' ? f.zuschuss : '';
    o.voll = !!(o.str && o.plz && o.ort && o.km && o.tage && o.zuschuss && wie.length && (wie.indexOf('sonst') < 0 || o.sonst)); return o;
  }
  var VERSICHERUNG = { kfz: 'chbxVersicherungKfz', gesetzlich: 'chbxVersicherungGesetzlich', altersvorsorge: 'chbxVersicherungAltersvorsorge', kinder: 'chbxVersicherungPrivat' };
  function versichert(p) { return ekLage(p) === 'gleich' && Array.isArray(p.versicherungen) ? p.versicherungen : []; }
  // ---------- Werte von außerhalb der Akte (Check, Bescheid): für wen, welche Wohnung und welchen Monat gelten sie? ----------
  // Fehlerart „Vorschlag überlebt den Wechsel“ (Prüfer-Fund 28.12.2026, ernst: Nach „andere Person“ stand der Lohn der früheren Person als „Übernehmen“ da, nach „andere Wohnung“ die alte Miete). Test [quelle-gilt]
  // Zwei Dinge, streng getrennt (Nachprüfung 28.12.2026):
  //  A) ANBIETEN eines Werts, der etwas ausfüllt (quelleGilt): nur mit Nachweis. Abschaltbar: FragenBekannt.SCHALTER.ausCheck.
  //  B) HINWEISEN, dass im Check etwas steht, das hier fehlt (faktenOffen, hält „Weiter“ an, füllt nichts aus): immer, bis die Person antwortet
  // A) Angeboten wird nur, was nachweislich zu diesem Menschen und dieser Wohnung gehört. Kein Nachweis = kein Angebot.
  // a.quelleFuer = { v: 2, w: { Name: { w: Prüfzahl des Werts, id, f: wer() der Person, o: wohnort(), m: Monat } oder { w, x: true } = gilt nicht } }. Ein Nachweis entsteht nur
  // (1) wenn die Akte gerade aus diesem Check angelegt wurde (neu, ausCheck), (2) wenn im Check oder Bescheid ausdrücklich etwas anderes eingetragen wurde (andere Prüfzahl oder ein Wert, den es beim letzten Mal noch nicht gab) und keine Frage zum Wechsel offen ist,
  // (3) aus dem Nachweis der Gegenseite nach einer Weitergabe (a.quelleNachweis, src/akte-auszug.js). Zeichnen, Laden oder die Antwort auf eine andere Frage machen aus „gilt nicht“ nie wieder „gilt“.
  // xo: gehört zu einer anderen Wohnung oder unklar zu welcher. Alte Akte oder altes Format: alles „gilt nicht“, bis neu eingetragen wird
  function quelleNorm(v) {
    if (Array.isArray(v)) return v.map(quelleNorm); if (v == null) return ''; var s = String(v).trim(); if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '');
    return /^\d+([.,]\d+)?$/.test(s) ? String(Math.round(+s.replace(',', '.') * 100) / 100) : s; // „1010“, 1010 und „1.010,00“ sind derselbe Betrag
  }
  function quelleWert(v) { var s = JSON.stringify(quelleNorm(v)), h = 5381; for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function quelleOrt(alt, neu) { if (!alt || alt.ohne || neu.ohne) return neu; var o = {}; ['str', 'nr', 'plz', 'ort'].forEach(function (k) { o[k] = neu[k] || alt[k] || ''; }); return o; } // gerade geleerter Teil: der alte bleibt gemerkt
  var QUELLE_ORT = /^(miete|heiz|plz|brief)$/;
  // werte: { Name: [Kartennummer, Wert] }, leerer Wert = ''. offen: Kennungen der Karten, bei denen die Frage nach der Person offen ist
  function quelleMerken(a, werte, tag, offen) {
    var q = a.quelleFuer, n0 = a.quelleNachweis, nach = null, erst = false; if (!q || q.v !== 2) { erst = true; q = a.quelleFuer = { v: 2, w: {} }; if (n0 && n0.v === 1) nach = n0; } delete a.quelleNachweis;
    var pp = a.personen || [], ort = wohnort(a), umzug = umzugOffen(a), neu = !!q.neu, jetzt = String(tag || '').slice(0, 7); delete q.neu;
    Object.keys(werte).forEach(function (n) {
      var p = pp[werte[n][0]], leer = quelleNorm(werte[n][1]) === '', w = quelleWert(werte[n][1]), z = q.w[n], frage = !p || !p.id || (offen || []).indexOf(p.id) >= 0, amOrt = QUELLE_ORT.test(n), n1 = nach && nach[n];
      var gilt = function (m) { q.w[n] = { w: w, id: p.id, f: wer(p), o: ort, m: m }; if (umzug) q.w[n].xo = true; }, nicht = function () { q.w[n] = { w: w, x: true }; };
      if (!z && !p && !erst && !neu) return; // im Check kam eine Person dazu, hier gibt es ihre Karte noch nicht: Der Wert gilt für sie, sobald sie da ist
      if (!z) { if (frage || (umzug && amOrt) || (erst && !n1)) nicht(); else gilt(typeof n1 === 'string' ? n1 : jetzt); return; }
      if (z.w !== w) { if (leer) return; if (frage) nicht(); else gilt(jetzt); return; } // geleert: Das Wissen über den letzten Wert bleibt, sonst gälte er beim zweiten Mal als neu
      if (z.x) return; if (z.id === (p || {}).id && passung(z.f, p) === 'gleich' && wer(p)[0].trim()) z.f = wer(p); if (!umzug && !z.xo && !andererOrt(z.o, ort)) z.o = quelleOrt(z.o, ort);
    });
  }
  function quelleGilt(a, n, i, wert) {
    var p = (a.personen || [])[i], q = a.quelleFuer, z = q && q.v === 2 ? q.w[n] : null; if (!p || !z || z.x || !z.id || z.id !== p.id || z.w !== quelleWert(wert)) return false;
    if (passung(z.f, p) !== 'gleich' || (String(z.f[0] || '').trim() && !wer(p)[0].trim())) return false; return !QUELLE_ORT.test(n) || (!z.xo && !umzugOffen(a) && !andererOrt(z.o, wohnort(a)));
  }
  // Einkommen ändert sich: Aus welchem Monat ist die Angabe? Ab dem nächsten Monat wird nachgefragt
  function quelleMonat(a, n) { var q = a.quelleFuer; return ((q && q.v === 2 && q.w[n]) || {}).m || ''; }
  // Antwort auf „andere Wohnung?“, egal wo gefragt (hier oder src/fragen/verzeichnis.js umzug)
  function quelleUmzug(a, andere) { var q = a.quelleFuer; if (!q || q.v !== 2) return; Object.keys(q.w).forEach(function (n) { var z = q.w[n]; if (z.x) return; if (andere) z.xo = true; else if (!z.xo) z.o = wohnort(a); }); }
  function wohnungNeu(a, andere, tag) {
    quelleUmzug(a, andere);
    a.wohnungFuer = wohnort(a); if (!andere) { nurOrtNeu(a, tag); return a; } var alt = {}; WOHNKOSTEN.forEach(function (k) { if (!leerWert(a[k])) alt[k] = a[k]; }); a.wohnungPruefen = { alt: alt }; delete a.flaeche; delete a.heizart; delete a.mieteDirekt; delete a.vermieter; if (a.gesehen) delete a.gesehen.wohnen;
    ['wohnungStimmt', 'haushaltStimmt', 'zinsen', 'nebenkostenEigentum', 'heizkostenEigentum'].forEach(function (k) { if (a.wba) delete a.wba[k]; }); return a;
  }
  // Nur anders geschrieben: Die Bestätigung der Seite gilt weiter, wenn sich außer der Schreibweise nichts geändert hat
  function nurOrtNeu(a, tag) { var alt = (a.gesehen || {}).wohnen, neu = grundlage(a, 'wohnen', tag), ohne = function (t) { try { return JSON.stringify(JSON.parse(t)[0]); } catch (e) { return ''; } }; if (alt && ohne(alt) === ohne(neu)) a.gesehen.wohnen = neu; }
  function wohnungBestaetigt(a) { if (umzugOffen(a)) return a; delete a.wohnungPruefen; if (!a.wohnungFuer) a.wohnungFuer = wohnort(a); return a; }
  // Akte mit Miete, aber ohne Merker (vor dem 25.12.2026 oder in einem anderen Antrag eingegeben): Für welche Anschrift sie gilt, weiß niemand → einmal bestätigen lassen
  function wohnungOhneMerker(a) { if (!a.wohnungFuer && !a.wohnungPruefen && hatWohnkosten(a) && !umzugOffen(a)) a.wohnungPruefen = { ohneMerker: true }; return a; }
  // Die ersten Wohnkosten überhaupt gibt die Person gerade selbst ein: Sie gelten für die jetzige Anschrift, nichts zu bestätigen (Laientest 30.12.2026, Test [wohnkosten-erste])
  function wohnungErste(a, tun) { var erste = !a.wohnungFuer && !a.wohnungPruefen && !hatWohnkosten(a); tun(); if (erste) wohnungMerken(a); }
  // Wozu gehören die gezeigten Angaben? 'bisher' = noch alle von der alten Wohnung, 'teils' = schon etwas neu eingetragen (auch in einem anderen Antrag), 'unklar' = ohne Merker, '' = nichts zu bestätigen
  function wohnungAngaben(a) { var p = a.wohnungPruefen; return !p ? '' : p.alt ? (Object.keys(p.alt).some(function (k) { return !leerWert(a[k]) && a[k] !== p.alt[k]; }) ? 'teils' : 'bisher') : 'unklar'; }

  // Was noch fehlt: [{ id, seite, person? }] in fester Reihenfolge. Nichts, was für den Haushalt nicht gilt
  // privat (freiwillig): Konto und Nummern, nur für den Abgleich „IBAN eingetragen, aber kein Konto“
  // Anderer Vorname auf derselben Karte (src/akte-anlagen.js haupt…): erst fragen, bis dahin nichts vom alten Menschen eintragen
  function anlagen() { return typeof AkteAnlagen !== 'undefined' ? AkteAnlagen : typeof require === 'function' ? require('./akte-anlagen.js') : null; }
  function fehlende(a, tag, privat) {
    var aus = anlagen() ? anlagen().hauptOffene(a) : [], personen = a.personen || [];
    var pr = function (p, i, seite, liste) { liste.forEach(function (x) { if (!FORM[x[1]](p[x[0]])) aus.push({ id: x[0], seite: seite, person: i }); }); };
    personen.forEach(function (p, i) {
      pr(p, i, 'person', NAME.slice(0, 2)); if ((p.rolle !== 'andere' || txt(p.geb)) && !datumLage(p.geb, 'vor', tag)) aus.push({ id: 'geb', seite: 'person', person: i });
      if (!i && jnVon(p.jn, 'keinWohnsitz') !== 'ja') pr(p, i, 'person', ANSCHRIFT);
      var b = blatt(p, i, tag);
      if (b === null && datum(p.geb)) { if (FAM.indexOf(p.familienstand) < 0) aus.push({ id: 'familienstand', seite: 'familie', person: i }); if (!BEZIEHUNG[p.beziehung]) aus.push({ id: 'beziehung', seite: 'familie', person: i }); }
      if (!b) return;
      pr(p, i, 'person', HERKUNFT);
      if (b !== 'KI' && FAM.indexOf(p.familienstand) < 0) aus.push({ id: 'familienstand', seite: 'familie', person: i });
      if (b !== 'KI' && ENDE.test(p.familienstand) && !seit(p, tag)) aus.push({ id: 'getrenntSeit', seite: 'familie', person: i });
      if (p.rolle === 'kind' && !BEZIEHUNG[p.beziehung]) aus.push({ id: 'beziehung', seite: 'familie', person: i });
      jnFragen(p, b, tag).forEach(function (q) { if (!jnVon(p.jn, q[0])) aus.push({ id: q[0], seite: q[1], person: i }); });
      if (!txt(p.kasse)) aus.push({ id: 'kasse', seite: 'kasse', person: i });
      if (b === 'KI') return;
      if (p.arbeit !== 'ja' && p.arbeit !== 'nein') aus.push({ id: 'arbeit', seite: 'arbeit', person: i });
      if (p.arbeit === 'ja') { pr(p, i, 'arbeit', ARBEIT); if (p.lohnMonat !== 'laufend' && p.lohnMonat !== 'folge') aus.push({ id: 'lohnMonat', seite: 'arbeit', person: i }); }
      EKJN.forEach(function (q) { if ((!q[3] || q[3](p)) && !jnVon(p.jn, q[0])) aus.push({ id: q[0], seite: 'arbeit', person: i }); });
      if (!einnahmen(p).length) aus.push({ id: 'einnahmen', seite: 'einnahmen', person: i });
    });
    kindergeldFragen(a, tag).forEach(function (i) { if (KINDERGELD.indexOf(personen[i].kindergeld) < 0 && !bekommtKindergeld(a)) aus.push({ id: 'kindergeld', seite: 'einnahmen', person: i }); });
    var umzug = umzugOffen(a); if (umzug || a.wohnungPruefen) aus.push({ id: umzug ? 'umgezogen' : 'wohnungPruefen', seite: 'wohnen', grund: 'umzug' });
    FRAGEN.forEach(function (f) { if (umzug && WOHNUNG.indexOf(f.id) >= 0) return; if (gilt(f, a) && !f.frei && !wert(f, a, tag)) aus.push({ id: f.id, seite: f.seite }); });
    VMJN.forEach(function (q) { if (!jnVon(a.vermoegen, q[0])) aus.push({ id: q[0], seite: 'vermoegen' }); });
    if (jnVon(a.vermoegen, 'auto') === 'ja' && (!(a.autos || []).length || a.autos.some(function (x) { return !txt(x.wem) || !txt(x.modell) || !betrag(x.wert); }))) aus.push({ id: 'autos', seite: 'vermoegen' });
    return aus.concat(widersprueche(a, tag, privat));
  }
  // Antworten, die nicht zusammenpassen (dieselbe Tatsache steht in mehreren Vordrucken): [{ id, seite, person?, grund: 'widerspruch' }]
  function widersprueche(a, tag, privat) {
    var aus = [], w = function (id, seite, i) { aus.push(i == null ? { id: id, seite: seite, grund: 'widerspruch' } : { id: id, seite: seite, person: i, grund: 'widerspruch' }); }, selbst = false;
    (a.personen || []).forEach(function (p, i) {
      var b = blatt(p, i, tag); if (!b) return;
      if (jnVon(p.jn, 'gesetzlich') === 'nein' && jnVon(p.jn, 'nichtPflicht') === 'nein') w('nichtPflicht', 'kasse', i); // HA 76/78
      if (b === 'KI') return;
      if (p.arbeit === 'ja' && jnVon(p.jn, 'angestellt5Jahre') === 'nein') w('angestellt5Jahre', 'frueher', i); // EK 8, HA 59
      if (jnVon(p.jn, 'selbstJetzt') === 'ja' && jnVon(p.jn, 'selbst5Jahre') === 'nein') w('selbst5Jahre', 'frueher', i); // EK 21, HA 67
      if (jnVon(p.jn, 'selbstJetzt') === 'ja' || jnVon(p.jn, 'selbst5Jahre') === 'ja') selbst = true;
    });
    if (jnVon(((a.personen || [])[0] || {}).jn, 'alleinerziehend') === 'ja' && (a.personen || []).some(function (p) { return p.rolle === 'partner'; })) w('alleinerziehend', 'lage', 0); // HA 35
    if (selbst && jnVon(a.vermoegen, 'selbstImHaushalt') === 'nein') w('selbstImHaushalt', 'vermoegen'); // VM 26
    if ((a.wohnen === 'eigentum' && jnVon(a.vermoegen, 'eigenheim') === 'nein') || (a.wohnen === 'miete' && jnVon(a.vermoegen, 'eigenheim') === 'ja')) w('eigenheim', 'vermoegen'); // KDU 19, VM 5
    (a.personen || []).forEach(function (p, i) { if (elternteilWoanders(a, p, i, tag) && jnVon(p.jn, 'elternteilAussen') === 'nein') w('elternteilAussen', 'lage', i); }); // HA 35, KI/WEP Elternteil außerhalb → Anlage UH3
    var er = erwachseneVon(a, tag), kg = kindergeldFragen(a, tag).map(function (i) { return a.personen[i].kindergeld; });
    if (kg.indexOf('ja') >= 0 && !bekommtKindergeld(a) && er.every(function (p) { return einnahmen(p).length; })) w('Kindergeld', 'einnahmen'); // Kind bekommt es, aber niemand ist angetippt
    if (kg.indexOf('beantragt') >= 0 && er.length && er.every(function (p) { return jnVon(p.jn, 'andereLeistung') === 'nein'; })) w('andereLeistung', 'lage', 0);
    if (eigenesKonto(a, privat) && jnVon(a.vermoegen, 'konto') === 'nein') w('konto', 'vermoegen'); // HA Konto, VM Konto
    faktenOffen(a, tag).filter(function (f) { return f.beantwortet; }).forEach(function (f) { aus.push({ id: f.id, seite: f.seite, grund: 'widerspruch', fakt: f.fakt }); });
    ausAnderen(a, tag).filter(function (f) { return f.beantwortet; }).forEach(function (f) { if (!aus.some(function (x) { return x.id === f.id && x.person === undefined; })) aus.push({ id: f.id, seite: f.seite, grund: 'widerspruch', fakt: f.bekannt.key, bekannt: f.bekannt }); });
    return aus;
  }
  // Leistung, die in einem anderen Antrag steht und hier bei niemandem (src/leistungen-bekannt.js)
  function ausAnderen(a, tag) { var L = typeof LeistungenBekannt !== 'undefined' ? LeistungenBekannt : typeof require === 'function' ? require('./leistungen-bekannt.js') : null; return L ? L.hauptantrag(a, tag, { blatt: blatt, jnFragen: jnFragen, einnahmen: einnahmen, kindergeldFragen: kindergeldFragen }) : []; }
  // Kindergeld (Entscheidung 25.12.2026): Kind unter 25 im Haushalt und nichts dazu im Check → ausdrücklich fragen, je Kind; „Weiter“ beantwortet es nie.
  // Vordruck: EK Nr. 23 (Kreuz bei der Person, die es bekommt); beantragt → HA/WEP „andere Leistungen“; unklar oder offen → weder „Kindergeld“ noch „Keine“ ankreuzen
  var KINDERGELD = ['ja', 'aussen', 'nein', 'beantragt', 'unklar']; // aussen: jemand außerhalb des Haushalts bekommt es (getrennte Eltern) → im Vordruck wie „nein“
  function erwachseneVon(a, tag) { return (a.personen || []).filter(function (p, i) { return /^(HA|WEP)$/.test(blatt(p, i, tag) || ''); }); }
  function elternVon(a, tag) { return erwachseneVon(a, tag).filter(function (p) { return p.rolle !== 'kind'; }); }
  function bekommtKindergeld(a) { return (a.personen || []).some(function (p) { return einnahmen(p).indexOf('Kindergeld') >= 0; }); }
  function kindergeldFragen(a, tag) {
    if (((a.checkStand || {}).fakten || []).indexOf('ein|Kindergeld|0|ja') >= 0) return [];
    return (a.personen || []).map(function (p, i) { return i; }).filter(function (i) { return i && a.personen[i].rolle === 'kind' && unter(25)(a.personen[i], tag); });
  }
  function kindergeldAntwort(a, i, v, tag) {
    var er = elternVon(a, tag), ein = er.length === 1 ? er[0] : null; a.personen[i].kindergeld = v;
    var ja = kindergeldFragen(a, tag).some(function (k) { return a.personen[k].kindergeld === 'ja'; });
    if (ja && ein && !bekommtKindergeld(a)) { ein.einnahmen = einnahmen(ein).filter(function (x) { return x !== 'Keine'; }).concat('Kindergeld'); a.kindergeldAuto = ein.id; } // nur eine Person kommt in Frage
    if (!ja) autoWeg(a);
    if (v === 'beantragt' && ein && jnVon(ein.jn, 'andereLeistung') !== 'ja') { ein.jn = ein.jn || {}; a.leistungAuto = { id: ein.id, vorher: jnVon(ein.jn, 'andereLeistung') }; ein.jn.andereLeistung = 'ja'; if (a.gesehen) delete a.gesehen.lage; } // dieselbe Tatsache; die Seite wird noch einmal gezeigt
    leistungWeg(a);
  }
  // „Andere Leistung beantragt“ hat SoLo wegen des Kindergelds gesetzt: Ist bei keinem Kind mehr „beantragt“, kommt zurück, was vorher dastand (nichts = offen), und die Seite wird noch einmal gezeigt.
  // Sagt die Person selbst „nein“, bleibt das
  function leistungWeg(a) {
    var m = a.leistungAuto; if (!m || (a.personen || []).some(function (p) { return p.rolle === 'kind' && p.kindergeld === 'beantragt'; })) return; delete a.leistungAuto;
    var p = (a.personen || []).filter(function (x) { return x.id === m.id; })[0]; if (!p || jnVon(p.jn, 'andereLeistung') !== 'ja') return; if (m.vorher) p.jn.andereLeistung = m.vorher; else delete p.jn.andereLeistung; if (a.gesehen) delete a.gesehen.lage;
  }
  // Von SoLo gesetztes Kreuz zurücknehmen, wenn kein Kind mit „Ja“ mehr da ist; selbst Angetipptes bleibt
  function autoWeg(a) { (a.personen || []).forEach(function (p) { if (a.kindergeldAuto && p.id === a.kindergeldAuto) p.einnahmen = einnahmen(p).filter(function (x) { return x !== 'Kindergeld'; }); }); delete a.kindergeldAuto; }
  function kindergeldOffen(a, tag) { return !bekommtKindergeld(a) && kindergeldFragen(a, tag).some(function (i) { return !/^(nein|aussen|beantragt)$/.test(a.personen[i].kindergeld || ''); }); }
  // Der andere Elternteil lebt sicher nicht im Haushalt: eigenes Kind und alleinerziehend, Kind nur der Partnerin/des Partners, oder das Kind lebt abwechselnd
  // beim anderen Elternteil. Ausnahme: gestorben (eigene Antwort elternteilTot)
  function elternteilWoanders(a, p, i, tag) {
    if (!i || p.rolle !== 'kind' || p.elternteilTot === 'ja' || !blatt(p, i, tag) || !unter(25)(p, tag)) return false;
    return p.beziehung === 'partnerkind' || jnVon(p.jn, 'wechselmodell') === 'ja' || (p.beziehung === 'leiblich' && jnVon((a.personen[0] || {}).jn, 'alleinerziehend') === 'ja' && !a.personen.some(function (x) { return x.rolle === 'partner'; }));
  }
  // Gültige IBAN, die der antragstellenden Person gehört (Inhaber leer oder derselbe Name)
  function eigenesKonto(a, privat) { var ich = (a.personen || [])[0] || {}, inh = txt((privat || {}).inhaber).toLowerCase(); return passung((privat || {}).fuer, ich) === 'gleich' && !!iban((privat || {}).iban) && (!inh || inh === (txt(ich.vor) + ' ' + txt(ich.nach)).toLowerCase()); }

  // ---------- Bekannt aus dem Check (Prüfer-Funde E2, M1 25.12.2026) ----------
  // Fehlerart „Weiter macht aus Bekanntem ein Nein“: Was im Check steht, wird als Fakt gemerkt. Sagt die Akte überall das Gegenteil, ist das ein Widerspruch,
  // bis jemand angetippt wird oder die Person ausdrücklich „Stimmt nicht mehr“ sagt (dochNicht). Fakt: 'art|id|wer|soll'; wer: 1 = antragstellende Person,
  // 2 = Partner, K = ein Kind (J unter 18, G ab 18), E = eine erwachsene Person, 0 = jemand im Haushalt. Nur Tatsachen, die im Check und im Vordruck dasselbe meinen; nie Beträge.
  var GELDVERMOEGEN = ['bargeld', 'konto', 'sparen', 'wertpapiere', 'bausparen', 'altersvorsorge', 'versicherung', 'sonstigesVermoegen'];
  function mehrAls0(v) { return Number(String(v == null ? '' : v).replace(',', '.')) > 0; }
  // werte (freiwillig): { Angabe: Prüfzahl dessen, was im Check dazu eingetragen ist }, für „Stimmt nicht mehr“ (faktLage)
  function faktenAus(s, werte) {
    var l = [], roh = {}, b = s.bezug || {}, dazu = function (art, id, wer, soll, wert) { var f = [art, id, wer, soll || 'ja'].join('|'); if (l.indexOf(f) < 0) l.push(f); (roh[f] = roh[f] || []).push(wert === undefined ? '' : wert); if (werte) werte[f] = quelleWert(roh[f]); };
    var eink = function (art, wer, geld, betrag) {
      if (art === 'asylblg') dazu('jn', 'asylblg', wer); if (!geld) return;
      if (art === 'lohn') dazu('arbeit', 'arbeit', wer, '', betrag); if (art === 'selbst') dazu('jn', 'selbstJetzt', wer, '', betrag);
      var kz = { rente: 'Renten', alg: 'Arbeitslosengeld', kg: 'Krankengeld', eg: 'Elterngeld', unt: 'Unterhalt' }[art]; if (kz) dazu('ein', kz, wer, '', betrag);
    };
    (Array.isArray(s.einkommen) ? s.einkommen : []).forEach(function (e) { if (e) eink(e.art, Number(e.p) === 2 ? 2 : 1, mehrAls0(e.b) || mehrAls0(e.n), [e.b, e.n]); });
    if (b.kindergeld) dazu('ein', 'Kindergeld', 0); if (b.wohngeld) dazu('ein', 'Wohngeld', 0); if (b.kiz) dazu('ein', 'Kinderzuschlag', 0); if (b.sozialamt) dazu('ein', 'Sozialhilfe', 0);
    if (b.grundsicherungsgeld || b.sozialamt) dazu('jn', 'bezug3Jahre', 0);
    if (mehrAls0(s.unterhalt)) dazu('ein', 'Unterhalt', 'K', '', s.unterhalt); if (mehrAls0(s.waisen)) dazu('ein', 'Renten', 'K', '', s.waisen); // im Check ausdrücklich „der Kinder“
    if (mehrAls0(s.uzBetrag)) dazu('jn', 'zahltUnterhalt', 1, '', s.uzBetrag);
    if (s.schwanger) dazu('jn', 'schwanger', 0); if (s.ernaehrung) dazu('jn', 'ernaehrung', 0); var bh = s.bhPerson === 'minder' ? 'J' : s.bhPerson === 'erwVor25' ? 'G' : s.bhPerson === 'erwNach25' ? 'E' : 0;
    if (s.bhPerson || (s.gdb && s.gdb !== 'antrag')) dazu('jn', 'behinderung', bh); if (s.mzG) dazu('jn', 'merkzeichenG', bh);
    if (s.emStd === 'unter3') dazu('jn', 'erwerbsfaehig', 'E', 'nein'); if (s.ausbildung) dazu('jn', 'schueler', s.ausbildung === 'ich' ? 1 : 'K');
    if (mehrAls0(s.autoWert)) dazu('vm', 'auto', 0, '', s.autoWert); if (mehrAls0(s.vermoegen)) dazu('vm', 'geld', 0, '', s.vermoegen);
    return l;
  }
  // Für welche Personen wird der Fakt überhaupt gefragt, und was steht in der Akte?
  // li = Personen, bei denen die Antwort im Vordruck steht; andere = gemeint sein könnte auch jemand, den der Vordruck dazu nicht fragt (z. B. Kind unter 15).
  // Dann erzwingt SoLo nie eine Antwort bei der falschen Person: „Gemeint ist …“ löst den Fakt (Prüfer-Funde N2, N3, 25.12.2026)
  function gemeint(p, i, wer, id, tag) {
    var x = alter(p.geb, tag); if (id === 'schwanger' && x !== null && x < 12) return false;
    return wer === '1' ? !i : wer === '2' ? p.rolle === 'partner' : /^[KJG]$/.test(wer) ? p.rolle === 'kind' && (x === null || wer === 'K' || (x < 18) === (wer === 'J')) : wer === 'E' ? !(p.rolle === 'kind' && x !== null && x < 18) : true;
  }
  function faktStand(a, fakt, tag) {
    var t = fakt.split('|'), art = t[0], id = t[1], wer = t[2], soll = t[3], pp = a.personen || [], q = JN.filter(function (x) { return x[0] === id; })[0], e = EKJN.filter(function (x) { return x[0] === id; })[0];
    if (art === 'vm') { var v = a.vermoegen || {}, l = id === 'geld' ? GELDVERMOEGEN : [id]; return { fakt: fakt, art: art, id: id === 'geld' ? 'konto' : id, was: id, seite: 'vermoegen', ok: l.some(function (x) { return jnVon(v, x) === 'ja'; }), beantwortet: l.every(function (x) { return jnVon(v, x) === 'nein'; }), wer: [], andere: [] }; }
    var alle = pp.map(function (p, i) { return i; }), bl = pp.map(function (p, i) { return blatt(p, i, tag); }), kandidaten = alle.filter(function (i) { return pp[i].rolle !== 'andere' && gemeint(pp[i], i, wer, id, tag); });
    var li = kandidaten.filter(function (i) { return bl[i] && (art === 'jn' && q ? jnFragen(pp[i], bl[i], tag).indexOf(q) >= 0 : bl[i] !== 'KI' && (art !== 'jn' || (!!e && (!e[3] || e[3](pp[i]))))); });
    var andere = wer === '0' && art === 'ein' ? [] : kandidaten.filter(function (i) { return li.indexOf(i) < 0; });
    // Geld eines Kindes: ab 15 eigene Anlage EK, darunter in der Anlage der Eltern (EK Nr. 23)
    if (art === 'ein' && wer === 'K' && kandidaten.some(function (i) { return bl[i] === 'KI'; })) { li = alle.filter(function (i) { return pp[i].rolle !== 'kind' && /^(HA|WEP)$/.test(bl[i] || ''); }).concat(li); andere = andere.filter(function (i) { return bl[i] !== 'KI'; }); }
    // Kinder unter und ab 15: „Renten“ beim Elternteil kann die eigene Rente sein → zählt erst nach der Antwort „Für welches Kind?“ (fuerKind)
    var gemischt = art === 'ein' && wer === 'K' && !(a.fuerKind || {})[fakt] && li.some(function (i) { return pp[i].rolle === 'kind'; });
    var ist = function (i) { var p = pp[i]; if (gemischt && p.rolle !== 'kind' && einnahmen(p).length) return 'nein'; return art === 'jn' ? jnVon(p.jn, id) : art === 'arbeit' ? (p.arbeit === 'ja' || p.arbeit === 'nein' ? p.arbeit : '') : einnahmen(p).indexOf(id) >= 0 ? 'ja' : einnahmen(p).length ? 'nein' : ''; };
    return { fakt: fakt, art: art, id: id, was: id, kind: /^[KJG]$/.test(wer), kinder: wer === 'K' ? kandidaten : [], seite: art === 'ein' ? 'einnahmen' : art === 'arbeit' || (!q && e) ? 'arbeit' : q[1] === 'person' ? 'adresse' : q[1], wer: li, andere: andere,
      ok: !li.length || (fakt === 'ein|Kindergeld|0|ja' && pp.some(function (p) { return p.rolle === 'kind' && p.kindergeld === 'aussen'; })) || li.some(function (i) { return ist(i) === soll; }), beantwortet: li.length > 0 && li.every(function (i) { return !!ist(i) && ist(i) !== soll; }) };
  }
  // „Für welches Kind?“ beantwortet: ab 15 beim Kind, darunter beim einzigen Elternteil; bei zwei Elternteilen tippt die Person an, wer es bekommt
  function kindGeld(a, fakt, i, tag) {
    var id = fakt.split('|')[1], b = blatt(a.personen[i], i, tag), er = a.personen.filter(function (p, k) { return p.rolle !== 'kind' && /^(HA|WEP)$/.test(blatt(p, k, tag) || ''); });
    if (b === 'KI') (a.fuerKind = a.fuerKind || {})[fakt] = true;
    var o = b === 'WEP' ? a.personen[i] : b === 'KI' && er.length === 1 ? er[0] : null; if (!o) return false;
    o.einnahmen = einnahmen(o).filter(function (x) { return x !== 'Keine' && x !== id; }).concat(id); return true;
  }
  // „Im Check steht …“ kommt immer, wenn hier etwas fehlt, auch nach einem Wechsel von Person oder Wohnung (Nachprüfung 28.12.2026: Jede Ausnahme verschwieg irgendwann Geld, und „Weiter“ speicherte still „Keine“).
  // Beantwortet ist es erst mit „Stimmt nicht mehr“, und das gilt nur für genau diesen Stand: dieselben Menschen auf den Karten und derselbe Betrag im Check. Im Zweifel wird noch einmal gefragt. Test [quelle-gilt]
  // a.dochNicht[Angabe] = Prüfzahl dieses Stands. Bleibt auf diesem Gerät: Die andere Seite fragt neu
  // s (freiwillig): der Check von jetzt, sonst der Stand beim letzten Öffnen
  function faktLage(a, f, s) { var fw = {}; if (s) faktenAus(s, fw); else fw = (a.checkStand || {}).faktWert || {}; var w = f.split('|')[2], pp = a.personen || [], l = w === '1' ? pp.slice(0, 1) : w === '2' ? pp.filter(function (p) { return p.rolle === 'partner'; }) : pp; return quelleWert([fw[f] || ''].concat(l.map(function (p) { return [p.id || ''].concat(wer(p)).join('|'); }))); }
  function nichtMehr(a, f, s) { return !!(a.dochNicht || {})[f] && a.dochNicht[f] === faktLage(a, f, s); }
  function faktenOffen(a, tag) { return ((a.checkStand || {}).fakten || []).filter(function (f) { return !nichtMehr(a, f); }).map(function (f) { return faktStand(a, f, tag); }).filter(function (x) { return !x.ok; }); }
  function stimmtNicht(a, fakt) { (a.dochNicht = a.dochNicht || {})[fakt] = faktLage(a, fakt); }
  // Nur beim ersten Öffnen und nur, wenn klar ist, wer gemeint ist; sonst fragt die Seite nach (faktenOffen)
  function faktenEintragen(a, l) {
    var pp = a.personen, zwei = pp.filter(function (p) { return p.rolle === 'partner'; })[0];
    l.forEach(function (f) {
      var t = f.split('|'), id = t[1], wer = t[2], o = wer === '2' ? zwei : wer === '1' ? pp[0] : !/^[KJG]$/.test(wer) && !zwei && (t[0] === 'ein' || id === 'bezug3Jahre' || pp.length === 1) ? pp[0] : null;
      if (t[0] === 'vm' || !o) return; // Auto und Vermögen: nur nachfragen (Wert und Art stehen im Check nur ungefähr)
      o.jn = o.jn || {};
      if (t[0] === 'arbeit') setze(o, 'arbeit', 'ja'); else if (t[0] === 'jn') setze(o.jn, id, t[3]);
      else { o.einnahmen = (o.einnahmen || []).filter(function (x) { return x !== 'Keine'; }); if (o.einnahmen.indexOf(id) < 0) o.einnahmen.push(id); }
    });
  }
  function eckwerte(s, p) {
    var fw = {}, fl = faktenAus(s, fw); return { erwachsene: s.adults === 2 ? 2 : 1, kinder: Math.min(12, Math.max(0, s.kids | 0) + Math.max(0, s.young | 0)), andere: !!s.hhAndere && s.hhAndere !== 'nein', wohnen: s.wohnart === 'eigentum' ? 'eigentum' : mehrAls0(s.miete) ? 'miete' : '',
      warmwasser: !!s.warmwasser, name: txt(p.name), geb: datum(p.geb), anschrift: [txt(p.strasse), txt(p.ort)].filter(Boolean).join(', '), fakten: fl, faktWert: fw };
  }
  // Stimmt die Akte (noch) mit dem Eckwert überein? Schreibweise zählt nicht
  function eckOk(a, k, tag) {
    var c = a.checkStand || {}, pp = a.personen || [], ich = pp[0] || {}, g = function (x) { return txt(x).toLowerCase().replace(/str(aße|asse|\.)/g, 'str').replace(/[\s,.]+/g, ''); };
    if (k === 'erwachsene') return 1 + pp.filter(function (p) { return p.rolle === 'partner'; }).length === c.erwachsene;
    if (k === 'kinder') return pp.filter(function (p) { return p.rolle === 'kind'; }).length === c.kinder;
    if (k === 'andere') return !c.andere || +zahl(a.personenWohnung) > pp.length || pp.some(function (p) { return p.rolle === 'andere'; });
    if (k === 'wohnen') return !c.wohnen || !a.wohnen || a.wohnen === c.wohnen;
    if (k === 'warmwasser') return !c.warmwasser || !a.warmwasser || a.warmwasser === 'dezentral';
    if (k === 'name') return !c.name || !txt(ich.vor) || !txt(ich.nach) || g(c.name) === g(ich.vor + ' ' + ich.nach) || g(c.name) === g(ich.nach + ' ' + ich.vor);
    if (k === 'geb') return !c.geb || !txt(ich.geb) || datum(ich.geb) === c.geb;
    if (k === 'anschrift') return !c.anschrift || !(ich.str || ich.ort) || g(c.anschrift) === g([ich.str, ich.nr, ich.plz, ich.ort].map(txt).join(' '));
    if (/^weg:/.test(k)) { var x = faktStand(a, k.slice(4), tag); return !x.ok || (!x.wer.length && x.art !== 'vm'); } // im Check gestrichen, in der Akte noch „ja“
    return true;
  }
  // Der Check nennt mehr Erwachsene oder Kinder, als hier Karten sind (28.12.2026: Wer die Partnerin erst später im Check ergänzte, verlor hier Person und Einnahme, ohne es zu merken). Beide Seiten „Wer lebt bei dir?“
  // fragen dann einmal nach und halten „Weiter“ an. Eingetragen wird nichts von selbst. „Ja, stimmt so“ gilt für genau diese Zahlen (a.haushaltOk) und bleibt auf diesem Gerät. Test [haushalt-weniger]
  function haushaltWeniger(a) {
    var c = a.checkStand || {}, pp = a.personen || [], l = [['erwachsene', pp.filter(function (p) { return p.rolle !== 'kind'; }).length], ['kinder', pp.filter(function (p) { return p.rolle === 'kind'; }).length]];
    return !pp.length ? [] : l.map(function (x) { return { was: x[0], check: +c[x[0]] || 0, hier: x[1] }; }).filter(function (x) { return x.check > x.hier && (a.haushaltOk || {})[x.was] !== x.check + '-' + x.hier; }).map(function (x) {
      x.text = x.was === 'erwachsene' ? 'Im Check sind es zwei Erwachsene, hier steht nur eine erwachsene Person. Stimmt das?' : x.check === 1 ? 'Im Check ist es ein Kind, hier steht kein Kind. Stimmt das?' : 'Im Check sind es ' + x.check + ' Kinder, ' + (!x.hier ? 'hier steht kein Kind.' : x.hier === 1 ? 'hier steht nur eins.' : 'hier stehen nur ' + x.hier + '.') + ' Stimmt das?';
      x.dazu = x.was === 'erwachsene' ? 'Person ergänzen' : 'Kind ergänzen'; x.rolle = x.was === 'erwachsene' ? 'partner' : 'kind'; return x;
    });
  }
  function haushaltStimmt(a, x) { (a.haushaltOk = a.haushaltOk || {})[x.was] = x.check + '-' + x.hier; }
  var ECKSEITE = { erwachsene: 'haushalt', kinder: 'haushalt', name: 'haushalt', geb: 'haushalt', andere: 'wohnen', wohnen: 'wohnen', warmwasser: 'wohnen', anschrift: 'adresse' };
  function eckSeite(a, k, tag) { return ECKSEITE[k] || faktStand(a, k.replace(/^(weg|neu):/, ''), tag).seite; }
  // Check seit dem letzten Öffnen geändert: nichts ersetzen, Seite wieder öffnen und dort „Im Check steht jetzt …“ zeigen
  function checkVergleichen(a, neu, tag) {
    var alt = a.checkStand; a.checkStand = neu; if (!alt) return;
    var k = Object.keys(ECKSEITE).filter(function (x) { return alt[x] !== neu[x]; }), dn = a.dochNicht || {};
    Object.keys(dn).forEach(function (f) { if (neu.fakten.indexOf(f) < 0) delete dn[f]; }); if (neu.andere && !alt.andere) a.andereDa = true; // nur für Annahmen (alleinerziehend, Personenzahl)
    k = k.concat((alt.fakten || []).filter(function (f) { return neu.fakten.indexOf(f) < 0; }).map(function (f) { return 'weg:' + f; }), neu.fakten.filter(function (f) { return (alt.fakten || []).indexOf(f) < 0 && !faktStand(a, f, tag).ok; }).map(function (f) { return 'neu:' + f; }));
    a.checkNeu = (a.checkNeu || []).concat(k).filter(function (x, i, l) { return l.indexOf(x) === i && (/^neu:/.test(x) ? neu.fakten.indexOf(x.slice(4)) >= 0 : !/^weg:/.test(x) || neu.fakten.indexOf(x.slice(4)) < 0) && !eckGeloest(a, x, tag); });
    a.checkNeu.forEach(function (x) { if (a.gesehen && k.indexOf(x) >= 0) { delete a.gesehen[eckSeite(a, x, tag)]; if (/^(erwachsene|kinder)$/.test(x)) delete a.gesehen.haushalt; } });
  }
  function eckGeloest(a, k, tag) { return /^neu:/.test(k) ? faktStand(a, k.slice(4), tag).ok : eckOk(a, k, tag); }
  // Hinweise einer Seite: [{ k, wert }] für „Im Check steht jetzt …“ (neue Fakten zeigt faktenOffen mit eigener Auswahl)
  function checkHinweise(a, seite, tag) { return (a.checkNeu || []).filter(function (k) { return !/^neu:/.test(k) && eckSeite(a, k, tag) === seite && !eckOk(a, k, tag); }).map(function (k) { return /^weg:/.test(k) ? { k: 'weg', stand: faktStand(a, k.slice(4), tag) } : { k: k, wert: a.checkStand[k] }; }); }
  // Mehr Personen in der Wohnung als erfasst: HA Nr. 80 und eine Anlage (HG, VE, WEP) sind noch offen
  function mitbewohner(a, tag) { if (!wohnungGilt(a)) return false; var f = FRAGEN.filter(function (q) { return q.id === 'personenWohnung'; })[0]; return +(wert(f, a, tag) || 0) > (a.personen || []).length; }

  // ---------- Welche Formulare ----------
  // [{ vordruck, person? }]; person = Index in personen. '?' = SoLo kann nicht sicher sagen, ob und welche Anlage nötig ist (Jobcenter fragen)
  function formulare(a, tag) {
    var aus = [{ vordruck: 'HA' }], personen = a.personen || [];
    var dazu = function (v, i) { if (v && !aus.some(function (x) { return x.vordruck === v && x.person === i; })) aus.push({ vordruck: v, person: i }); };
    var bl = personen.map(function (p, i) { return blatt(p, i, tag); });
    personen.forEach(function (p, i) {
      if (!i) return;
      var x = alter(p.geb, tag); // HA Nr. 80: Kinder ab 25 und verheiratete Kinder sind „Verwandte“ → Anlage HG; andere Personen: '?'
      var verwandt = p.rolle === 'kind' && bl[i] === '' && x !== null && p.familienstand !== 'getrennt';
      aus.push({ vordruck: bl[i] || (verwandt ? (p.beziehung === 'sonstig' ? 'VE' : 'HG') : '?'), person: i });
    });
    if (mitbewohner(a, tag)) aus.push({ vordruck: '?', mitbewohner: true });
    if (a.wohnen === 'miete' || a.wohnen === 'eigentum') aus.push({ vordruck: 'KDU' });
    personen.forEach(function (p, i) { if (bl[i] === 'HA' || bl[i] === 'WEP') aus.push({ vordruck: 'EK', person: i }); });
    aus.push({ vordruck: 'VM' });
    personen.forEach(function (p, i) {
      if (!bl[i]) return;
      jnFragen(p, bl[i], tag).forEach(function (q) { if (q[5] && jnVon(p.jn, q[0]) === 'ja') dazu(q[5], i); });
      if (bl[i] === 'KI') return;
      if (jnVon(p.jn, 'selbstJetzt') === 'ja') dazu('EKS', i);
      if (ENDE.test(p.familienstand)) dazu('UH1', i);
      if (jnVon(p.jn, 'schwanger') === 'ja' && !/^(verheiratet)$/.test(p.familienstand)) { dazu('UH2', i); if (i) aus[aus.length - 1].vielleicht = 'wenn der Vater nicht mit im Haushalt lebt'; } // WEP Nr. 27: nur, wenn der Vater nicht zur Bedarfsgemeinschaft gehört
      if (p.rolle === 'partner' && !ehe(a)) { dazu('VE', i); if (!p.familienstand || !(personen[0] || {}).familienstand) aus[aus.length - 1].vielleicht = 'wenn ihr nicht verheiratet seid'; } // WEP Nr. 13 „Partnerin/Partner (füllen Sie auch die Anlage VE aus)“
    });
    return aus;
  }
  // Partner im Haushalt und selbst verheiratet bzw. eingetragen (beide gleich angegeben)
  function ehe(a) { var p = a.personen || [], ich = p[0] || {}, pa = p.filter(function (x, i) { return i && x.rolle === 'partner'; })[0]; return !!pa && /^(verheiratet|eingetragen)$/.test(ich.familienstand) && pa.familienstand === ich.familienstand; }

  // ---------- Einträge je Formular ----------
  var STAND = { ledig: 'Ledig', verheiratet: 'Verheiratet', verwitwet: 'Verwitwet', eingetragen: 'Eingetragen', getrennt: 'Getrennt', geschieden: 'Geschieden', aufgehoben: 'Aufgehoben' };
  var BEZIEHUNG = { leiblich: 'Adoptiv', partnerkind: 'Partner', geschwister: 'Bruder', sonstig: 'Sonstiges' };
  function eintraege(a, vordruck, person, tag) {
    if (anlagen()) a = anlagen().hauptPassend(a);
    var aus = [], personen = a.personen || [], ich = personen[0] || {}, p = personen[person || 0]; if (!p) return [];
    var wohnt = wohnungGilt(a); if (!wohnt) a = ohneWohnung(a); // alte Wohnung: nichts davon eintragen
    var t = function (feld, v) { if (v) aus.push({ feld: feld, wert: v, aus: 'akte' }); };
    var x = function (feld, an) { if (an) aus.push({ feld: feld, kreuz: true, aus: 'akte' }); };
    var k = function (feld, v) { if (v === 'ja' || v === 'nein') aus.push({ feld: feld, ja: v === 'ja', aus: 'akte' }); };
    var f = {}; FRAGEN.forEach(function (q) { f[q.id] = gilt(q, a) ? wert(q, a, tag) : ''; });
    var kopf = function () { t('txtfPersonVorname', txt(ich.vor)); t('txtfPersonNachname', txt(ich.nach)); t('datePersonGebDatum', datum(ich.geb)); };
    var adr = function () { if (jnVon(ich.jn, 'keinWohnsitz') === 'ja') return; t('txtfPersonStr', txt(ich.str)); t('txtfPersonHausNr', txt(ich.nr)); t('txtfPersonPlz', plz(ich.plz)); t('txtfPersonOrt', txt(ich.ort)); };
    var fam = function () { if (STAND[p.familienstand]) x('chbxFamStand' + STAND[p.familienstand], true); if (ENDE.test(p.familienstand)) t('dateGetrennt', seit(p, tag)); };
    var jn = function (b) { jnFragen(p, b, tag).forEach(function (q) { k(q[SPALTE[b]], jnVon(p.jn, q[0])); }); };
    var bl = blatt(p, person || 0, tag);
    kopf(); if (vordruck !== 'HA') t('txtfBGNr', txt(a.bgNr));
    if (vordruck === 'HA') {
      adr(); t('txtfPersonGebName', txt(ich.geburtsname)); t('txtfPersonGebOrt', txt(ich.geburtsort)); t('txtfPersonGebLand', txt(ich.geburtsland)); t('txtfPersonStaat', txt(ich.staat)); t('txtfPersonTel', txt(ich.tel));
      fam(); jn('HA'); t('txtfKV', txt(ich.kasse));
      x('chbxBUEGSofort', f.beginn === 'sofort'); x('chbxBUEGSpaeter', f.beginn === 'spaeter' && !!f.beginnAb); t('dateBUEGSpaeter', f.beginnAb);
      var bls = personen.map(function (y, i) { return i ? blatt(y, i, tag) : 'HA'; }), mit = function (r, b) { return personen.some(function (y, i) { return i && y.rolle === r && bls[i] === b; }); };
      x('chbxWohnenEhegatte', mit('partner', 'WEP')); x('chbxWohnenKind', mit('kind', 'WEP')); x('chbxWohnenKindU15', mit('kind', 'KI'));
      if (personen.length > 1) k('rbtnWohnsituation', 'nein'); else k('rbtnWohnsituation', f.personenWohnung === '1' ? 'ja' : f.personenWohnung ? 'nein' : '');
      k('rbtnBedarfUnterkunft', a.wohnen === 'miete' || a.wohnen === 'eigentum' ? 'ja' : a.wohnen === 'keine' ? 'nein' : '');
    } else if (vordruck === 'WEP' || vordruck === 'KI') {
      if (bl !== vordruck) return [];
      var ki = vordruck === 'KI', v = ki ? 'txtfKind' : 'txtfBG';
      t(v + 'Vorname', txt(p.vor)); t(v + 'Nachname', txt(p.nach)); t(ki ? 'dateKindGebDatum' : 'dateBGGebDatum', datum(p.geb));
      t(v + 'GebName', txt(p.geburtsname)); t(v + 'GebOrt', txt(p.geburtsort)); t(v + 'GebLand', txt(p.geburtsland)); t(v + 'Staatsangehoerigkeit', txt(p.staat));
      if (ki) x('chbxBeziehung' + BEZIEHUNG[p.beziehung], !!BEZIEHUNG[p.beziehung]);
      else { fam(); x('chbxEhegatte', p.rolle === 'partner' && ehe(a)); x('chbxPartner', p.rolle === 'partner' && !!STAND[p.familienstand] && !!STAND[ich.familienstand] && !ehe(a)); x('chbxAdoptiv', p.rolle === 'kind' && /^(leiblich|partnerkind)$/.test(p.beziehung)); }
      jn(vordruck); t('txtfKV', txt(p.kasse));
    } else if (vordruck === 'KDU') {
      adr(); t('numfUnterkunftAnzahlPersonen', f.personenWohnung);
      x('chbxWohnenMiete', a.wohnen === 'miete'); x('chbxWohnenEigentum', a.wohnen === 'eigentum');
      [['grundmiete', 'Grundmiete'], ['nebenkosten', 'Nebenkosten'], ['heizkosten', 'Heizkosten'], ['sonstigerBetrag', 'Sonstiges'], ['pauschalmiete', 'Pauschalmiete']].forEach(function (y) {
        if (f[y[0]] && f[y[0]] !== '0,00') { x('chbxBedarf' + y[1], true); t('numfBedarf' + y[1], f[y[0]]); }
      });
      t('numfUnterkunftGesamt', f.flaeche); if (HEIZUNG[f.heizart]) { x('chbxEnergiequellen' + HEIZUNG[f.heizart][0], true); t('txtfEnergiequellenSonstiges', HEIZUNG[f.heizart][1]); }
      if (a.wohnen === 'miete' && wohnungGilt(a)) { k('rbtnMieteDirekt', a.mieteDirekt); if (a.mieteDirekt === 'ja') { var vm = a.vermieter || {}; t('txtfVermieterName', txt(vm.name)); t('txtfVermieterStr', txt(vm.str)); t('txtfVermieterHausNr', txt(vm.nr)); t('txtfVermieterPlz', plz(vm.plz)); t('txtfVermieterOrt', txt(vm.ort)); } }
      x('chbxWasserZentral', f.warmwasser === 'zentral'); x('chbxWasserDezentral', f.warmwasser === 'dezentral');
    } else if (vordruck === 'EK') {
      if (bl !== 'HA' && bl !== 'WEP') return [];
      t('txtfBGVorname', txt(p.vor)); t('txtfBGNachname', txt(p.nach)); t('dateBGGebDatum', datum(p.geb)); // Nr. 5 bis 7: Person, für die diese Anlage ausgefüllt wird
      k('rbtnEinkommen', p.arbeit === 'ja' || jnVon(p.jn, 'selbstJetzt') === 'ja' ? 'ja' : jnVon(p.jn, 'selbstJetzt') ? p.arbeit : ''); // Nr. 8: Erwerbstätigkeit, auch selbständig
      if (p.arbeit === 'ja') {
        t('txtfAGName', txt(p.ag)); t('txtfAGStr', txt(p.agStr)); t('txtfAGHausNr', txt(p.agNr)); t('txtfAGPlz', plz(p.agPlz)); t('txtfAGOrt', txt(p.agOrt));
        x('chbxEinkommenMonat', p.lohnMonat === 'laufend'); x('chbxEinkommenFolgemonat', p.lohnMonat === 'folge');
      }
      if (p.arbeit === 'ja' && jnVon(p.jn, 'fahrtkosten') === 'ja') { var w = fahrt(p); t('txtfArbeitsstaetteStr', w.str); t('txtfArbeitsstaetteHausNr', w.nr); t('txtfArbeitsstaettePlz', w.plz); t('txtfArbeitsstaetteOrt', w.ort); t('numfArbeitsstaetteStrecke', w.km); t('numfArbeitsstaetteFahrtWoche', w.tage);
        x('chbxArbeitsstaetteFahrtKFZ', w.wie.indexOf('kfz') >= 0); x('chbxArbeitsstaetteFahrtOeffis', w.wie.indexOf('oeffis') >= 0); x('chbxArbeitsstaetteFahrtSonstiges', w.wie.indexOf('sonst') >= 0); t('txtfArbeitsstaetteFahrtSonstiges', w.sonst); k('rbtnFahrkostenZuschuss', w.zuschuss); }
      versichert(p).forEach(function (y) { if (VERSICHERUNG[y]) x(VERSICHERUNG[y], true); });
      EKJN.forEach(function (q) { if (q[1] && (!q[3] || q[3](p))) k(q[1], jnVon(p.jn, q[0])); });
      einnahmen(p).forEach(function (y) { if (y !== 'Keine' || !kindergeldOffen(a, tag)) x('chbxEinnahme' + y, true); });
    } else if (vordruck === 'VM') {
      VMJN.forEach(function (q) { if (wohnt || q[0] !== 'eigenheim') k(q[1], jnVon(a.vermoegen, q[0])); });
      if (jnVon(a.vermoegen, 'auto') === 'ja') (a.autos || []).slice(0, 6).forEach(function (au, i) {
        var z = 'Z' + (i + 1); t('txtfKfZName' + z, txt(au.wem)); t('txtfKfZModell' + z, txt(au.modell)); t('numfKfZWert' + z, betrag(au.wert)); t('dateKfZBaujahr' + z, baujahr(au.baujahr, tag)); t('numfKfZKmStand' + z, kmStand(au.km));
      });
      Object.keys(BESITZLISTE).forEach(function (art) {
        var f = BESITZLISTE[art]; if (jnVon(a.vermoegen, art) !== 'ja') return; besitzZeilen(a, art, tag).filter(function (z) { return z.p && (z.art || z.wert); }).slice(0, f[0]).forEach(function (z, i) { var n = 'Z' + (i + 1); t(f[1] + n, z.name); if (f[2]) t(f[2] + n, z.art); t(f[3] + n, z.wert); });
      });
    } else return [];
    return aus;
  }

  // Was die Person selbst einträgt, je Formular (Schlüssel für die Texte der Oberfläche); 'zu:<Frage>' = Einzelheiten nach einem „ja“
  var ausland = function (p) { return fremd(p) || (!!txt(p.geburtsland) && !/^(deutsch|brd\b|bundesrepublik)/i.test(txt(p.geburtsland))); };
  // HA Nr. 73, WEP Nr. 66: nur, wenn in den letzten 5 Jahren nichts davon zutraf
  // Nummern, nach denen das Formular nur Menschen ohne deutsche Staatsangehörigkeit fragt; SoLo erfasst sie nicht
  var andererStaat = function (p) { return !!txt(p.staat) && !/^deutsch/i.test(txt(p.staat)) ? ['auslaenderNummern'] : []; };
  var nichts5 = function (p) { return ['angestellt5Jahre', 'selbst5Jahre', 'ersatzleistung5Jahre', 'dienst5Jahre', 'pflege5Jahre'].every(function (x) { return jnVon(p.jn, x) === 'nein'; }); };
  var FOLGE = ['schwanger', 'asylblg', 'schueler', 'andereLeistung', 'einrichtung', 'bezug3Jahre', 'angestellt5Jahre', 'lohnOffen', 'ersatzleistung5Jahre'];
  function vonHand(a, vordruck, person, tag, privat) {
    if (anlagen()) a = anlagen().hauptPassend(a);
    var da = {}; privatEintraege(a, privat, vordruck, person, tag).forEach(function (e) { da[e.feld] = true; });
    var weg = { geburtsname: !!txt(((a.personen || [])[person || 0] || {}).geburtsname), konto: da.txtfKontoIBAN, nummern: da.numfStIDNr && (da.txtfRVNr || da.txtfBGRVNr || da.txtfKindRVNr), geschlecht: Object.keys(da).some(function (f) { return Object.keys(GESCHLECHT).some(function (g) { return GESCHLECHT[g].indexOf(f) >= 0; }); }) };
    var aus = [], personen = a.personen || [], p = personen[person || 0] || {}, bl = blatt(p, person || 0, tag);
    var folge = function (b) { jnFragen(p, b, tag).forEach(function (q) { if (FOLGE.indexOf(q[0]) >= 0 && jnVon(p.jn, q[0]) === 'ja') aus.push('zu:' + q[0]); }); };
    if (vordruck === 'HA') { aus = ['konto', 'nummern', 'geschlecht', 'geburtsname', 'postfach'].concat(da.txtfKontoIBAN ? [] : ['kontoGrund'], andererStaat(p)); if (jnVon(p.jn, 'keinWohnsitz') === 'ja') aus.push('wohnhaftBei'); if (ausland(p)) aus.push('einreise'); if (nichts5(p)) aus.push('lebensunterhalt');
      if (mitbewohner(a, tag) || personen.some(function (y, i) { return i && !blatt(y, i, tag); })) aus.push('mitbewohner'); folge('HA'); }
    else if (vordruck === 'WEP' || vordruck === 'KI') { aus = ['nummern', 'geschlecht', 'geburtsname'].concat(vordruck === 'KI' ? ['kindRest'] : [], andererStaat(p), ausland(p) ? ['einreise'] : [], vordruck === 'WEP' && nichts5(p) ? ['lebensunterhalt'] : []); if (bl === vordruck) folge(vordruck); }
    else if (vordruck === 'KDU') aus = [wohnungGilt(a) && flaeche(a.flaeche) ? 'raeume' : 'flaeche', wohnungGilt(a) && HEIZUNG[a.heizart] ? 'heizartRest' : 'heizart'].concat(a.wohnen === 'eigentum' ? ['eigentum'] : [], a.warmwasser === 'dezentral' ? ['warmwasserBrennstoff'] : [], a.wohnen !== 'miete' || !wohnungGilt(a) || !/^(ja|nein)$/.test(a.mieteDirekt || '') ? ['direktzahlung'] : a.mieteDirekt === 'nein' ? [] : (['name', 'str', 'ort'].every(function (y) { return txt((a.vermieter || {})[y]); }) && plz((a.vermieter || {}).plz) ? [] : ['vermieter']).concat('vermieterIban'));
    else if (vordruck === 'EK') aus = (versichert(p).length ? [] : ['versicherungen']).concat('ausbildungsfoerderung').concat(p.arbeit === 'ja' && jnVon(p.jn, 'zweiteStelle') === 'ja' ? ['zu:zweiteStelle'] : [], p.arbeit === 'ja' && jnVon(p.jn, 'fahrtkosten') === 'ja' && !fahrt(p).voll ? ['zu:fahrtkosten'] : [], einnahmen(p).indexOf('Sonstige') >= 0 ? ['zu:sonstigeEinnahmen'] : [], kindergeldOffen(a, tag) ? ['kindergeld'] : []);
    else if (vordruck === 'VM') VMJN.forEach(function (q) {
      var id = q[0]; if (jnVon(a.vermoegen, id) !== 'ja' || id === 'eigenheim') return; if (id === 'auto' ? (a.autos || []).length && a.autos.every(function (x) { return baujahr(x.baujahr, tag) && kmStand(x.km); }) : BESITZLISTE[id] && besitzVoll(a, id, tag)) { if (/^(konto|sparen|wertpapiere|bausparen)$/.test(id) && aus.indexOf('kontonummern') < 0) aus.push('kontonummern'); return; } aus.push('zu:' + id);
    });
    else aus = ['ganz'];
    if (vordruck === 'VM' && jnVon(a.vermoegen, 'auto') === 'ja' && (a.autos || []).length > 6) aus.push('mehrAutos');
    if (/^(HA|KDU|VM)$/.test(vordruck) && !wohnungGilt(a)) aus.unshift('wohnungAlt'); // weggelassen, bis die Angaben für die neue Anschrift bestätigt sind
    return aus.filter(function (x) { return !weg[x]; }).concat('unterschrift');
  }

  // ---------- Konto und Nummern: { inhaber, iban, personen: { <id>: { steuer, rv, geschlecht, kgnr } } } ----------
  // Prüfziffern fangen Tippfehler ab; nur Richtiges kommt ins Formular. IBAN: ISO 13616 (Rest 1 bei Teilung durch 97). Steuer-ID: 11 Ziffern, Prüfziffer nach ISO 7064
  // Mod 11,10. Rentenversicherungsnummer: Bereich, Geburtsdatum, Buchstabe, Seriennummer, Prüfziffer (Faktoren 2 1 2 5 7 1 2 1 2 1 2 1, Quersummen, Rest bei 10).
  function iban(v) {
    var t = txt(v).replace(/\s/g, '').toUpperCase(); if (!/^DE\d{20}$/.test(t)) return ''; // Vordruck: 22-stellig
    var n = (t.slice(4) + '1314' + t.slice(2, 4)), m = 0; for (var i = 0; i < n.length; i++) m = (m * 10 + +n.charAt(i)) % 97; return m === 1 ? t : '';
  }
  function steuer(v) {
    var t = txt(v).replace(/\s/g, ''); if (!/^[1-9]\d{10}$/.test(t)) return '';
    var x = 10; for (var i = 0; i < 10; i++) { var u = (+t.charAt(i) + x) % 10; if (!u) u = 10; x = (2 * u) % 11; } return (11 - x) % 10 === +t.charAt(10) ? t : '';
  }
  function rente(v) {
    var t = txt(v).replace(/\s/g, '').toUpperCase(); if (!/^\d{8}[A-Z]\d{3}$/.test(t)) return '';
    var z = t.slice(0, 8) + ('0' + (t.charCodeAt(8) - 64)).slice(-2) + t.slice(9, 11), f = [2, 1, 2, 5, 7, 1, 2, 1, 2, 1, 2, 1], q = 0;
    for (var i = 0; i < 12; i++) { var y = +z.charAt(i) * f[i]; q += Math.floor(y / 10) + y % 10; } return q % 10 === +t.charAt(11) ? t : '';
  }
  // Kindergeldnummer: drei Ziffern, FK, sechs Ziffern (Feldhilfe in KG 1 und KiZ 1 der Familienkasse, gelesen 27.12.2026). Keine Prüfziffer
  function kgnr(v) { var t = txt(v).replace(/[\s.\-\/]/g, '').toUpperCase(); return /^\d{3}FK\d{6}$/.test(t) ? t : ''; }
  var GESCHLECHT = { m: ['chbxMaennlich', 'chbxBGMaennlich', 'chbxKindMaennlich'], w: ['chbxWeiblich', 'chbxBGWeiblich', 'chbxKindWeiblich'], d: ['chbxDivers', 'chbxBGDivers', 'chbxKindDivers'], k: ['chbxKeineAngabe', 'chbxBGKeine', 'chbxKindKeine'] };
  // Karte überschrieben statt entfernt (Name UND Geburtsdatum anders als beim Eintippen): Nummern gehören einem anderen Menschen → verwerfen
  function wer(p) { var w = [(txt(p.vor) + ' ' + txt(p.nach)).toLowerCase(), datum(p.geb)]; if (p.mensch) w.push(p.mensch); return w; }
  // Ausdrückliche Antwort auf „Ist das eine andere Person?“, egal in welchem Antrag gefragt (Prüfer-Fund 27.12.2026). Sie gilt immer, auch bei gleichem oder leerem Geburtsdatum.
  // Konto und Nummern liegen getrennt von der Akte: Darum bekommt die Karte eine neue laufende Nummer (p.mensch, nie zweimal dieselbe: a.menschNr). Alles, was vorher eingetragen wurde (fuer ohne diese Nummer), ist damit überall fremd.
  // „fremd“ bleibt für immer fremd: menschMerken() sieht bei jedem Zeichnen und vor jedem Aufräumen nach, ob inzwischen sicher jemand anderes auf der Karte steht, und vergibt dann sofort eine neue Nummer. Erst danach zählt eine Berichtigung.
  // p.hiess = [[Name, Geburtsdatum], …]: so hieß derselbe Mensch auf dieser Karte (seit der letzten neuen Nummer); der letzte Eintrag ist der zuletzt geklärte Stand. „Dieselbe Person“ hängt nur den jetzigen Namen an: Sie gibt frei, was direkt vor der
  // Umbenennung gepasst hat, nie etwas Älteres (Prüfer-Fund 27.12.2026: Mira → Jan → „Jonas, dieselbe“ gab Miras Konto frei). Reist nie mit. Einzige Stelle dafür; aufgerufen über PersonenStand.entscheide und AkteAnlagen.dieselbePerson
  function jetzt(p) { return wer(p).slice(0, 2); }
  function menschNeu(a, p) { a.menschNr = Math.max(+a.menschNr || 0, +p.mensch || 0) + 1; p.mensch = a.menschNr; p.hiess = [jetzt(p)]; delete p.fahrt; delete p.versicherungen; p.ekFuer = wer(p); }
  function letzter(p) { return Array.isArray(p.hiess) && p.hiess.length ? p.hiess[p.hiess.length - 1] : null; }
  function kennt(f, p) { return Array.isArray(p.hiess) && Array.isArray(f) && p.hiess.some(function (x) { return x[0] === f[0] && x[1] === f[1]; }); }
  function anhaengen(p) { var n = jetzt(p), l = letzter(p); if (!l) p.hiess = [n]; else { n[1] = n[1] || l[1]; if (n[0] !== l[0] || n[1] !== l[1]) p.hiess = p.hiess.filter(function (x) { return x[0] !== n[0] || x[1] !== n[1]; }).concat([n]).slice(-20); } }
  // frage: Stand, nach dem gerade gefragt wurde (Konto, Arbeitsweg); sonst der letzte geklärte
  function menschGleich(p, frage) {
    if (Array.isArray(frage) && (frage[2] || 0) === (p.mensch || 0) && !kennt(frage, p) && vergleich(frage, p) !== 'fremd') p.hiess = [[frage[0], frage[1]]].concat(p.hiess || []);
    if (letzter(p) && vergleich(letzter(p), p) === 'fremd') p.hiess = []; anhaengen(p);
  }
  function menschMerken(a) {
    // Sicher jemand anderes: Der Stand davor bleibt aufgehoben, falls es nur ein Vertipper war (src/personen-stand.js)
    /* global PersonenStand */
    var PS = typeof PersonenStand !== 'undefined' ? PersonenStand : typeof require === 'function' ? require('./personen-stand.js') : null; if (PS && PS.aufheben) { var neu = (a.personen || []).filter(function (p) { var l = letzter(p); return p.id && l && jetzt(p)[0].trim() && vergleich(l, p) === 'fremd'; }); if (neu.length) { PS.aufheben(a, neu.map(function (p) { return p.id; })); return PS.mitStand(a, function () { merkenJe(a); }); } }
    return merkenJe(a);
  }
  function merkenJe(a) {
    (a.personen || []).forEach(function (p) {
      if (!jetzt(p)[0].trim()) return; var alt = letzter(p);
      if (!alt) { // Akte von früher: Weiß schon eine andere Stelle, wer hier stand?
        var da = [p.ekFuer, (a.anlagenWer || {})[p.id]].concat(Object.keys(a.personenStand || {}).map(function (b) { var k = ((a.personenStand[b] || {}).karten || {})[p.id]; return k ? [(txt(k[0]) + ' ' + txt(k[1])).toLowerCase(), datum(k[2])] : null; })).filter(function (f) { return Array.isArray(f) && String(f[0] || '').trim() && (f[2] || 0) === (f === p.ekFuer ? p.mensch || 0 : f[2] || 0); });
        if (da.some(function (f) { return vergleich(f, p) === 'fremd'; })) { menschNeu(a, p); return; } alt = da.filter(function (f) { return vergleich(f, p) === 'unklar'; })[0]; p.hiess = [alt ? [alt[0], alt[1]] : jetzt(p)]; return;
      }
      var x = vergleich(alt, p); if (x === 'fremd') menschNeu(a, p); else if (x === 'gleich' && !((/^ /.test(jetzt(p)[0]) && !/^ /.test(alt[0])) || (/ $/.test(jetzt(p)[0]) && !/ $/.test(alt[0])))) anhaengen(p); // Vor- oder Nachname gerade geleert: noch kein neuer Stand
    }); return a;
  }
  // Gehört eine Angabe noch zu dem Menschen auf der Karte? f = wer() beim Eintragen, p = Person jetzt → gleich | fremd | unklar (Prüfer-Fund 27.12.2026: Nachname und Geburtsdatum nachgetragen löschte Angaben)
  // Ergänzen (Leeres wird gefüllt), Heirat und ein Tippfehler im Tag oder Monat sind kein Wechsel. fremd nur, wenn Name UND Geburtsdatum vorher und jetzt dastehen, sich beide widersprechen und der Name nichts gemeinsam hat.
  // Sonst unklar: fragen. Dazu gehören Zwillinge (gleiches Datum, anderer Vorname), Vater und Sohn (gleicher Name, anderes Jahr) und zugleich berichtigter Name und Datum (Prüfer-Fund 27.12.2026, dritte Prüfung)
  function anderesGeb(x, y) { x = x.split('.'); y = y.split('.'); return x[2] !== y[2] || (x[0] !== y[0] && x[1] !== y[1] && (x[0] !== y[1] || x[1] !== y[0])); } // wie src/akte-anlagen.js; Tag und Monat vertauscht ist ein Tippfehler
  function passung(f, p) {
    if (p.mensch ? !Array.isArray(f) || f[2] !== p.mensch : Array.isArray(f) && f[2]) return 'fremd'; if (!Array.isArray(f)) return 'gleich';
    return kennt(f, p) ? vergleich(letzter(p), p) : vergleich(f, p);
  }
  // Nur Namen und Datum, ohne Vorgeschichte
  function vergleich(f, p) {
    var n = wer(p), alt = String(f[0] || ''), neu = n[0], a = alt.trim(), b = neu.trim(), d = !!f[1] && !!n[1] && f[1] !== n[1];
    if (a === b) return !d || (a && !anderesGeb(f[1], n[1])) ? 'gleich' : 'unklar';
    var teil = function (x, y) { return !x.trim() || (/ $/.test(x) && y.indexOf(x) === 0) || (/^ /.test(x) && y.slice(-x.length) === x); }; // „mira “ → „mira beispiel“
    if (teil(alt, neu) || teil(neu, alt)) return d ? 'unklar' : 'gleich'; var x = a.split(' '), y = b.split(' '); if (!d && x[0].length < 3 && y[0].indexOf(x[0]) === 0) return 'gleich'; /* beim Tippen */ return d ? (x.some(function (w) { return y.indexOf(w) >= 0; }) ? 'unklar' : 'fremd') : f[1] && f[1] === n[1] && x[0] === y[0] ? 'gleich' : 'unklar';
  }
  // Konto und Nummern im Zweifel nie bei einem anderen Menschen: Bei „unklar“ stehen sie nirgends, bleiben aber gespeichert, bis die Person antwortet (src/antragsweg.js, Konto und Nummern). nurFremd: für die Ablage selbst, löscht nur bei „fremd“
  function privatFremd(f, p) { return passung(f, p) !== 'gleich'; }
  function privatPassend(a, privat, nurFremd) {
    if (!privat) return privat; privat.personen = privat.personen || {};
    var fremd = nurFremd ? function (f, p) { return passung(f, p) === 'fremd'; } : privatFremd, ich = (a.personen || [])[0];
    // Konto: gehört zur antragstellenden Person beim Eintippen, auch wenn ein anderer Inhaber dasteht
    if (ich && fremd(privat.fuer, ich)) { delete privat.iban; delete privat.inhaber; delete privat.fuer; }
    Object.keys(privat.personen).forEach(function (id) {
      var p = (a.personen || []).filter(function (x) { return x.id === id; })[0];
      if (!p || fremd(privat.personen[id].fuer, p)) delete privat.personen[id];
    });
    return privat;
  }
  // Dieselbe Steuer-ID oder Rentennummer bei zwei Personen: eine ist falsch, niemand weiß welche → bei beiden leer
  function doppelt(privat, art, id) {
    var lies = art === 'rv' ? rente : art === 'kgnr' ? kgnr : steuer, pp = (privat || {}).personen || {}, v = lies((pp[id] || {})[art]);
    return !!v && Object.keys(pp).some(function (x) { return x !== id && lies(pp[x][art]) === v; });
  }
  function privatEintraege(a, privat, vordruck, person, tag) {
    privat = privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null); var aus = [], n = { HA: 0, WEP: 1, KI: 2 }[vordruck], i = person || 0, id = ((a.personen || [])[i] || {}).id, pr = ((privat || {}).personen || {})[id] || {};
    if (!privat || n === undefined || blatt((a.personen || [])[i] || {}, i, tag) !== vordruck) return aus;
    var t = function (f, v) { if (v) aus.push({ feld: f, wert: v, aus: 'privat' }); }, x = function (f) { aus.push({ feld: f, kreuz: true, aus: 'privat' }); };
    if (vordruck === 'HA' && iban(privat.iban)) { t('txtfKonto', txt(privat.inhaber) || (txt(a.personen[0].vor) + ' ' + txt(a.personen[0].nach)).trim()); t('txtfKontoIBAN', iban(privat.iban)); }
    if (!doppelt(privat, 'steuer', id)) t('numfStIDNr', steuer(pr.steuer));
    if (rente(pr.rv) && !doppelt(privat, 'rv', id)) { x(['chbxRVNrVorhanden', 'chbxBGRVVorhanden', 'chbxKindRVVorhanden'][n]); t(['txtfRVNr', 'txtfBGRVNr', 'txtfKindRVNr'][n], rente(pr.rv)); }
    if (GESCHLECHT[pr.geschlecht]) x(GESCHLECHT[pr.geschlecht][n]);
    return aus;
  }

  // ---------- So viel wie möglich von selbst (Auftrag David 25.12.2026: höchster Automatisierungsgrad) ----------
  // Zwei Regeln: (1) Nur dieselbe Tatsache wird übernommen, nie ein ähnlicher Wert (Miete im Check = alles zusammen → keine Grundmiete).
  // (2) Vorausgefülltes ist auf der Seite sichtbar und änderbar; eine eigene Antwort wird nie überschrieben.
  function leerWert(v) { return v == null || v === ''; }
  function setze(o, k, v) { if (leerWert(o[k]) && !leerWert(v)) o[k] = v; }
  // s = Angaben im Check (lotse.state), p = „Meine Angaben“ { name, geb, strasse, ort, tel }, teile = src/formulare.js (teileName, teileStrasse, teileOrt)
  function ausCheck(a, s, p, teile, tag) {
    s = s || {}; p = p || {}; if (!a.personen || !a.personen.length) a.personen = leer().personen;
    var eck = eckwerte(s, p); if (a.ausCheck) { checkVergleichen(a, eck, tag); return a; } a.ausCheck = true; a.quelleFuer = { v: 2, neu: true, w: {} }; // nur einmal eintragen: Abgewähltes, Gelöschtes und entfernte Personen kommen nicht zurück
    if (s.hhAndere && s.hhAndere !== 'nein') a.andereDa = true; // im Check: Verwandte oder Mitbewohner in der Wohnung
    var ich = a.personen[0], nm = txt(p.name), neu = a.personen.length === 1;
    if (teile) {
      if (nm && (nm.indexOf(',') >= 0 ? /^[^,]+,[^,]+$/.test(nm) : nm.split(' ').length === 2)) { var t1 = teile.teileName(nm); setze(ich, 'vor', t1.vor); setze(ich, 'nach', t1.nach); } // sonst wäre die Trennung geraten
      var st = teile.teileStrasse(p.strasse), o = teile.teileOrt(p.ort); if (plz(o.ort)) o = { plz: plz(o.ort), ort: '' }; /* nur die Postleitzahl da (Ort nicht eindeutig): nie als Ortsname */ setze(ich, 'str', st.str); setze(ich, 'nr', st.nr); setze(ich, 'plz', plz(o.plz)); setze(ich, 'ort', o.ort);
    }
    setze(ich, 'geb', datum(p.geb)); setze(ich, 'tel', txt(p.tel));
    // Haushalt nur anlegen, solange in der Akte noch niemand dazugekommen ist
    if (neu) {
      if (s.adults === 2) a.personen.push({ rolle: 'partner', jn: {} });
      for (var i = 0; i < Math.min(12, Math.max(0, s.kids | 0) + Math.max(0, s.young | 0)); i++) a.personen.push({ rolle: 'kind', jn: {} });
    }
    kennungen(a);
    a.checkStand = eck; faktenEintragen(a, eck.fakten);
    if (s.wohnart === 'eigentum') setze(a, 'wohnen', 'eigentum'); else if (Number(s.miete) > 0) setze(a, 'wohnen', 'miete');
    if (s.warmwasser) setze(a, 'warmwasser', 'dezentral');
    return a;
  }
  // Was aus anderen Antworten schon sicher folgt oder fast immer gilt; je Seite beim Öffnen, immer sichtbar und änderbar
  // Merker _auto: { Feld: gefolgerter Wert }. Vor jedem Lauf werden unveränderte Folgerungen zurückgenommen und neu gezogen: Ändert sich Geburtsdatum,
  // Haushalt oder Wohnung, bleibt keine alte Annahme als vermeintlich eigene Antwort stehen. Eine abweichende eigene Antwort bleibt immer.
  function zurueck(o, halter) { var m = halter._auto || {}; Object.keys(m).forEach(function (k) { if (o[k] === m[k]) delete o[k]; }); }
  function annahme(o, halter, k, v) { if (!leerWert(o[k])) return; o[k] = v; (halter._auto = halter._auto || {})[k] = v; }
  var GSBESITZ = { bargeld: 'bargeld', giro: 'konto', onlinekonto: 'konto', verwahr: 'konto', spar: 'sparen', sparvertrag: 'sparen', bauspar: 'bausparen', wertpapier: 'wertpapiere', kfz: 'auto', privatvorsorge: 'altersvorsorge', vermSonst: 'sonstigesVermoegen' };
  function ausAntraegen(p) {
    var g = p.gs || {}, w = p.wbs || {}, l = [], geld = g.geld || {}, dazu = function (an, id, aus) { if (an) l.push([id, aus || 'sozialhilfe']); };
    dazu(g.behindert === 'ja', 'behinderung'); dazu(w.schwerbehindert === 'ja', 'behinderung', 'wbs'); dazu(g.schwanger === 'ja', 'schwanger'); dazu(g.ernaehrung === 'ja', 'ernaehrung'); dazu((geld.gewerbe || {}).da === 'ja', 'selbstJetzt'); dazu((geld.ehrenamt || {}).da === 'ja', 'ehrenamt'); dazu((geld.asylblg || {}).da === 'ja', 'asylblg');
    dazu(/^(pflicht|familie|rentner)$/.test(g.kvArt || ''), 'gesetzlich'); dazu(/^(freiwillig|privat|keine)$/.test(g.kvArt || ''), 'nichtPflicht'); if (p.arbeit === 'ja') dazu([].concat((p.kiz || {}).aus || []).some(function (x) { return x === 'kfz' || x === 'bahn'; }), 'fahrtkosten', 'kinderzuschlag'); return l;
  }
  // Woher kommt ein vorangetipptes „ja“? → [Antrag]; leer = eigene Antwort oder nicht aus einem anderen Antrag. person -1: Vermögen aller
  function vonAntrag(a, id, person, tag) {
    if (person >= 0) { var p = (a.personen || [])[person] || {}; return (p._auto || {})[id] === 'ja' && (p.jn || {})[id] === 'ja' ? ausAntraegen(p).filter(function (x) { return x[0] === id; }).map(function (x) { return x[1]; }) : []; }
    var v = a.vermoegen || {}; return (v._auto || {})[id] === 'ja' && v[id] === 'ja' && (a.personen || []).some(function (p, i) { var g = (p.gs || {}).vermoegen || {}; return blatt(p, i, tag) && Object.keys(GSBESITZ).some(function (x) { return GSBESITZ[x] === id && (g[x] || {}).da === 'ja'; }); }) ? ['sozialhilfe'] : [];
  }
  function folgern(a, tag, privat) {
    var pp = a.personen || [], allein = !pp.some(function (p) { return p.rolle === 'partner' || p.rolle === 'andere'; }), kind = false;
    zurueck(a, a); delete a._auto;
    pp.forEach(function (p) { p.jn = p.jn || {}; zurueck(p, p); zurueck(p.jn, p); delete p._auto; });
    pp.forEach(function (p, i) {
      var x = alter(p.geb, tag);
      if (i && p.rolle === 'kind') { if (x !== null && x < 18) { kind = true; if (x >= 15) annahme(p, p, 'familienstand', 'ledig'); } if (x !== null && x >= 7 && x < 15) annahme(p.jn, p, 'schueler', 'ja'); }
    });
    // Dieselbe Tatsache steht schon in einem anderen Antrag: angetippt zeigen, damit „Weiter“ daraus kein „nein“ macht. Gilt erst, wenn die Seite bestätigt ist
    pp.forEach(function (p, i) { var b = blatt(p, i, tag); if (!b) return; ausAntraegen(p).forEach(function (x) { var id = x[0]; if (jnFragen(p, b, tag).concat(b === 'KI' ? [] : EKJN).some(function (q) { return q[0] === id; })) annahme(p.jn, p, id, 'ja'); }); });
    var selbst = false;
    pp.forEach(function (p, i) {
      var b = blatt(p, i, tag); if (b !== 'HA' && b !== 'WEP') return;
      if (p.arbeit === 'ja') annahme(p.jn, p, 'angestellt5Jahre', 'ja'); if (jnVon(p.jn, 'selbstJetzt') === 'ja') annahme(p.jn, p, 'selbst5Jahre', 'ja'); // wer es jetzt ist, war es auch in den letzten 5 Jahren
      if (jnVon(p.jn, 'selbst5Jahre') === 'ja') selbst = true;
    });
    a.vermoegen = a.vermoegen || {}; zurueck(a.vermoegen, a.vermoegen); delete a.vermoegen._auto;
    // Vermögen aus der Sozialhilfe (Arten wie in src/fragen-bekannt.js ALSBESITZ); nur Menschen, für die das Jobcenter zusammen rechnet
    pp.forEach(function (p, i) { var g = (p.gs || {}).vermoegen; if (!g || !blatt(p, i, tag)) return; Object.keys(GSBESITZ).forEach(function (x) { if ((g[x] || {}).da === 'ja') annahme(a.vermoegen, a.vermoegen, GSBESITZ[x], 'ja'); }); });
    if (selbst) annahme(a.vermoegen, a.vermoegen, 'selbstImHaushalt', 'ja'); if (a.wohnen === 'eigentum') annahme(a.vermoegen, a.vermoegen, 'eigenheim', 'ja');
    if (allein && kind && !a.andereDa) annahme(pp[0].jn, pp[0], 'alleinerziehend', 'ja');
    pp.forEach(function (p, i) { if (elternteilWoanders(a, p, i, tag)) annahme(p.jn, p, 'elternteilAussen', 'ja'); });
    if (eigenesKonto(a, privat)) annahme(a.vermoegen, a.vermoegen, 'konto', 'ja');
    if (a.wohnen && pp.length > 1 && !a.andereDa) annahme(a, a, 'personenWohnung', String(pp.length)); // allein: fragen, Mitbewohner werden leicht vergessen
    return a;
  }
  // ---------- Bestätigen: Jede Seite muss einmal mit „Weiter“ bestätigt sein (Prüfer-Funde 25.12.2026) ----------
  // Fehlerart „Angenommenes ungesehen im Antrag“: Angaben aus Check, Ausweis oder Folgerung gelten erst, wenn die Person ihre Seite gesehen hat. Gemerkt wird, worauf
  // die Seite beruhte; ändert sich das (Person dazu oder weg, Geburtsdatum, Wohnen, Arbeit …), ist sie wieder offen.
  function grundlage(a, seite, tag) {
    var pp = a.personen || [], g = pp.map(function (p, i) { return [p.id || '', p.rolle, datum(p.geb), blatt(p, i, tag)]; }); // Kennung: Tausch bei gleicher Zahl; blatt: Kind wird 15 oder 25
    if (seite === 'haushalt' || seite === 'beginn') return '-';
    if (seite === 'aufenthalt') g = [g, pp.map(fremd)];
    if (seite === 'wohnen') { var wo = wohnort(a); g = [g, wo.ohne ? 'ohne' : gl().schluessel(wo)]; } // andere Anschrift: Miete und Kosten noch einmal zeigen
    if (seite === 'familie' || seite === 'lage' || seite === 'gesundheit') g = [g, pp.map(function (p) { return [p.familienstand || '', p.beziehung || '']; }).filter(function () { return seite !== 'familie'; })];
    if (seite === 'frueher') g = [g, pp.map(function (p) { return [p.arbeit || '', jnVon(p.jn, 'selbstJetzt')]; })];
    if (seite === 'vermoegen') g = [g, a.wohnen || '', pp.map(function (p) { return jnVon(p.jn, 'selbst5Jahre'); })];
    return JSON.stringify(g);
  }
  // Merker _gesehen: { Feld: gefolgerter Wert }, der beim Bestätigen seiner Seite dastand. Nur solche Folgerungen nimmt „Deine Formulare“ ohne neue Frage (src/hauptantrag-fragen.js nurEigenes, Test [vorbereitet-gleich])
  function autoSeite(k, art) { if (art === 'a') return 'wohnen'; if (art === 'vm') return 'vermoegen'; var q = JN.filter(function (x) { return x[0] === k; })[0]; return q ? (q[1] === 'person' ? 'adresse' : q[1]) : EKJN.some(function (x) { return x[0] === k; }) ? 'arbeit' : 'familie'; }
  function mitAuto(a, tu) { (a.personen || []).forEach(function (p, i) { if (p._auto) tu(p, 'p', i); }); if (a._auto) tu(a, 'a'); if ((a.vermoegen || {})._auto) tu(a.vermoegen, 'vm'); }
  function bestaetige(a, seite, tag) { wohnungMerken(a); (a.personen || []).concat(a, a.vermoegen || []).forEach(function (o) { var g = o._gesehen; if (g) Object.keys(g).forEach(function (k) { if (autoSeite(k, o === a ? 'a' : o === a.vermoegen ? 'vm' : 'p') === seite) delete g[k]; }); }); mitAuto(a, function (o, art) { Object.keys(o._auto).forEach(function (k) { if (autoSeite(k, art) === seite) (o._gesehen = o._gesehen || {})[k] = o._auto[k]; }); }); (a.gesehen = a.gesehen || {})[seite] = grundlage(a, seite, tag); if (a.checkNeu) a.checkNeu = a.checkNeu.filter(function (k) { return eckSeite(a, k, tag) !== seite; }); }
  function bestaetigt(a, seite, tag) { return !!a.gesehen && a.gesehen[seite] === grundlage(a, seite, tag); }
  // Besitz einer entfernten Person: a.besitz über die Kennung, a.autos über den Namen (dort steht nur Text). → das Entfernte, für „Rückgängig“ (besitzZurueck)
  function stapel() { return typeof PersonenStand !== 'undefined' ? PersonenStand : typeof require === 'function' ? require('./personen-stand.js') : null; }
  function besitzWeg(a, p) {
    var davor = JSON.parse(JSON.stringify(a)); davor.personen = davor.personen.filter(function (y) { return !p.id || y.id !== p.id; });
    // Name in jeder Reihenfolge und mit Zusatz („Demir, Emre“, „Partner Emre Demir“); nur die Rolle („meine Partnerin“) zählt bei der Partnerin oder dem Partner
    var ROLLE = /^(mein|meine|meinem|meiner|unser|unsere|unserem|unserer|herr|frau|mann|partner|partnerin|ehemann|ehefrau|lebensgefährte|lebensgefährtin|sohn|tochter|kind)$/, worte = function (v) { return txt(v).toLowerCase().split(/[\s,;()]+/).filter(Boolean); }, kern = function (v) { return worte(v).filter(function (w) { return !ROLLE.test(w); }).sort().join(' '); };
    var weg = { besitz: {}, autos: [] }, voll = kern(txt(p.vor) + ' ' + txt(p.nach)), vor = kern(p.vor), rest = (a.personen || []).filter(function (y) { return y !== p && y.id !== p.id; }), bleibt = rest.some(function (y) { return vor && kern(y.vor) === vor; }), gleich = rest.some(function (y) { return kern(txt(y.vor) + ' ' + txt(y.nach)) === voll; });
    Object.keys(a.besitz || {}).forEach(function (art) { var l = a.besitz[art]; if (!Array.isArray(l)) return; var ihre = l.filter(function (z) { return z && p.id && z.wem === p.id; }); if (ihre.length) { weg.besitz[art] = ihre; a.besitz[art] = l.filter(function (z) { return ihre.indexOf(z) < 0; }); } });
    if (Array.isArray(a.autos)) { weg.autos = a.autos.filter(function (z) { var t = (z || {}).wem, w = kern(t); return w ? (voll && w === voll && !gleich) || (vor && w === vor && !bleibt) : p.rolle === 'partner' && worte(t).some(function (x) { return /partner|ehe|lebensgef|^(mann|frau)$/.test(x); }); }); a.autos = a.autos.filter(function (z) { return weg.autos.indexOf(z) < 0; }); }
    // Auch der gemerkte Name auf der Karte (src/personen-stand.js) bleibt nicht liegen; eine offene Frage „Ist das eine andere Person?“ kommt mit „Rückgängig“ zurück
    weg.id = p.id; weg.stand = {}; Object.keys(a.personenStand || {}).forEach(function (b) { var s = a.personenStand[b], k = s.karten || {}; if (!p.id || !k[p.id]) return; weg.stand[b] = { karte: k[p.id], anders: !!(s.anders || {})[p.id] }; delete k[p.id]; if (s.anders) delete s.anders[p.id]; });
    if (stapel() && p.id) weg.geraeumt = stapel().entfernt(a, p.id, davor); // Antworten außerhalb der Karte
    return weg;
  }
  function besitzZurueck(a, weg) { if (!weg) return; if (weg.geraeumt) stapel().zurueckLegen(a, weg.geraeumt); Object.keys(weg.stand || {}).forEach(function (b) { var s = (a.personenStand || {})[b]; if (!s) return; (s.karten = s.karten || {})[weg.id] = weg.stand[b].karte; if (weg.stand[b].anders) (s.anders = s.anders || {})[weg.id] = true; }); Object.keys(weg.besitz).forEach(function (art) { a.besitz = a.besitz || {}; a.besitz[art] = (a.besitz[art] || []).concat(weg.besitz[art]); }); a.autos = (a.autos || []).concat(weg.autos); }
  // Weg zur Arbeit und Versicherungen gehören zu dem Menschen, der beim Eintragen auf der Karte stand (p.ekFuer); sonst gelten sie nicht mehr
  // → gleich | fremd | unklar; bei „unklar“ bleibt alles gespeichert, steht aber in keinem Vordruck, bis die Person antwortet (ekAntwort)
  function ekLage(p) { return p.fahrt || p.versicherungen ? passung(p.ekFuer, p) : 'gleich'; }
  function ekPruefen(p) { var x = ekLage(p); if (x === 'fremd') { delete p.fahrt; delete p.versicherungen; } if (x !== 'unklar') p.ekFuer = wer(p); return x; }
  function ekAntwort(p, gleich, a) { if (gleich) menschGleich(p, p.ekFuer); else menschNeu(a, p); p.ekFuer = wer(p); }
  // Haushalt geändert: Antworten, die am Haushalt hängen, neu fragen (sonst bliebe z. B. „alleinerziehend: nein“ nach dem Auszug des Partners)
  function haushaltGeaendert(a) {
    // Besitz von Menschen, die nicht mehr in der Akte stehen, bleibt nirgends liegen (Prüfer-Fund 27.12.2026: ging mit Name und Kontostand in die Weitergabe)
    var da = {}; (a.personen || []).forEach(function (p) { if (p.id) da[p.id] = true; }); Object.keys(a.besitz || {}).forEach(function (art) { if (Array.isArray(a.besitz[art])) a.besitz[art] = a.besitz[art].filter(function (z) { return z && (!z.wem || da[z.wem]); }); });
    (a.personen || []).forEach(function (p) { if (p.jn) delete p.jn.alleinerziehend; }); delete a.personenWohnung;
    // Weiterbewilligung: Diese Antworten gelten für alle im Haushalt. Kommt oder geht jemand, zeigt SoLo die Seiten noch einmal (Fund 25.12.2026: „Nein“ für ein Kind, nach dem niemand gefragt hatte)
    ['haushaltStimmt', 'wohnungStimmt', 'geldStimmt', 'anspruchStimmt', 'vermoegenStimmt', 'kinderEinkommen', 'kinderSozial'].forEach(function (k) { if (a.wba) delete a.wba[k]; });
    ['absetzung', 'vergangen'].forEach(function (k) { if (a.wba && a.wba[k] === 'nein') delete a.wba[k]; }); if (a.wba && String(a.wba.absehbar) === 'Keine') delete a.wba.absehbar; // „nichts geändert“ passt dann nicht mehr von selbst
    if (!(a.personen || []).some(function (p) { return p.rolle === 'kind' && p.kindergeld === 'ja'; })) autoWeg(a); leistungWeg(a); }
  // Maschinenlesbare Zeilen auf der Rückseite des Personalausweises oder Aufenthaltstitels (ICAO Doc 9303-5, 3 × 30 Zeichen) bzw. im Reisepass (9303-4, 2 × 44).
  // Prüfziffern (9303-3, Gewichte 7-3-1) müssen stimmen, sonst nichts übernehmen. Namen haben keine Prüfziffer und stehen ohne Umlaute da (Ä = AE):
  // deshalb namePruefen. Ausweisnummer und Bild werden nie zurückgegeben. Ergebnis null, wenn nicht sicher gelesen.
  function ausweis(text, tag) {
    var z = String(text || '').toUpperCase().split(/\r?\n/).map(function (l) { return l.replace(/[«‹]/g, '<').replace(/\s+/g, ''); });
    var pz = function (t) { var g = [7, 3, 1], n = 0; for (var i = 0; i < t.length; i++) { var c = t.charAt(i), w = c === '<' ? 0 : /\d/.test(c) ? +c : /[A-Z]/.test(c) ? c.charCodeAt(0) - 55 : -1; if (w < 0) return -1; n += w * g[i % 3]; } return n % 10; };
    var ok = function (t, c) { return /^\d$/.test(c) && pz(t) === +c; };
    var zahl0 = function (t) { return t.replace(/O/g, '0').replace(/[IL]/g, '1').replace(/S/g, '5').replace(/B/g, '8'); }; // nur in reinen Ziffernfeldern; die Prüfziffer entscheidet
    for (var i = 0; i < z.length; i++) {
      var td1 = z[i].length === 30 && /^\D/.test(z[i]) === false && z[i + 1] && z[i + 1].length === 30, l2 = null, namen = '', gebF, staatF, gueltigF, gesamt;
      if (td1 && z[i - 1] && z[i - 1].length === 30 && /^[IAC]/.test(z[i - 1])) {
        l2 = z[i]; gebF = zahl0(l2.slice(0, 7)); gueltigF = zahl0(l2.slice(8, 15)); staatF = l2.slice(15, 18); namen = z[i + 1];
        gesamt = z[i - 1].slice(5, 30) + gebF + gueltigF + l2.slice(18, 29); if (!ok(gesamt, zahl0(l2.charAt(29)))) continue;
      } else if (z[i].length === 44 && z[i - 1] && z[i - 1].length === 44 && /^P/.test(z[i - 1])) {
        l2 = z[i]; staatF = l2.slice(10, 13); gebF = zahl0(l2.slice(13, 20)); gueltigF = zahl0(l2.slice(21, 28)); namen = z[i - 1].slice(5);
        gesamt = l2.slice(0, 10) + gebF + gueltigF + l2.slice(28, 43); if (!ok(gesamt, zahl0(l2.charAt(43)))) continue;
      } else continue;
      if (!ok(gebF.slice(0, 6), gebF.charAt(6)) || !ok(gueltigF.slice(0, 6), gueltigF.charAt(6))) continue;
      var jj = +gebF.slice(0, 2), heute = +String(tag || '').slice(0, 4) || new Date().getFullYear(), jahr = Math.floor(heute / 100) * 100 + jj;
      var d = datum(gebF.slice(4, 6) + '.' + gebF.slice(2, 4) + '.' + jahr); if (!d || !datumLage(d, 'vor', tag || heute + '-12-31')) d = datum(gebF.slice(4, 6) + '.' + gebF.slice(2, 4) + '.' + (jahr - 100)); if (!d) continue;
      var t2 = namen.replace(/<+$/, '').split('<<'); if (t2.length !== 2 || !/^[A-Z<]+$/.test(t2[0] + t2[1])) continue;
      var schoen = function (n) { return n.split('<').filter(Boolean).map(function (w) { return w.charAt(0) + w.slice(1).toLowerCase(); }).join(' '); };
      return { nach: schoen(t2[0]), vor: schoen(t2[1]), geb: d, staat: STAAT[staatF.replace(/</g, '')] || '', namePruefen: /AE|OE|UE|SS/.test(namen), gekuerzt: !/<$/.test(namen) };
    }
    return null;
  }
  var STAAT = { D: 'deutsch', TUR: 'türkisch', SYR: 'syrisch', UKR: 'ukrainisch', AFG: 'afghanisch', IRQ: 'irakisch', IRN: 'iranisch', POL: 'polnisch', ROU: 'rumänisch', BGR: 'bulgarisch', ITA: 'italienisch', GRC: 'griechisch', HRV: 'kroatisch', RUS: 'russisch', SOM: 'somalisch', ERI: 'eritreisch', AUT: 'österreichisch', ESP: 'spanisch', FRA: 'französisch', HUN: 'ungarisch' };

  // ---------- Absender aller Schreiben (src/app.js person: Widerspruch, Mappe, Sachstand …) aus der Akte ----------
  // Nur die Person, die den Antrag stellt (personen[0]), nie Partner, Kind oder die gepflegte Person. Anschrift nur vollständig und nicht, solange die Umzugsfrage offen ist.
  // a.absender = { name, anschrift, geb: zuletzt von SoLo eingesetzter Wert, nein: { …: abgelehnter Wert } }. Steht im Absender genau dieser Wert, ist es keine eigene Angabe und folgt der Akte;
  // jede andere Angabe bleibt, bis die Person entscheidet. Leert sie ihn selbst, bleibt er leer.
  function absenderWerte(a) {
    var p = (a.personen || [])[0] || {}, o = wohnort(a), g = datum(p.geb); if (p.rolle !== 'ich') return {};
    return { name: txt(p.vor) && txt(p.nach) ? txt(p.vor + ' ' + p.nach) : '', nameLeer: !txt(p.vor) && !txt(p.nach), geb: g || '', gebLeer: !txt(p.geb),
      anschrift: !o.ohne && o.str && plz(o.plz) && o.ort && !umzugOffen(a) ? txt(o.str + ' ' + (o.nr === 'ohne' ? '' : o.nr)) + '\n' + txt(o.plz + ' ' + o.ort) : '', anschriftLeer: !!o.ohne || (!o.str && !o.ort) };
  }
  // ist = { name, strasse, ort, geb }. Ergebnis: setzen = still einzutragen, fragen = [{ feld, alt, neu }], geaendert = Merker neu (Akte speichern)
  function absenderAbgleich(a, ist) {
    var w = absenderWerte(a), m = a.absender || {}, vor = JSON.stringify(m), aus = { setzen: {}, fragen: [], geaendert: false }, G = gl();
    var hat = { name: txt(ist.name), geb: datum(txt(ist.geb).replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3.$2.$1')) || txt(ist.geb), anschrift: txt(ist.strasse) ? txt(ist.strasse) + '\n' + txt(ist.ort) : '' }; // nur PLZ und Ort (aus dem Check vorbelegt) ist noch keine Anschrift
    var gleich = function (f, x, y) { return G.text(x) === G.text(y) || (f === 'name' && /^[^,]+,[^,]+$/.test(x) && G.text(x.split(',').reverse().join(' ')) === G.text(y)); };
    var setze1 = function (f, v) { if (f === 'anschrift') { aus.setzen.strasse = v.split('\n')[0] || ''; aus.setzen.ort = v.split('\n')[1] || ''; } else aus.setzen[f] = v; if (v) m[f] = v; else delete m[f]; };
    // Andere Person statt Korrektur: kein Namensteil gleich, oder Name und Geburtsdatum anders (Antrag für jemand anderen, Akte umgeschrieben). Dann nie still folgen und nichts mischen: nur
    // nach dem Namen fragen; bei „So lassen“ bleiben auch Anschrift und Geburtsdatum
    var teileVon = function (v) { return v.split(/[\s,-]+/).map(G.text).filter(Boolean); }, nt = teileVon(w.name);
    if (hat.name && w.name && !gleich('name', hat.name, w.name) && (!teileVon(hat.name).some(function (x) { return nt.indexOf(x) >= 0; }) || (hat.geb && w.geb && hat.geb !== w.geb))) {
      if ((m.nein || {}).name !== w.name) aus.fragen.push({ feld: 'name', alt: hat.name, neu: w.name }); return aus;
    }
    ['name', 'anschrift', 'geb'].forEach(function (f) {
      var neu = w[f], alt = hat[f]; if (!neu) { if (w[f + 'Leer'] && m[f] && alt === m[f]) setze1(f, ''); return; }
      if (!alt) { if (m[f] !== neu) setze1(f, neu); return; } if (gleich(f, alt, neu)) return;
      if (alt === m[f]) setze1(f, neu); else if ((m.nein || {})[f] !== neu) aus.fragen.push({ feld: f, alt: alt, neu: neu });
    });
    if (JSON.stringify(m) !== vor) { a.absender = m; aus.geaendert = true; } return aus;
  }
  function absenderAntwort(a, frage, nehmen) { var m = a.absender = a.absender || {}; if (nehmen) m[frage.feld] = frage.neu; else (m.nein = m.nein || {})[frage.feld] = frage.neu; return a; }
  return { wohnungErste: wohnungErste, autoSeite: autoSeite, mitAuto: mitAuto, kindergeldOffen: kindergeldOffen, ausAnderen: ausAnderen, quelleMerken: quelleMerken, quelleGilt: quelleGilt, quelleMonat: quelleMonat, quelleUmzug: quelleUmzug, nichtMehr: nichtMehr, haushaltWeniger: haushaltWeniger, haushaltStimmt: haushaltStimmt, menschNeu: menschNeu, menschGleich: menschGleich, menschMerken: menschMerken, menschKennt: kennt, besitzWeg: besitzWeg, besitzZurueck: besitzZurueck, passung: passung, ekLage: ekLage, ekPruefen: ekPruefen, ekAntwort: ekAntwort, versichert: versichert, vonAntrag: vonAntrag, GSBESITZ: GSBESITZ, BESITZLISTE: BESITZLISTE, besitzZeilen: besitzZeilen, stand: stand, baujahr: baujahr, kmStand: kmStand, fahrt: fahrt, VERSICHERUNG: VERSICHERUNG, kgnr: kgnr, flaeche: flaeche, absenderWerte: absenderWerte, absenderAbgleich: absenderAbgleich, absenderAntwort: absenderAntwort, WOHNUNG: WOHNUNG, wohnort: wohnort, wohnortText: wohnortText, wohnungBisher: wohnungBisher, umzugOffen: umzugOffen, wohnungGilt: wohnungGilt, wohnungMerken: wohnungMerken, wohnungNeu: wohnungNeu, wohnungBestaetigt: wohnungBestaetigt, wohnungOhneMerker: wohnungOhneMerker, wohnungAngaben: wohnungAngaben, seit: seit, seitSetzen: seitSetzen, seitAlt: seitAlt, kindGeld: kindGeld, KINDERGELD: KINDERGELD, kindergeldFragen: kindergeldFragen, kindergeldAntwort: kindergeldAntwort, elternVon: elternVon, bekommtKindergeld: bekommtKindergeld, faktenAus: faktenAus, faktStand: faktStand, faktenOffen: faktenOffen, stimmtNicht: stimmtNicht, checkHinweise: checkHinweise, elternteilWoanders: elternteilWoanders, eigenesKonto: eigenesKonto, doppelt: doppelt, datumLage: datumLage, plz: plz, wer: wer, privatPassend: privatPassend, kennungen: kennungen, iban: iban, steuer: steuer, rente: rente, privatEintraege: privatEintraege, bestaetige: bestaetige, bestaetigt: bestaetigt, haushaltGeaendert: haushaltGeaendert, ausCheck: ausCheck, folgern: folgern, ausweis: ausweis, FRAGEN: FRAGEN, JN: JN, EKJN: EKJN, VMJN: VMJN, EINNAHMEN: EINNAHMEN, FAM: FAM, blatt: blatt, leer: leer, fehlende: fehlende, formulare: formulare, widersprueche: widersprueche, eintraege: eintraege, vonHand: vonHand, alter: alter, datum: datum, betrag: betrag };
})();
if (typeof module !== 'undefined') module.exports = Akte;
