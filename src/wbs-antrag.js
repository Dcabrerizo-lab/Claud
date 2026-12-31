// Wohnberechtigungsschein (WBS) aus der Haushaltsakte. Auftrag David 25.12.2026: möglichst für ganz Deutschland.
// Landesvordruck vorhanden (BE, BY, BB, BW, RP) → ausfüllen; sonst datenblatt(): dieselben Angaben geordnet zum Abschreiben oder Beilegen. Felder: src/wbs-felder.js.
// Fragen und Wortlaut am 25.12.2026 aus den amtlichen PDFs gelesen (docs/VORDRUCKE-LAENDER.md). Grundsätze wie src/akte.js: nie raten; offene Frage nie „nein“;
// Personenkreise nur bei ausdrücklicher Antwort; nie Unterschrift, Ort und Datum oder Einwilligung. Fragt ein Land etwas anderes, hat es eine eigene Frage (Endung BB, BE, RP …).
// Antworten: a.wbs[id] (Haushalt), a.wbs.kreis[id] (Personenkreise), p.wbs[id] (je Person). Einnahmen: BB und Datenblatt aus p.brutto (Wohngeld); BE p.wbs.einnahmen = [{ b: 1…18, art, jahr, monat }] oder p.wbs.keineEinnahmen
// OBERFLÄCHE: Die Stand-Frage („Sind deine Angaben noch aktuell?“, bestaetige()) muss die gespeicherten Beträge und Angaben zeigen; ein bloßes „Ja“ ohne Ansicht bestätigt Ungesehenes.
var WbsAntrag = (function () {
  'use strict';
  /* global Akte, PersonenStand, WohngeldAntrag, WbsFelder */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var W = function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('./wohngeld-antrag.js') : null; }, F = function () { return typeof WbsFelder !== 'undefined' ? WbsFelder : node ? require('./wbs-felder.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };
  var LAENDER = ['BE', 'BY', 'BB', 'BW', 'RP'], land = function (l) { return LAENDER.indexOf(l) >= 0 ? l : 'DB'; };
  // STAND: a.wbs.stand (bestaetige()) gilt nur im Kalendermonat; danach sind Einkommen und andere Veränderliche (WECHSELND) nicht eintragbar → fehlende 'stand', grund 'veraltet'
  // Ohne feste Wohnung: Fragen zur Wohnung und Anschrift entfallen
  var ohne = function (a, l) { var w = a.wbs || {}; return l === 'BE' ? w.statusBE === 'ohne' : w.ohneWohnung === 'ja' || (l === 'DB' && w.ohneWohnung == null && w.statusBE === 'ohne'); }; // Blatt für Berlin: Dort heißt die Frage statusBE
  var ist = function (id, w) { return function (a) { return (a.wbs || {})[id] === w; }; };
  var mieter = function (a) { return /^(haupt|unter|eltern)$/.test((a.wbs || {}).statusBE); };
  // [id, Seite, Vordrucke, Art, wenn, Zusätze]. Art: jn, text, vorDatum, nachDatum, betrag, menge oder Liste. frei: Vordruck nennt die Angabe freiwillig → vonHand statt fehlende.
  // hand: bei „ja“ fragt der Vordruck Einzelheiten → vonHand 'zu:<id>'. name: Zeile im Datenblatt
  var HAUS = [
    ['ohneWohnung', 'wbsWohnung', 'BY BB BW RP DB', 'jn', null, { name: 'Ohne feste Wohnung' }], ['alleHier', 'wbsWohnung', 'BE BB', 'jn', function (a) { return W().hier(a).length > 1; }], ['statusBE', 'wbsWohnung', 'BE', ['haupt', 'unter', 'eltern', 'eigentum', 'ohne']], ['hauptmieter', 'wbsWohnung', 'BE', 'text', mieter],
    ['statusBB', 'wbsWohnung', 'BB', ['haupt', 'unter', 'elternBB', 'mitwohnend', 'heim', 'keins']], ['vermieterArt', 'wbsWohnung', 'BB', ['privat', 'kommunal', 'gesellschaft', 'genossenschaft']],
    ['sozialwohnung', 'wbsWohnung', 'BE BY BW DB', 'jn', null, { name: 'Jetzige Wohnung ist eine Sozialwohnung' }], ['gefoerdertBB', 'wbsWohnung', 'BB', 'jn'], ['wohntSeit', 'wbsWohnung', 'BE', 'vorDatum', null, { frei: 'BE' }], ['angemeldetSeit', 'wbsWohnung', 'BY DB', 'vorDatum', null, { name: 'Dort angemeldet seit' }],
    ['zimmer', 'wbsWohnung', 'BE BY BB BW DB', 'menge', function (a, l) { return l !== 'BW' || (a.wbs || {}).sozialwohnung === 'ja'; }, { frei: 'BE', name: 'Wohnräume' }], ['flaeche', 'wbsWohnung', 'BE BY BB BW DB', 'menge', function (a, l) { return l !== 'BW' || (a.wbs || {}).sozialwohnung === 'ja'; }, { frei: 'BE', name: 'Wohnfläche in m²' }],
    ['kaltmiete', 'wbsWohnung', 'BB DB', 'betrag', null, { name: 'Kaltmiete im Monat (Euro)' }], ['warmmiete', 'wbsWohnung', 'BB DB', 'betrag', null, { name: 'Warmmiete im Monat (Euro)' }], ['mieteBW', 'wbsWohnung', 'BW', 'betrag', ist('sozialwohnung', 'ja')],
    ['heizung', 'wbsWohnung', 'BE', ['sammel', 'ofen'], null, { frei: 'BE' }], ['etage', 'wbsWohnung', 'BE', 'text', null, { frei: 'BE' }], ['aufzug', 'wbsWohnung', 'BE', 'jn', null, { frei: 'BE' }],
    ['aussicht', 'wbsNeu', 'BY BB DB', 'jn', null, { name: 'Bestimmte geförderte Wohnung in Aussicht' }], ['wunschAnschrift', 'wbsNeu', 'BY BB DB', 'text', ist('aussicht', 'ja'), { name: 'Anschrift dieser Wohnung' }], ['wunschVermieter', 'wbsNeu', 'BY BB DB', 'text', ist('aussicht', 'ja'), { name: 'Vermieter dieser Wohnung' }], ['wunschAb', 'wbsNeu', 'BB', 'nachDatum', ist('aussicht', 'ja')],
    ['wunschZimmer', 'wbsNeu', 'BY BB', 'menge', ist('aussicht', 'ja')], ['wunschFlaeche', 'wbsNeu', 'BY BB', 'menge', ist('aussicht', 'ja')],
    ['raumbedarf', 'wbsNeu', 'BE BY BB BW DB', 'jn', null, { name: 'Zusätzlicher Raum nötig' }], ['raumSpaeter', 'wbsNeu', 'BB', 'jn'], ['barrierefrei', 'wbsNeu', 'BB DB', 'jn', null, { name: 'Barrierefreie Wohnung nötig' }],
    ['raumGrund', 'wbsNeu', 'BE BY BB BW DB', 'text', function (a, l) { var w = a.wbs || {}; return w.raumbedarf === 'ja' || (l === 'BB' && w.raumSpaeter === 'ja') || (/BB|DB/.test(l) && w.barrierefrei === 'ja'); }, { name: 'Begründung' }], ['behindertengerecht', 'wbsNeu', 'BY', 'jn'], ['behindertengerechtGrund', 'wbsNeu', 'BY', 'text', ist('behindertengerecht', 'ja')],
    ['dringend', 'wbsNeu', 'BY BB DB', 'jn', null, { name: 'Antrag ist dringend' }], ['dringendGrund', 'wbsNeu', 'BY BB DB', 'text', ist('dringend', 'ja'), { name: 'Warum dringend' }], ['bedarfBE', 'wbsNeu', 'BE', 'jn'], ['bedarfGrundBE', 'wbsNeu', 'BE', 'text', ist('bedarfBE', 'ja')],
    ['wbs12', 'wbsHaushalt', 'BE', 'jn'], ['bescheidAn', 'wbsHaushalt', 'BE', ['mich', 'bevollmaechtigt', 'postanschrift']], ['rollstuhlBE', 'wbsHaushalt', 'BE', 'jn'], ['zweckBY', 'wbsNeu', 'BY', ['erteilung', 'benennung', 'unklar']], ['dauerhaft', 'wbsHaushalt', 'BY', 'jn'], ['nebenwohnsitz', 'wbsHaushalt', 'BY', 'jn'], ['nebenSeit', 'wbsHaushalt', 'BY', 'vorDatum', ist('nebenwohnsitz', 'ja')], ['nebenOrt', 'wbsHaushalt', 'BY', 'text', ist('nebenwohnsitz', 'ja')],
    ['wohneigentum', 'wbsHaushalt', 'BY', 'jn'], ['eigentumSeit', 'wbsHaushalt', 'BY', 'vorDatum', ist('wohneigentum', 'ja')], ['eigentumOrt', 'wbsHaushalt', 'BY', 'text', ist('wohneigentum', 'ja')], ['schwanger', 'wbsHaushalt', 'BE BY BB BW RP DB', 'jn', null, { name: 'Jemand im Haushalt ist schwanger' }], ['entbindung', 'wbsHaushalt', 'BE BY BB BW RP DB', 'termin', ist('schwanger', 'ja'), { name: 'Voraussichtlicher Geburtstermin' }], ['alleinKind', 'wbsHaushalt', 'RP', 'jn'], ['rollstuhlRP', 'wbsHaushalt', 'RP', 'jn'],
    ['alleLeistung', 'wbsGeld', 'RP', 'jn', null, { hand: 1 }], ['vermoegenRP', 'wbsGeld', 'RP', 'jn', null, { hand: 1 }],
    ['beantragt', 'wbsGeld', 'BB', 'jn', null, { hand: 1 }], ['einmaligBB', 'wbsGeld', 'BB', 'jn', null, { hand: 1 }], ['aendernBB', 'wbsGeld', 'BB', 'jn', null, { hand: 1 }], ['werbungBB', 'wbsGeld', 'BB', 'jn', null, { hand: 1 }], ['minijobBB', 'wbsGeld', 'BB', 'jn', null, { hand: 1 }], ['betreuungBB', 'wbsGeld', 'BB', 'jn', null, { hand: 1 }], ['betreuungDritteBB', 'wbsGeld', 'BB', 'jn', null, { hand: 1 }], ['betreuungAntrag', 'wbsGeld', 'BB', 'jn'],
    ['vermoegen60', 'wbsGeld', 'BB', 'jn'], ['beitragKV', 'wbsGeld', 'BB', 'jn'], ['beitragFKV', 'wbsGeld', 'BB', 'jn', null, { hand: 1 }], ['beitragRV', 'wbsGeld', 'BB', 'jn'], ['beitragFRV', 'wbsGeld', 'BB', 'jn', null, { hand: 1 }], ['alleinErwerb', 'wbsGeld', 'BB', 'jn', null, { hand: 1 }], ['unterhaltBB', 'wbsGeld', 'BB', 'jn', null, { hand: 1 }]
  ];
  // Personenkreise im Wortlaut des Vordrucks, je Land eigene Fragen
  var KREISE = {
    BY: ['BY_kinder3', 'BY_kinder', 'BY_allein', 'BY_schwanger', 'BY_alt', 'BY_notstand', 'BY_gdb50', 'BY_ehe'], BB: ['BB_schwanger', 'BB_kinder', 'BB_azubi', 'BB_allein', 'BB_alt', 'BB_gdb50'],
    BW: ['BW_wohnsitzlos', 'BW_haft', 'BW_sucht', 'BW_allein', 'BW_kinder3', 'BW_jung', 'BW_aussiedler'], DB: ['DB_allein', 'DB_kinder3', 'DB_alt', 'DB_notstand'], BE: [], RP: []
  }; // BW: „freiwillig“ → offene Frage steht in vonHand
  var KREISNAME = { DB_allein: 'Alleinerziehend', DB_kinder3: 'Drei oder mehr Kinder', DB_alt: 'Ältere Person ab 60 Jahren im Haushalt', DB_notstand: 'Wohnungsnot (zum Beispiel keine eigene Wohnung, Kündigung)' };
  var ein = function (p) { return Array.isArray(p.brutto) && p.brutto.length; }, sb = function (p) { return (p.wbs || {}).schwerbehindert === 'ja'; };
  var STUFE = ['pflicht', 'freiwillig', 'nein'];
  // Je Person: [id, Vordrucke, Art, wenn, Einzelheiten von Hand bei „ja“]
  var PERSON = [
    ['einkuenfte', 'BE BY', 'jn'], ['eheSeit', 'BE', 'vorDatum', function (p) { return /^(verheiratet|eingetragen)$/.test(p.familienstand); }], ['schwerbehindert', 'BE BB RP DB', 'jn'], ['gdb', 'BE BB RP DB', 'gdb', sb], ['ausweisSeit', 'BB', 'vorDatum', function (p) { return sb(p) && +p.wbs.gdb >= 50; }], ['haeuslichPflege', 'BE', 'jn'], ['pflege', 'RP DB', 'jn'], ['pflegegrad', 'RP DB', 'grad', function (p) { return (p.wbs || {}).pflege === 'ja'; }],
    ['taetigkeit', 'BB', 'text', function (p) { return /^(an|be|se)$/.test(p.erwerb); }],
    ['steuern', 'BE BB DB', 'jn', function (p, l) { return l === 'BE' || ein(p); }], ['rv', 'BE BB DB', STUFE, function (p, l) { return l === 'BE' || ein(p); }], ['kv', 'BE BB DB', STUFE, function (p, l) { return l === 'BE' || ein(p); }],
    ['selbst', 'BE', 'jn', null, 1], ['einmalig', 'BE', 'jn', null, 1], ['aendern', 'BE', 'jn', null, 1], ['eigentum', 'BE', 'jn'], ['vermoegen', 'BE', 'jn', null, 1], ['werbung', 'BE', 'jn', null, 1], ['betreuung', 'BE', 'jn', null, 1], ['betreuungDritte', 'BE', 'jn', null, 1], ['uhEx', 'BE', 'jn', null, 1], ['uhAussen', 'BE', 'jn', null, 1], ['uhAndere', 'BE', 'jn', null, 1], ['kindergeld', 'BE', 'jn']
  ];
  // Kann sich bis zu einem späteren Antrag ändern. Dazu alle Haushaltsfragen der Seite wbsGeld und p.brutto
  // Alles zur jetzigen Wohnung hängt außerdem an der Anschrift: a.wbs.wohnung = Anschrift beim Beantworten (merkeWohnung()). Weicht sie ab: nichts davon eintragen, fehlende 'umgezogen' → wohnungNeu(a, andere) wie beim Wohngeld
  var WOHNUNG = HAUS.filter(function (q) { return q[1] === 'wbsWohnung' && q[0] !== 'ohneWohnung'; }).map(function (q) { return q[0]; }).concat('ausstattung');
  var WECHSELND = { haushalt: ['wbs12', 'schwanger', 'entbindung', 'nochNichtGeboren', 'kreis', 'rollstuhlBE', 'rollstuhlRP', 'alleinKind'].concat(WOHNUNG), person: ['taetigkeit', 'einkuenfte', 'einnahmen', 'keineEinnahmen', 'steuern', 'rv', 'kv', 'selbst', 'einmalig', 'aendern', 'vermoegen', 'werbung', 'betreuung', 'betreuungDritte', 'uhEx', 'uhAussen', 'uhAndere', 'kindergeld'] };
  var EKBE = ['steuern', 'rv', 'kv', 'selbst', 'einmalig', 'aendern', 'eigentum', 'vermoegen', 'werbung', 'betreuung', 'betreuungDritte', 'uhEx', 'uhAussen', 'uhAndere', 'kindergeld']; // stehen in der Einkommenserklärung (BauWohn 504)
  var ARTEN = ['Ausbildungsvergütung', 'Ausländische Einkünfte', 'BAföG/BAB/Stipendium', 'Gewerbe/selbstständige Arbeit', 'Kapitalvermögen', 'Land- und Forstwirtschaft', 'Elterngeld/Mutterschaftsgeld', 'Gehalt/Lohn (brutto)', 'Geld von anderen Personen', 'Krankengeld', 'Kurzarbeitergeld', 'Rente/Pension (brutto)', 'Sachleistungen', 'Sozialleistungen', 'Unterhalt/Unterhaltsvorschuss', 'Vermietung/Verpachtung', 'Weihnachts-/Urlaubsgeld', 'Sonstiges'];
  var FS = { ledig: 'ledig', verheiratet: 'verheiratet', getrennt: 'getrennt lebend', eingetragen: 'eingetr. Lebenspartnerschaft', geschieden: 'geschieden', verwitwet: 'verwitwet', gemeinschaft: 'nichteheliche Lebensgemeinschaft' };
  var paarOffen = function (p) { return !FS[p.familienstand] && p.familienstand !== 'aufgehoben'; };
  var ERWERB = { an: 'Arbeitnehmer/in', be: 'Beamtin/Beamter', se: 'selbstständig', az: 'Studium/Ausbildung', re: 'Rentner/in', al: 'arbeitslos', so: 'nicht erwerbstätig' };

  // ---------- Werte ----------
  function lies(art, v, tag) {
    var K = A(), t = txt(v); if (Array.isArray(art)) return art.indexOf(v) >= 0 ? v : '';
    if (art === 'jn') return jn(v); if (art === 'betrag') return K.betrag(v); if (art === 'vorDatum') return K.datumLage(v, 'vor', tag); if (art === 'nachDatum') return K.datumLage(v, 'nach', tag);
    if (art === 'termin') { var g = K.datum(v); if (!g || !tag) return ''; g = g.split('.'); return new Date(Date.UTC(+g[2], g[1] - 1, +g[0] + 28)) >= new Date(tag + 'T00:00:00Z') ? g.join('.') : ''; } if (art === 'menge') { t = t.replace(/\s*(m²|qm)$/i, ''); return /^\d{1,3}(,\d{1,2})?$/.test(t) && parseFloat(t.replace(',', '.')) > 0 ? t : ''; }
    if (art === 'gdb') return /^([5-9]0|100)$/.test(t) ? t : ''; if (art === 'grad') return /^[1-5]$/.test(t) ? t : ''; return t;
  }
  function gilt(q, a, l) { return q[2].split(' ').indexOf(l) >= 0 && (!q[4] || q[4](a, l)) && !(q[1] === 'wbsWohnung' && ohne(a, l) && !/^(ohneWohnung|alleHier|statusBE)$/.test(q[0])); }
  function hw(a, id, tag) { var q = HAUS.filter(function (x) { return x[0] === id; })[0], w = a.wbs || {}, v = lies(q[3], w[id], tag); if (id === 'vermoegen60' && w.vermoegenN && w.vermoegenN !== alle(a).length) return ''; return v; } // Größe aus dem Wohngeld: src/fragen-bekannt.js zeigt sie an der Frage, übernommen wird sie erst mit der Bestätigung
  // Hochzeitstag gehört zu einer bestimmten Ehe: eheMit = Kennung der Partnerin/des Partners beim Beantworten
  function eheAlt(a, p) { var m = (p.wbs || {}).eheMit, pa = (a.personen || []).filter(function (y) { return y !== p && (y.rolle === 'partner' || y.rolle === 'ich'); })[0]; return !!m && (!pa || pa.id !== m); }
  function pw(p, id, l, tag) { var q = PERSON.filter(function (x) { return x[0] === id; })[0]; return !q[3] || q[3](p, l) ? lies(q[2], (p.wbs || {})[id], tag) : ''; }
  function mitglieder(a) { return (a.personen || []).filter(function (p, i) { return i && (p.rolle === 'partner' || p.rolle === 'kind'); }); }
  function alle(a) { return [(a.personen || [])[0] || {}].concat(mitglieder(a)); }
  function fs(p, tag) { if (FS[p.familienstand]) return p.familienstand; var x = p.rolle === 'kind' ? A().alter(p.geb, tag) : null; return x !== null && x < 15 ? 'ledig' : ''; }
  function zu(p, ich) {
    if (p.rolle === 'partner') return paarOffen(ich) || paarOffen(p) ? '' : ich.familienstand === 'verheiratet' && p.familienstand === 'verheiratet' ? 'Ehepartner' : ich.familienstand === 'eingetragen' && p.familienstand === 'eingetragen' ? 'eingetr. Partner' : 'Partner/in';
    if (p.beziehung === 'geschwister') return { geschwister: 'Geschwister', neffe: 'Nichte/Neffe' }[p.geschwisterArt] || ''; return { leiblich: 'Kind', partnerkind: 'Kind Partner/in' }[p.beziehung] || '';
  }
  var nachVor = function (p) { return txt(p.nach) && txt(p.vor) ? txt(p.nach) + ', ' + txt(p.vor) : ''; };
  function anschrift(p) { return (p.jn || {}).keinWohnsitz === 'ja' ? null : p.imAusland === 'ja' ? (txt(p.auslandAnschrift) ? [txt(p.auslandAnschrift), ''] : null) : txt(p.str) && txt(p.nr) && A().plz(p.plz) && txt(p.ort) ? [txt(p.str) + ' ' + txt(p.nr), A().plz(p.plz) + ' ' + txt(p.ort)] : null; }
  function bruttoOk(p) { return ein(p) && p.brutto.every(function (x) { return txt(x.art) && A().betrag(W().betragVon(x, true)) && W().TURNUS[W().turnusVon(x, true)]; }); }
  function ekBE(p) { var l = (p.wbs || {}).einnahmen; return Array.isArray(l) ? l : []; }
  function ekOk(x) { return !!ARTEN[x.b - 1] && !!A().betrag(x.jahr) && !!A().betrag(x.monat); }
  var deutsch = function (p) { return /^deutsch/i.test(txt(p.staat)); };
  var andere = function (a) { return (a.personen || []).some(function (p) { return p.rolle === 'andere'; }); };
  // Ein sicheres „ja“ genügt; „nein“ nur, wenn alle im Haushalt gefragt sind (andere Personen fragt SoLo nicht)
  function sb50(a, l, tag) { var w = alle(a).map(function (p) { var v = pw(p, 'schwerbehindert', l, tag); return v === 'ja' ? (pw(p, 'gdb', l, tag) ? 'ja' : '') : v; }); return w.indexOf('ja') >= 0 ? 'ja' : w.indexOf('') >= 0 || andere(a) ? '' : 'nein'; }
  // Antwort passt nicht zum erfassten Haushalt → fehlende 'widerspruch' und kein Kreuz
  function streit(a, k, tag) {
    var pp = a.personen || [], alt = function (p) { return A().alter(p.geb, tag); }, kinder = pp.filter(function (p) { return p.rolle === 'kind'; }), partner = pp.filter(function (p) { return p.rolle === 'partner'; }), bald = (a.wbs || {}).schwanger === 'ja', jung = kinder.filter(function (p) { var x = alt(p); return x === null || x <= 18; }).length;
    if (/_allein$|^alleinKind$|^alleinErwerb$/.test(k)) return partner.length > 0 || !(kinder.length || bald || andere(a));
    if (/_kinder3$/.test(k)) return !andere(a) && (k === 'BW_kinder3' ? jung : kinder.length) + (bald ? 2 : 0) < 3; // Zwillinge möglich
    if (/_kinder$/.test(k)) return !kinder.length && !bald && !andere(a);
    if (k === 'BW_jung') return [pp[0] || {}].concat(partner).some(function (p) { var x = alt(p); return x !== null && x >= 40; }) || !jung;
    if (/_alt$/.test(k)) return !andere(a) && alle(a).every(function (p) { var x = alt(p); return x !== null && x < 60; }); if (/_schwanger$/.test(k)) return (a.wbs || {}).schwanger === 'nein'; return false;
  }
  // Schwangerschaft: '' keine oder offen, 'ja' Termin kommt noch (oder fehlt), 'frage' Termin bis 4 Wochen vorbei → „noch nicht geboren?“, 'vorbei' geboren oder Termin länger her
  function bauch(a, tag) {
    var w = a.wbs || {}, d = A().datum(w.entbindung); if (w.schwanger !== 'ja') return ''; if (!d || !tag || d.split('.').reverse().join('-') >= tag) return 'ja';
    return !lies('termin', d, tag) || w.nochNichtGeboren === 'nein' ? 'vorbei' : w.nochNichtGeboren === 'ja' ? 'ja' : 'frage';
  }
  function kreis(a, k, tag) { var v = jn(((a.wbs || {}).kreis || {})[k]); return v === 'ja' && streit(a, k, tag) ? '' : v; }
  function einkStreit(p) { var w = p.wbs || {}, e = ekBE(p).length > 0; return (e && (w.keineEinnahmen === true || w.einkuenfte === 'nein')) || (w.keineEinnahmen === true && w.einkuenfte === 'ja'); }
  var STATUS = /^(beantragen|beziehe|andere|nein)$/, kinderListe = function (a) { return (a.personen || []).filter(function (p, i) { return i && p.rolle === 'kind'; }); };

  // ---------- Stand (Muster src/kinderzuschlag-antrag.js) ----------
  // Anderer Mensch auf derselben Karte (src/personen-stand.js): seine Antworten sind weg, „verheiratet seit“ gehört zu beiden; was für den ganzen Haushalt gilt, erst nach „Stimmen diese Angaben noch?“
  // Anderer Mensch auf einer Karte: Stehen bleibt nur, was die jetzige oder die gewünschte Wohnung beschreibt. Alles andere kann an einem Menschen hängen (schwanger, Termin, Personenkreise, Rollstuhl, Eigentum, Geld …): weg und neu gefragt (Fund 28.12.2026, test/test-person-felder.js)
  var ZUR_WOHNUNG = WOHNUNG.concat('stand', 'standFuer', 'zu', 'wohnung', 'ohneWohnung', 'zweckBY', 'aussicht', 'wunschAnschrift', 'wunschVermieter', 'wunschAb', 'wunschZimmer', 'wunschFlaeche').filter(function (k) { return !/^(hauptmieter|alleHier)$/.test(k); }), VON_MIR = ['statusBE', 'statusBB', 'wohntSeit', 'angemeldetSeit'];
  var BEREICHE = [{ bereich: 'wbs', alt: function (a) { return [a.wbs]; }, weg: function (a, w) { (a.personen || []).forEach(function (p, i) { if (w.karten.indexOf(p.id) >= 0) delete p.wbs; else if (p.wbs && (!i || p.rolle === 'partner') && (w.partner || w.karten.indexOf(a.personen[0].id) >= 0)) delete p.wbs.eheSeit; }); if ((w.karten.length || w.fort) && a.wbs) { var ich = w.karten.indexOf((a.personen[0] || {}).id) >= 0; Object.keys(a.wbs).forEach(function (k) { if (ZUR_WOHNUNG.indexOf(k) < 0 || (ich && VON_MIR.indexOf(k) >= 0)) delete a.wbs[k]; }); if (a.wbs.stand) a.wbs.standFuer = 'anders'; } } }];
  function aufraeumen(a) { if ((a.personen || []).length) { A().kennungen(a); PS().aufraeumen(a, BEREICHE); } merkeWohnung(a); return a; }
  function bestaetige(a, tag) { var w = a.wbs = a.wbs || {}; w.stand = tag; w.standFuer = W().haushaltKennung(a); } // Oberfläche: „Sind deine Angaben zu Einkommen und Haushalt noch aktuell?“ → ja
  // Kopie ohne Veraltetes: Was nicht da ist, kann nirgends eingetragen werden. Geburtstermin vorbei und nicht bestätigt, dass das Kind noch kommt → auch „schwanger“ gilt nicht mehr
  // Anderer Haushalt: Auch Gründe (mehr Räume, barrierefrei, dringend) und Personenkreise meinten die alten Menschen. Es bleibt nur „ohne Wohnung“, davon hängt ab, ob eine Anschrift eingetragen wird
  function aktuell(a, tag) {
    a = PS().passend(a, BEREICHE); var w = a.wbs || {}, neu = W().haushaltNeu(w, a), gut = W().standGut(w, a, tag), vorbei = /^(vorbei|frage)$/.test(bauch(a, tag)), ab = wohnungAb(a) || (W().auslandStreit(a) && !ohne(a, 'BE') && !ohne(a, 'DB')), obdach = w.statusBE === 'ohne'; if (gut && !vorbei && !ab) return a;
    var b = JSON.parse(JSON.stringify(a)), weg = function (o, l) { if (o) l.forEach(function (k) { if (k !== 'statusBE' || !obdach) delete o[k]; }); }; if (ab) { weg(b.wbs, WOHNUNG); delete b.personenWohnung; } if (!gut || vorbei) { weg(b.wbs, ['schwanger', 'entbindung']); weg((b.wbs || {}).kreis, ['BY_schwanger', 'BB_schwanger']); } if (gut) return b; delete b.wg; delete b.personenWohnung;
    weg(b.wbs, WECHSELND.haushalt.concat(HAUS.filter(function (q) { return q[1] === 'wbsGeld'; }).map(function (q) { return q[0]; }))); (b.personen || []).forEach(function (p) { weg(p, ['brutto', 'bruttoKeine', 'erwerb']); weg(p.wbs, WECHSELND.person); if (neu) delete p.wbs; }); if (neu) Object.keys(b.wbs).forEach(function (k) { if (!/^(stand|standFuer|wohnung)$/.test(k) && !(k === 'statusBE' && obdach) && !(k === 'ohneWohnung' && w.ohneWohnung === 'ja')) delete b.wbs[k]; }); return b;
  }
  function wohnungAb(a) { var w = a.wbs || {}; return w.wohnung === '' || ohne(a, 'BE') || ohne(a, 'DB') ? false : w.wohnung ? !W().gleich(w.wohnung, W().akteAnschrift(a)) : WOHNUNG.some(function (k) { return w[k] !== undefined; }); }
  function merkeWohnung(a, neu) { var w = a.wbs || {}; if (w.wohnung === '' || (neu && w.wohnung === undefined && !wohnungAb(a))) w.wohnung = W().akteAnschrift(a); }
  function wohnungNeu(a, andere) { if (andere) { WOHNUNG.forEach(function (k) { delete a.wbs[k]; }); W().bewohnerWeg(a); delete a.wbs.wohnung; } else a.wbs.wohnung = W().akteAnschrift(a); }
  // Text auf n Zeilen verteilen; null = passt nicht (dann von Hand, nie halb eintragen)
  function zeilen(v, n, je) { var aus = [''], w = txt(v).split(' '); for (var i = 0; i < w.length; i++) { var z = aus[aus.length - 1]; if ((z ? z + ' ' : '').length + w[i].length <= je) aus[aus.length - 1] = z ? z + ' ' + w[i] : w[i]; else if (w[i].length <= je && aus.length < n) aus.push(w[i]); else return null; } return aus; }

  // ---------- Was noch fehlt: [{ id, seite, person?, grund? }]; land ohne Vordruck → Fragen für das Datenblatt ----------
  function fehlende(a, tag, l) {
    l = land(l); var aus = PS().offene(a, BEREICHE); a = PS().passend(a, BEREICHE, true); var K = A(), pp = a.personen || [], dazu = function (id, seite, i, grund) { var x = { id: id, seite: seite }; if (i != null) x.person = i; if (grund) x.grund = grund; aus.push(x); };
    alle(a).forEach(function (p) {
      var i = Math.max(0, pp.indexOf(p)); ['vor', 'nach'].forEach(function (k) { if (!txt(p[k])) dazu(k, 'person', i); }); if (!K.datumLage(p.geb, 'vor', tag)) dazu('geb', 'person', i);
      if ((l !== 'BY' || !i) && !txt(p.staat)) dazu('staat', 'person', i); if (l === 'BB' && i && !txt(p.geburtsort)) dazu('geburtsort', 'person', i);
      if (/BE|BB|DB/.test(l) && !fs(p, tag) && p.familienstand !== 'aufgehoben') dazu('familienstand', 'familie', i); else if (/BY|BW/.test(l) && (!i || p.rolle === 'partner') && pp.some(function (y) { return y.rolle === 'partner'; }) && paarOffen(p)) dazu('familienstand', 'familie', i); if (/BE|BY|BW|DB/.test(l) && p.rolle === 'kind' && !p.beziehung) dazu('beziehung', 'familie', i); else if (/BE|BY|BW|DB/.test(l) && p.rolle === 'kind' && p.beziehung === 'geschwister' && !zu(p, pp[0] || {})) dazu('geschwisterArt', 'familie', i);
      if (l === 'BB' && !W().erwerb(p, tag, 'BY')) dazu('erwerb', 'arbeit', i);
      if (/BB|DB/.test(l)) { if (ein(p) ? !bruttoOk(p) : p.bruttoKeine !== true) dazu('brutto', 'brutto', i); else if (ein(p) && p.bruttoKeine === true) dazu('brutto', 'brutto', i, 'widerspruch'); }
      if (l === 'BE') { var e = ekBE(p), kein = (p.wbs || {}).keineEinnahmen === true; if (e.length ? !e.every(ekOk) : !kein) dazu('einnahmen', 'wbsEinkommen', i); if (einkStreit(p)) dazu('einnahmen', 'wbsEinkommen', i, 'widerspruch');
        var bez = kinderListe(a), kg = (p.wbs || {}).kindergeld; if (!i && kg === 'nein' && bez.some(function (y) { return (y.kg || {}).status === 'beziehe'; })) { dazu('kindergeld', 'wbsEinkommen', i, 'widerspruch'); bez.forEach(function (y) { if ((y.kg || {}).status === 'beziehe') dazu('status', 'kgKinder', pp.indexOf(y), 'widerspruch'); }); } if (!i && kg === 'ja') bez.forEach(function (y) { if (!STATUS.test((y.kg || {}).status)) dazu('status', 'kgKinder', pp.indexOf(y)); }); }
      PERSON.forEach(function (q) { if (q[1].split(' ').indexOf(l) >= 0 && (q[0] !== 'einkuenfte' || i || l !== 'BY') && (!q[3] || q[3](p, l)) && (!pw(p, q[0], l, tag) || (q[0] === 'eheSeit' && eheAlt(a, p)))) dazu(q[0], EKBE.indexOf(q[0]) >= 0 ? 'wbsEinkommen' : 'wbsPerson', i, q[0] === 'gdb' && /^[1-4]?\d$/.test(txt(p.wbs.gdb)) ? 'widerspruch' : ''); }); // schwerbehindert = ab 50 (§ 2 Abs. 2 SGB IX)
    });
    var ich = pp[0] || {}, fremd = !ohne(a, l) && W().ohneFest(a), hierOhne = l === 'BE' ? (a.wbs || {}).statusBE : jn((a.wbs || {}).ohneWohnung); if (hierOhne && (fremd || (ohne(a, l) && (ich.jn || {}).keinWohnsitz === 'nein'))) dazu(l === 'BE' ? 'statusBE' : 'ohneWohnung', 'wbsWohnung', null, 'widerspruch'); // hier steht etwas anderes als bei der Anschrift
    if (fremd) { /* keine Anschrift verlangen */ } else if (!ohne(a, l) && W().auslandStreit(a)) dazu('imAusland', 'wbsWohnung', 0, 'widerspruch'); else if (!ohne(a, l) && W().imAusland(a)) { if (!txt(ich.auslandAnschrift)) dazu('auslandAnschrift', 'wbsWohnung', 0); } else { var teile = ['str', 'nr', 'plz', 'ort'].filter(function (k) { return !ohne(a, l) && (k === 'plz' ? !K.plz(ich.plz) : !txt(ich[k])); }); teile.forEach(function (k) { dazu(k, 'person', 0); }); if (teile.length && !jn(ich.imAusland)) dazu('imAusland', 'wbsWohnung', 0); }
    HAUS.forEach(function (q) { if (gilt(q, a, l) && ((q[5] || {}).frei !== l) && !hw(a, q[0], tag)) dazu(q[0], q[1], null, q[0] === 'entbindung' && K.datum((a.wbs || {}).entbindung) ? 'veraltet' : ''); });
    if (bauch(a, tag) === 'frage') dazu('nochNichtGeboren', 'wbsHaushalt'); if (bauch(a, tag) === 'vorbei' && lies('termin', (a.wbs || {}).entbindung, tag)) dazu('schwanger', 'wbsHaushalt', null, 'veraltet'); // geboren: Kind im Haushalt eintragen
    ['alleinKind', 'alleinErwerb'].forEach(function (k) { if (HAUS.some(function (q) { return q[0] === k && gilt(q, a, l); }) && (a.wbs || {})[k] === 'ja' && streit(a, k, tag)) dazu(k, 'wbsHaushalt', null, 'widerspruch'); });
    if (wohnungAb(a) && W().akteAnschrift(a) && !W().auslandStreit(a)) dazu('umgezogen', 'wbsWohnung');
    if (!W().standGut(a.wbs, a, tag)) dazu('stand', 'wbsStart', null, (a.wbs || {}).stand ? 'veraltet' : '');
    if (l === 'BB' && !ohne(a, l)) { if (!personen(a)) dazu('personenWohnung', 'wohnen'); if (!Array.isArray((a.wbs || {}).ausstattung)) dazu('ausstattung', 'wbsWohnung'); }
    var kr = (a.wbs || {}).kreis || {};
    KREISE[l].forEach(function (k) { if (!jn(kr[k])) { if (l !== 'BW') dazu('kreis:' + k, 'wbsKreis'); } else if (kr[k] === 'ja' && streit(a, k, tag)) dazu('kreis:' + k, 'wbsKreis', null, 'widerspruch'); });
    return aus;
  }
  // Kleiner als der Haushalt nur, wenn jemand erst einzieht
  function personen(a) { var t = txt(a.personenWohnung); return /^\d{1,2}$/.test(t) && +t >= ((a.wbs || {}).alleHier === 'nein' ? 1 : W().hier(a).length) ? String(+t) : ''; }

  // ---------- Formulare und Einträge ----------
  // [{ land, vordruck, person? }]; leer = kein Vordruck, Datenblatt nutzen. BY: III b nur für Angehörige mit eigenen Einkünften, BE: Einkommenserklärung für jede Person
  // vielleicht: Vordruck gilt nicht sicher überall im Land → als „möglich“ zeigen und immer auch das Datenblatt anbieten
  var VIELLEICHT = { RP: 'nur für die Verbandsgemeinde Herrstein-Rhaunen belegt', BW: 'Fassung 2010; seit 2024 gibt es eine neuere Anlage 4 ohne ausfüllbare Felder' };
  function formulare(a, l) {
    if (land(l) === 'DB') return []; var pp = a.personen || [], aus = [{ land: l, vordruck: l }]; if (VIELLEICHT[l]) { aus[0].vielleicht = VIELLEICHT[l]; aus[0].datenblatt = true; }
    if (l === 'BE') alle(a).forEach(function (p) { aus.push({ land: l, vordruck: 'BE_EK', person: Math.max(0, pp.indexOf(p)) }); });
    if (l === 'BY') { aus.push({ land: l, vordruck: 'BY_3A' }); mitglieder(a).forEach(function (p) { if ((p.wbs || {}).einkuenfte === 'ja') aus.push({ land: l, vordruck: 'BY_3B', person: pp.indexOf(p) }); }); }
    return aus;
  }
  var ZEILEN = { BE: 5, BY: 8, BY_3A: 5, BB: 5, BW: 7, RP: 3 }; // weitere Personen neben der antragstellenden. BB: Tabelle 4 hat 6, die Einkommenstabelle nur 5
  function eintraege(a, privat, tag, f) { return liste(aktuell(a, tag), privat, tag, f); }
  function liste(a, privat, tag, f) {
    var aus = [], hand = [], K = A(), v = f.vordruck, l = f.land || v.slice(0, 2), w = a.wbs || {}, ich = (a.personen || [])[0] || {}, m = mitglieder(a).slice(0, ZEILEN[v] || 0), an = ohne(a, l) || W().auslandStreit(a) ? null : anschrift(ich); aus.art = v; aus.hand = hand;
    var pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} };
    var t = function (k, x, oder) { x = txt(x); if (x) aus.push({ k: k, wert: x, oder: (oder || []).filter(function (y) { return y && y !== x; }) }); }, x = function (k) { aus.push({ k: k }); }, ja = function (k, y) { if (jn(y)) x(k + (y === 'ja' ? 'j' : 'n')); }, geb = function (p) { return K.datumLage(p.geb, 'vor', tag); };
    var h = function (id) { var q = HAUS.filter(function (y) { return y[0] === id; })[0]; return gilt(q, a, l) ? hw(a, id, tag) : ''; }, g = function (k, p) { var y = ((pr.personen || {})[p.id] || {}).geschlecht; if (/^[wmd]$/.test(y)) x(k + 'g_' + y); else if (hand.indexOf('geschlecht') < 0) hand.push('geschlecht'); };
    var text = function (keys, id, je) { var s = h(id); if (!s) return; var z = zeilen(s, keys.length, je); if (z) z.forEach(function (y, i) { t(keys[i], y); }); else hand.push('zu:' + id); };
    var staat = function (k, p, um) { var y = txt(p.staat); t(k, y, [um ? y.replace(/^(.{3,}?)((?:ch|[b-df-hj-np-tv-z])?isch)$/i, '$1- $2') : '', y.replace(/isch$/i, '.')]); }; // passt es nicht: im mehrzeiligen Feld trennen, sonst kürzen („ukrain.“)
    var kreise = function () { KREISE[v].forEach(function (k) { if (kreis(a, k, tag) === 'ja') x('k_' + k); }); }, kurz = function (p) { return txt(p.nach) && txt(p.nach) !== txt(ich.nach) ? nachVor(p) : txt(p.vor); };
    if (v === 'BE') {
      alle(a).slice(0, 6).forEach(function (p, i) { var q = 'p' + i, s = fs(p, tag); t(q + 'name', nachVor(p), [nachVor(p).replace(/-(?=\S)/g, '- ')]); t(q + 'geb', geb(p)); t(q + 'fs', s === 'eingetragen' ? 'verpartnert' : s === 'gemeinschaft' ? 'Lebensgem.' : FS[s]); if (s === 'verheiratet') x(q + 'verh'); if (s === 'eingetragen') x(q + 'eing'); if (!eheAlt(a, p)) t(q + 'seit', pw(p, 'eheSeit', l, tag)); if (i) t(q + 'zu', zu(p, ich)); staat(q + 'staat', p, true); ja(q + 'ek', einkStreit(p) ? '' : pw(p, 'einkuenfte', l, tag)); });
      if (h('alleHier') === 'ja' && m.length) t('mit', m.map(function (p, i) { return i + 2; }).join(', '));
      if (h('statusBE') !== 'ohne' && an) { t('str', an[0]); t('plzort', an[1]); } if (h('statusBE')) x('st_' + h('statusBE')); t('hauptmieter', h('hauptmieter'));
      ja('sozial', h('sozialwohnung')); t('seit', h('wohntSeit')); if (h('heizung')) x('hz_' + h('heizung')); t('zimmer', h('zimmer')); t('flaeche', h('flaeche')); t('etage', h('etage')); ja('aufzug', h('aufzug')); t('tel', ich.tel); ja('wbs12', h('wbs12')); if (h('rollstuhlBE') === 'ja') x('rollstuhl');
      text(['bedarf1', 'bedarf2'], 'bedarfGrundBE', 72); if (h('raumbedarf') === 'ja') text(['raum1', 'raum2'], 'raumGrund', 72);
      var b = alle(a).filter(function (p) { return !!pw(p, 'gdb', l, tag) || pw(p, 'haeuslichPflege', l, tag) === 'ja'; }); if (b.length > 2) hand.push('zu:schwerbehindert');
      else b.forEach(function (p, i) { t('b' + i + 'name', nachVor(p)); if (pw(p, 'gdb', l, tag)) { x('b' + i + 'sb'); t('b' + i + 'gdb', p.wbs.gdb); } if (pw(p, 'haeuslichPflege', l, tag) === 'ja') x('b' + i + 'pf'); });
    } else if (v === 'BE_EK') {
      var p = a.personen[f.person], d = function (id) { return pw(p, id, l, tag); }, e = ekBE(p); x('wbs'); t('name', nachVor(p)); t('haupt', nachVor(ich));
      if (e.length && e.every(ekOk) && !einkStreit(p)) { var gesehen = {}; e.forEach(function (y) { if (!gesehen[y.b]) x('b' + y.b); gesehen[y.b] = 1; }); if (e.length > 4) hand.push('mehrEinnahmen'); else e.forEach(function (y, i) { t('a' + (i + 1), txt(y.art) || ARTEN[y.b - 1]); t('j' + (i + 1), K.betrag(y.jahr)); t('m' + (i + 1), K.betrag(y.monat)); }); }
      ['selbst', 'eigentum', 'vermoegen', 'steuern', 'werbung', 'betreuung', 'betreuungDritte', 'uhEx', 'uhAussen', 'uhAndere'].forEach(function (k) { ja(k, d(k)); }); ['kv', 'rv'].forEach(function (k) { if (d(k)) x(k + '_' + d(k)); }); if (d('einmalig') === 'nein') x('einmaligKeine'); ja('aendern', d('aendern'));
      if (d('kindergeld') === 'ja') { var kl = f.person ? [] : kinderListe(a), kg = kl.filter(function (y) { return (y.kg || {}).status === 'beziehe'; }); if (!kg.length || kg.length > 4 || !kl.every(function (y) { return STATUS.test((y.kg || {}).status); }) || !kg.every(nachVor)) hand.push('zu:kindergeld'); else kg.forEach(function (y, i) { t('kind' + (i + 1), txt(y.vor) + ' ' + txt(y.nach)); }); }
    } else if (v === 'BY') {
      if (/^(erteilung|benennung)$/.test(h('zweckBY'))) x(h('zweckBY')); t('name', nachVor(ich)); t('geb', geb(ich)); t('staat', ich.staat); t('tel', ich.tel); if (an) t('anschrift', an.filter(Boolean).join(', ')); t('seit', h('angemeldetSeit')); t('zimmer', h('zimmer')); t('flaeche', h('flaeche')); ja('sozial', h('sozialwohnung')); ja('aussicht', h('aussicht')); t('wunsch', h('wunschAnschrift')); t('wVermieter', h('wunschVermieter')); t('wZimmer', h('wunschZimmer')); t('wFlaeche', h('wunschFlaeche'));
      m.forEach(function (p, i) { var q = 'h' + (i + 1); t(q + 'name', kurz(p)); t(q + 'geb', geb(p)); t(q + 'zu', zu(p, ich)); }); kreise(); if (h('raumbedarf') === 'ja') t('raum', h('raumGrund')); t('behindertengerecht', h('behindertengerechtGrund')); t('dringend', h('dringendGrund'));
      t('nebenSeit', h('nebenSeit')); t('nebenOrt', h('nebenOrt')); t('eigentumSeit', h('eigentumSeit')); t('eigentumOrt', h('eigentumOrt')); ja('dauerhaft', h('dauerhaft'));
    } else if (v === 'BY_3A') {
      t('name', nachVor(ich)); t('geb', geb(ich)); if (an) t('anschrift', an.filter(Boolean).join(', ')); m.forEach(function (p, i) { var q = 'h' + (i + 1); t(q + 'name', kurz(p)); t(q + 'geb', geb(p)); t(q + 'zu', zu(p, ich)); ja(q + 'ek', pw(p, 'einkuenfte', l, tag)); });
    } else if (v === 'BY_3B') { var o = a.personen[f.person]; t('antragName', nachVor(ich)); t('name', nachVor(o)); t('geb', geb(o)); // Anschrift: kann vor dem gemeinsamen Umzug eine andere sein → von Hand
    } else if (v === 'BB') {
      var wer = function (p) { var y = W().erwerb(p, tag, 'BY'); return pw(p, 'taetigkeit', l, tag) || (/^(an|be|se)$/.test(y) ? '' : ERWERB[y]); };
      t('name', nachVor(ich)); g('', ich); t('geb', geb(ich)); t('staat', ich.staat); if (an) { t('str', an[0]); t('plzort', an[1]); } t('tel', ich.tel); if (fs(ich, tag)) x('fs_' + fs(ich, tag)); if (W().erwerb(ich, tag, 'BY')) x('er_' + W().erwerb(ich, tag, 'BY')); t('taetigkeit', pw(ich, 'taetigkeit', l, tag));
      if (h('statusBB') && h('statusBB') !== 'keins') x('st_' + h('statusBB')); if (!ohne(a, l)) t('personen', personen(a)); if (h('vermieterArt')) x('vm_' + h('vermieterArt')); ja('gefoerdertBB', h('gefoerdertBB')); t('flaeche', h('flaeche')); t('zimmer', h('zimmer')); t('warm', h('warmmiete')); t('kalt', h('kaltmiete'));
      ['bad', 'dusche', 'zentral'].forEach(function (k) { if ((Array.isArray(w.ausstattung) && !ohne(a, l) ? w.ausstattung : []).indexOf(k) >= 0) x('au_' + k); }); ja('aussicht', h('aussicht')); t('ab', h('wunschAb')); t('wunsch', h('wunschAnschrift')); t('wVermieter', h('wunschVermieter')); t('wFlaeche', h('wunschFlaeche')); t('wZimmer', h('wunschZimmer'));
      m.forEach(function (p, i) { var q = 'h' + (i + 1); t(q + 'name', nachVor(p)); t(q + 'geb', geb(p) && txt(p.geburtsort) ? geb(p) + ', ' + txt(p.geburtsort) : geb(p)); t(q + 'fs', FS[fs(p, tag)]); g(q, p); t(q + 'staat', p.staat); t(q + 'er', wer(p)); });
      kreise(); ['raumbedarf', 'raumSpaeter', 'barrierefrei'].forEach(function (k) { ja(k, h(k)); }); text(['grund1', 'grund2'], 'raumGrund', 140); text(['dringend1'], 'dringendGrund', 140);
      alle(a).slice(0, 6).forEach(function (p, i) { var q = 'e' + i; if (ein(p) ? !bruttoOk(p) || p.bruttoKeine === true : p.bruttoKeine !== true) return; if (ein(p) && p.brutto.length > 4) { hand.push('mehrEinnahmen'); return; } t(q + 'name', nachVor(p)); if (!ein(p)) { t(q + 'a1', 'keine Einnahmen'); return; }
        p.brutto.forEach(function (y, z) { t(q + 'a' + (z + 1), txt(y.art) + ' (' + W().TURNUS[W().turnusVon(y, true)] + ')'); t(q + 'b' + (z + 1), K.betrag(W().betragVon(y, true))); }); ja(q + 'steuern', pw(p, 'steuern', l, tag)); ['rv', 'kv'].forEach(function (k) { var y = pw(p, k, l, tag); if (y) ja(q + k, y === 'nein' ? 'nein' : 'ja'); }); });
      HAUS.forEach(function (q) { if (q[1] === 'wbsGeld' && gilt(q, a, l)) ja(q[0], hw(a, q[0], tag) === 'ja' && streit(a, q[0], tag) ? '' : hw(a, q[0], tag)); }); ja('gdb50', sb50(a, l, tag)); if (!sb50(a, l, tag)) hand.push('zu:gdb50');
      var s50 = alle(a).filter(function (p) { return +pw(p, 'gdb', l, tag) >= 50 && !!pw(p, 'ausweisSeit', l, tag); }); if (s50.length > 3) hand.push('zu:schwerbehindert'); else s50.forEach(function (p, i) { t('b' + i + 'name', nachVor(p)); t('b' + i + 'datum', pw(p, 'ausweisSeit', l, tag)); t('b' + i + 'gdb', pw(p, 'gdb', l, tag)); });
    } else if (v === 'BW') {
      t('nach', ich.nach); t('vor', ich.vor); t('geb', geb(ich)); if (an) t('anschrift', an.filter(Boolean).join(', ')); t('tel', ich.tel); staat('staat', ich); m.forEach(function (p, i) { var q = 'h' + (i + 1); t(q + 'name', nachVor(p)); t(q + 'geb', geb(p)); t(q + 'zu', zu(p, ich)); staat(q + 'staat', p); }); kreise(); t('miete', h('mieteBW')); t('flaeche', h('flaeche')); t('zimmer', h('zimmer'));
    } else if (v === 'RP') {
      t('nach', ich.nach); t('vor', ich.vor); g('', ich); t('geb', geb(ich)); t('staat', ich.staat); t('tel', ich.tel); if (an) t('anschrift', an.filter(Boolean).join(', ')); m.forEach(function (p, i) { var q = 'h' + (i + 1); t(q + 'nach', p.nach); t(q + 'vor', p.vor); t(q + 'geb', geb(p)); t(q + 'staat', p.staat); });
      alle(a).slice(0, 4).forEach(function (p, i) { var q = 'b' + i; t(q + 'name', nachVor(p)); ja(q + 'sb', pw(p, 'schwerbehindert', l, tag) === 'ja' && !pw(p, 'gdb', l, tag) ? '' : pw(p, 'schwerbehindert', l, tag)); t(q + 'gdb', pw(p, 'gdb', l, tag)); ja(q + 'pf', pw(p, 'pflege', l, tag) === 'ja' && !pw(p, 'pflegegrad', l, tag) ? '' : pw(p, 'pflege', l, tag)); t(q + 'pg', pw(p, 'pflegegrad', l, tag)); }); ['schwanger', 'alleLeistung', 'vermoegenRP', 'alleinKind', 'rollstuhlRP'].forEach(function (k) { ja(k, h(k) === 'ja' && streit(a, k, tag) ? '' : h(k)); });
    }
    return aus;
  }

  // ---------- Was SoLo nicht einträgt (Kürzel für die Oberfläche) ----------
  var IMMER = { BE: ['geburtsname'], BE_EK: ['steuerlicheBesonderheiten'], BY: ['mieteJeQm', 'geburtsname', 'anzahlEinkommenserklaerungen'], BY_3A: ['einkommen', 'rechnung', 'freibetraege'], BY_3B: ['anschrift', 'antragsdatum', 'einkommen', 'rechnung'], BB: ['behoerde', 'email', 'geburtsname', 'unterlagen'], BW: ['geburtsname', 'weitereMerkmale', 'haushaltsfuehrung', 'tauschwohnung', 'einkommen', 'werbungskosten', 'einkommenAendert', 'vermoegen', 'unterlagen'], RP: ['email', 'familienstand', 'erwerb', 'verhaeltnis', 'einwilligungMail'] };
  // ergebnis: Rückgabe von fuellen(); was dabei nicht passte, steht als 'zuLang:<Schlüssel>' bzw. 'feld:<Schlüssel>' dabei, eine vorgedruckte Stelle als 'behoerde:<Name>'
  function vonHand(a, privat, tag, f, ergebnis) {
    var e = ergebnis || {}; return offen(aktuell(a, tag), privat, tag, f).concat((e.zuLang || []).map(function (k) { return 'zuLang:' + k; }), (e.ohneFeld || []).map(function (k) { return 'feld:' + k; }), e.behoerde ? ['behoerde:' + e.behoerde] : []).filter(function (y, i, l) { return l.indexOf(y) === i; });
  }
  function offen(a, privat, tag, f) {
    var v = f.vordruck, l = f.land || v.slice(0, 2), w = a.wbs || {}, haupt = v === l, aus = ['unterschrift'].concat(IMMER[v] || [], liste(a, privat, tag, f).hand), dazu = function (k) { aus.push(k); }, ich = (a.personen || [])[0] || {}, leute = f.person ? [a.personen[f.person]] : v === 'BE_EK' ? [ich] : alle(a);
    if (haupt) HAUS.forEach(function (q) { if (!gilt(q, a, l)) return; var y = hw(a, q[0], tag); if (!y && (q[5] || {}).frei === l) dazu('frei:' + q[0]); if (y === 'ja' && (q[5] || {}).hand && !streit(a, q[0], tag)) dazu('zu:' + q[0]); });
    if (haupt && w.schwanger === 'ja') dazu('ungeborenesKind'); if (haupt && ohne(a, l)) dazu('ohneWohnung'); if (v === 'BY_3A' && ohne(a, l)) dazu('anschrift'); if (v === 'BY' && w.zweckBY === 'unklar') dazu('zu:zweckBY');
    if (haupt && KREISE[l].length) KREISE[l].forEach(function (k) { var y = kreis(a, k, tag); if (l === 'BW' && !jn(y)) dazu('frei:kreis:' + k); if (y === 'ja' && l === 'BB') dazu('kreisNr'); if (y === 'ja' && k === 'BY_ehe') dazu('zu:kreis:BY_ehe'); });
    if (v === 'BE') { if (w.alleHier === 'nein' && mitglieder(a).length) dazu('andereAnschrift'); if (/^(bevollmaechtigt|postanschrift)$/.test(w.bescheidAn)) dazu('zu:bescheidAn'); }
    if (v === 'BB' && w.statusBB === 'keins') dazu('zu:statusBB'); if (haupt && mitglieder(a).some(function (p) { return p.beziehung === 'geschwister' && p.geschwisterArt === 'neffe'; })) dazu('neffe'); // § 18 WoFG: Seitenlinie nur bis zum 2. Grad
    if (v === 'BB' && [w.raumbedarf, w.raumSpaeter].indexOf('ja') >= 0) dazu('zu:raumbedarf'); if (v === 'BB' && w.aussicht === 'ja') { dazu('wunschMiete'); dazu('wunschAusstattung'); } if (v === 'BY' && w.aussicht === 'ja') dazu('wunschMiete');
    if (v === 'RP' && w.alleLeistung === 'nein') dazu('anlageEinkommen'); if (v === 'BW') { if (w.raumbedarf === 'ja') dazu('zu:raumbedarf'); dazu('frei:schwerbehindert'); } if (/BW|RP/.test(v) && leute.some(function (p) { return txt(p.staat) && !deutsch(p); })) dazu('aufenthalt');
    if (v === 'BE_EK') { var p = leute[0] || {}; PERSON.forEach(function (q) { if (q[4] && pw(p, q[0], l, tag) === 'ja') dazu('zu:' + q[0]); }); if ((p.wbs || {}).keineEinnahmen === true) dazu('zu:keineEinnahmen'); }
    if (!txt(ich.tel) && haupt) dazu('frei:tel'); if (ZEILEN[v] && mitglieder(a).length > ZEILEN[v]) dazu('weiterePersonen'); if (haupt && andere(a)) dazu('anderePerson');
    leute.forEach(function (p) { if (p.familienstand === 'aufgehoben' && /^(BE|BB)$/.test(v)) dazu('familienstand'); if (p !== ich && !zu(p, ich) && /^(BE|BY|BY_3A|BW)$/.test(v)) dazu('verhaeltnis'); });
    return aus.filter(function (y, i) { return aus.indexOf(y) === i; });
  }

  // ---------- Datenblatt für alle übrigen Länder, Städte und Kreise ----------
  // → { zeilen: [{ gruppe, name, wert }], fehlt: wie fehlende() }. Offenes steht nur in fehlt, nie als „nein“ im Blatt
  function datenblatt(alt, privat, tag) {
    var a = aktuell(alt, tag), z = [], K = A(), ich = (a.personen || [])[0] || {}, pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }, an = ohne(a, 'DB') || W().auslandStreit(a) ? null : anschrift(ich), gruppe = '', t = function (n, v) { v = txt(v); if (v) z.push({ gruppe: gruppe, name: n, wert: v }); }, l = 'DB';
    alle(a).forEach(function (p, i) {
      gruppe = i ? 'Weitere Person ' + i : 'Antragstellende Person'; t('Nachname', p.nach); t('Vorname', p.vor); t('Geburtsdatum', K.datumLage(p.geb, 'vor', tag)); t('Geburtsort', p.geburtsort); t('Geschlecht', { w: 'weiblich', m: 'männlich', d: 'divers' }[((pr.personen || {})[p.id] || {}).geschlecht]); t('Staatsangehörigkeit', p.staat); t('Familienstand', p.familienstand === 'aufgehoben' ? 'Lebenspartnerschaft aufgehoben' : FS[fs(p, tag)]);
      if (i) t('Verhältnis zur antragstellenden Person', zu(p, ich)); else { if (an) t('Anschrift', an.filter(Boolean).join(', ')); t('Telefon', p.tel); } var s = pw(p, 'schwerbehindert', l, tag); if (s !== 'ja') t('Schwerbehinderung', s); else if (pw(p, 'gdb', l, tag)) t('Schwerbehinderung', 'ja, Grad der Behinderung ' + p.wbs.gdb); var g = pw(p, 'pflege', l, tag); if (g !== 'ja') t('Pflegebedürftig', g); else if (pw(p, 'pflegegrad', l, tag)) t('Pflegebedürftig', 'ja, Pflegegrad ' + p.wbs.pflegegrad);
    });
    var block = function (titel, seite) { gruppe = titel; HAUS.forEach(function (q) { if (q[1] === seite && gilt(q, a, l)) t(q[5].name, hw(a, q[0], tag)); }); }; block('Jetzige Wohnung', 'wbsWohnung'); block('Gesuchte Wohnung', 'wbsNeu'); block('Haushalt', 'wbsHaushalt'); KREISE.DB.forEach(function (k) { t(KREISNAME[k], kreis(a, k, tag)); });
    alle(a).forEach(function (p, i) { gruppe = 'Einkommen ' + (txt(p.vor) ? txt(txt(p.vor) + ' ' + txt(p.nach)) : i ? 'Weitere Person ' + i : 'Antragstellende Person'); if (!ein(p)) { if (p.bruttoKeine === true) t('Einnahmen', 'keine'); return; } if (!bruttoOk(p) || p.bruttoKeine === true) return;
      p.brutto.forEach(function (y) { t(txt(y.art), K.betrag(W().betragVon(y, true)) + (W().kostenSoll(y.art, true) ? ' Euro nach Abzug der Kosten, ' : ' Euro brutto, ') + W().TURNUS[W().turnusVon(y, true)]); }); t('Zahlt Steuern vom Einkommen', pw(p, 'steuern', l, tag)); [['rv', 'Beiträge zur Rentenversicherung'], ['kv', 'Beiträge zur Kranken- und Pflegeversicherung']].forEach(function (q) { var y = pw(p, q[0], l, tag); t(q[1], { pflicht: 'Pflichtbeiträge', freiwillig: 'freiwillige Beiträge', nein: 'nein' }[y]); }); });
    var fehlt = fehlende(alt, tag, l), dazu = function (id, i) { if (!fehlt.some(function (x) { return x.id === id && x.person === i; })) fehlt.push({ id: id, seite: 'person', person: i }); };
    alle(a).forEach(function (p) { var i = Math.max(0, (a.personen || []).indexOf(p)); if (!txt(p.geburtsort)) dazu('geburtsort', i); if (!/^[wmd]$/.test(((pr.personen || {})[p.id] || {}).geschlecht)) dazu('geschlecht', i); if (i && !zu(p, ich)) dazu('verhaeltnis', i); if (!i && !txt(p.tel)) dazu('tel', i); });
    if ((a.wbs || {}).schwanger === 'ja') fehlt.push({ id: 'ungeborenesKind', seite: 'haushalt' }); if (andere(a)) fehlt.push({ id: 'anderePerson', seite: 'haushalt' }); return { zeilen: z, fehlt: fehlt };
  }

  // ---------- Füllen: WohngeldAntrag.fuellen, davor zwei Dinge, die nur diese Dateien brauchen ----------
  // (1) vorgedruckte Werte im leeren Original zulassen (genau diese Werte), (2) falsch Vorgedrucktes leeren
  // Mehrzeiliges Feld ohne feste Schriftgröße: pdf.js wählt die größte Schrift und trennt dafür mitten im Wort („Alexande r“). Leere Zeilen davor (nur im Bild, nicht im Wert)
  // verkleinern die Schrift, bis jedes Wort ganz bleibt. Rechnung wie _computeFontSize in pdf.js
  function breite(v) { var b = 0; v.split('').forEach(function (c) { b += /[iljtf.,:;' ]/.test(c) ? 0.33 : /[mwMW@]/.test(c) ? 0.9 : /[A-ZÄÖÜ]/.test(c) ? 0.72 : 0.56; }); return b; }
  function bild(w, v) {
    var h = w.rect[3] - w.rect[1] - 2, b = w.rect[2] - w.rect[0] - 4, lang = Math.max.apply(null, v.split(/\s/).map(breite));
    for (var vorn = 0; vorn < 5; vorn++) for (var n = Math.max(1, Math.round(h / 16.2)); n < 12; n++) { var g = h / n / 1.35, z = 1, x = 0; if (lang * g > b) { if ((vorn + Math.ceil(breite(v) * g / b)) * g <= h) break; continue; }
      v.split(/\s/).forEach(function (s) { var y = breite(s) * g; if (x && x + 0.33 * g + y > b) { z++; x = y; } else x += (x ? 0.33 * g : 0) + y; }); if ((vorn + z) * g <= h) return new Array(vorn + 1).join('\n') + v; }
    return v;
  }
  function huelle(P, fassung) {
    if (!fassung) return P; var vor = {}, weg = [], feld = {}; (fassung.vor || []).forEach(function (x) { vor[x[0]] = x[1]; });
    return { soloXfa: P.soloXfa, getDocument: function (o) { return { promise: P.getDocument(o).promise.then(function (doc) { return { numPages: doc.numPages, annotationStorage: { setValue: function (id, v) { var w = feld[id]; doc.annotationStorage.setValue(id, w && !v.soloPfad && w.multiLine && !(w.defaultAppearanceData || {}).fontSize && v.value ? { value: v.value, formattedValue: bild(w, v.value) } : v); } },
      getPage: function (n) { return doc.getPage(n).then(function (pg) { return { getAnnotations: function () { return pg.getAnnotations().then(function (l) { return l.map(function (w) { if (w.subtype !== 'Widget') return w; feld[w.id] = w; if ((fassung.leeren || []).indexOf(w.fieldName) >= 0 && weg.indexOf(w.id) < 0) weg.push(w.id); if (vor[w.fieldName] === undefined || txt(w.fieldValue) !== vor[w.fieldName]) return w; var k = {}; Object.keys(w).forEach(function (y) { k[y] = w[y]; }); k.fieldValue = ''; return k; }); }); } }; }); },
      saveDocument: function () { weg.forEach(function (id) { doc.annotationStorage.setValue(id, { value: '' }); }); return doc.saveDocument(); }, destroy: function () { return doc.destroy(); } }; }) }; } };
  }
  // Zusammengehöriges nie halb: Zeile einer Person, ihre Einnahmen, Begründung über mehrere Zeilen, Zeile zur Schwerbehinderung.
  // Passt in der Einkommenserklärung (504, III b) der Name nicht, bleibt das ganze Blatt leer: Ein Blatt ohne Namen gehört zu niemandem
  function gruppe(art, k) { var m = /^([phe]\d)[a-z]/.exec(k) || /^(b[0-3])(name|gdb|datum|sb|pf|pg)/.exec(k) || /^(grund|bedarf|raum|dringend)\d$/.exec(k); return m ? m[1] : art === 'BE_EK' && /^[ajmb]\d+$/.test(k) ? 'einnahmen' : ''; }
  // Feste Schriftgrößen im PDF kann pdf.js beim Speichern nicht ändern (Größe 0 verkleinert es selbst). Deshalb erst die andere Schreibweise (oder), dann leer lassen
  // zeichner: src/schriftzug.js (Buchstaben wie „ı“ und „Ş“ als Umrisse, braucht repariertes pdf.js); ohne ihn steht der Schlüssel in zuLang
  function fuellen(P, bytes, liste, zeichner) {
    var weg = [], blatt = /^(BE_EK|BY_3B)$/.test(liste.art);
    var raus = function (l, zu) { var g = zu.map(function (k) { return gruppe(liste.art, k); }).filter(Boolean), ganz = blatt && zu.indexOf('name') >= 0; return l.filter(function (e) { if (!ganz && zu.indexOf(e.k) < 0 && g.indexOf(gruppe(liste.art, e.k)) < 0) return true; weg.push(e.k); return false; }); };
    var lauf = function (l) {
      l.art = liste.art; return W().fuellen(huelle(P, fassung), bytes, l, F().FASSUNGEN, zeichner).then(function (y) {
        var neu = y.zuLang.filter(function (k) { return weg.indexOf(k) < 0; }), sicht = {}, aendert = false; if (!neu.length) { y.zuLang = weg.slice(); y.leer = blatt && !l.length; return y; }
        neu.forEach(function (k) { sicht[k] = 1; });
        var rest = l.map(function (e) { if (!sicht[e.k] || e.wert == null || !(e.oder || []).length) return e; delete sicht[e.k]; aendert = true; return { k: e.k, wert: e.oder[0], oder: e.oder.slice(1) }; }); if (aendert) return lauf(rest); // erst alle Schreibweisen probieren
        return lauf(raus(l, Object.keys(sicht)));
      });
    }, fassung = null;
    return W().lesen(P, bytes, F().FASSUNGEN).then(function (r) { try { r.doc.destroy(); } catch (e) { /* schon zu */ } fassung = r.fassung; return lauf(liste.slice()); }).then(function (y) { y.behoerde = fassung.behoerde || ''; return y; }, // behoerde: Datei gehört zu dieser Stelle, bei anderen nicht verwenden
      function (x) { if (x && x.code === 'fassung') x.datenblatt = true; throw x; }); // unbekannte Datei: Datenblatt anbieten
  }
  return { LAENDER: LAENDER, HAUS: HAUS, KREISE: KREISE, PERSON: PERSON, ARTEN: ARTEN, WECHSELND: WECHSELND, WOHNUNG: WOHNUNG, wohnungAb: wohnungAb, merkeWohnung: merkeWohnung, wohnungNeu: wohnungNeu, bestaetige: bestaetige, aufraeumen: aufraeumen, gueltige: aktuell, formulare: formulare, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, datenblatt: datenblatt, fuellen: fuellen };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WbsAntrag;
