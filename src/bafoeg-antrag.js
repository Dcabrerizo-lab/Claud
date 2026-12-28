// BAföG aus der Haushaltsakte: Formblatt 01 (Antrag), 03 (Einkommenserklärung je Elternteil/Ehegatte), 04 (eigene Kinder), bundesweit. Auftrag David 25.12.2026.
// Berufsausbildungsbeihilfe (BAB) und Ausbildungsgeld: kein öffentlich abrufbarer Vordruck (online oder auf Anfrage bei der Agentur für Arbeit) → datenblatt() zum Abschreiben.
// Wortlaut am 25.12.2026 aus den amtlichen PDFs gelesen (bafög.de, „Stand 2025“, Dateien vom 02.06.2026, 12.05.2026 und 05.05.2025; Quellen: docs/VORDRUCKE-LAENDER.md).
// Formblatt 02 füllt die Schule aus. Grundsätze wie src/akte.js: nie raten, offene Frage nie „nein“, nie Unterschrift, Datum oder Einwilligung.
// ZEITRAUM: Eigene Einnahmen gelten für den Bewilligungszeitraum (einFuer), Einkommen der Eltern für das vorletzte Kalenderjahr davor (eink.jahr), Vermögen für den Tag des
//   Antrags (§ 28 Abs. 2 BAföG; vermStand, vermGrenze; antragAm, wenn schon beantragt). Alles Veränderliche hat dazu einen gemeinsamen Stand je Kalendermonat (stand). Passt etwas nicht → grund 'veraltet', nichts eintragen. Nie Werte von heute.
// PERSON: Jede Person der Akte kann Antrag stellen: p.baf.will = bafoeg | bab | abg | nein. e1, e2 = leibliche oder Adoptiveltern, ehe = Ehegatte/eingetragener Lebenspartner
//   (unverheiratete Partner gehören nie in den Antrag). Nicht bekannt: Kürzel in weiss: ['geb', …] der jeweiligen Person → der bekannte Rest wird eingetragen, vonHand 'unbekannt:…', keine Sackgasse.
// VERMÖGEN: 10.000/30.000 € sind nur die Schwelle, ab der Zeile 65 bis 79 auszufüllen sind. Nie „Freibetrag“ nennen: Freibetrag sind 15.000/45.000 € (§ 29 BAföG).
// NICHTS DOPPELT: Steht ein Kind in der Akte und fehlt in der Liste → 'widerspruch' mit wen (Person der Akte). Gehört es nicht hinein: Kennung in nichtKind: ['p3'] (bei p.baf für eigene Kinder, bei e1/e2/ehe für Geschwister).
// p.baf: stand, schulart: schule | hoch (Höhere Fachschule, Akademie, Hochschule), staette, klasse, abschluss, ausland, vollzeit, frueher, amt, nummer, unterbrochen: ja | nein
//   kinder: ja | nein, kinderListe: [{ wer | nach, vor, geb, wohnt, ausb: ja | nein, staette, art, einDa, einArt, einBetrag, voll18 (nur bei unbekanntem Geburtsdatum: im Zeitraum volljährig?), zuschlag, auchAnderer: ja | nein, anderer: { wer | nach, vor, geb } }]
//   wohnsitz: hier | anders (str, nr, plz, ort, land), beiEltern, eigentumEltern, ausbAnschrift: gleich | anders | offen, aus: { str, nr, plz, ort, land }, tel, mail
//   bescheid: wohnsitz | ausbildung | e1 | e2 | sorge | vollmacht, konto: akte | anderes (nur wenn nicht Person 1), kv: Kürzel aus KV, pvSelbst
//   e1, e2: { lage: akte | aussen | verstorben | unbekannt | keine, wer: 'p1', nach, vor, geb, staat, gestorben, geschlecht, anschriftLage: aktuell | zuletzt | unbekannt, str, nr, plz, ort, land }
//   ehe: { lage: aussen, … }, nur gefragt, wenn sich die Ehe nicht aus der Akte ergibt. Steht die Person in der Akte: { wer: 'p2', … }; Antworten zu einer anderen Kennung (oder ohne) gelten nicht.
//   mensch: offen (e1, e2, ehe außerhalb) = Name geändert, Geburtsdatum klärt es nicht: Ist es derselbe Mensch? Bis zur Antwort werden seine Angaben zu Beruf, Kindern und Einkommen nicht eingetragen
//   wohnFuer: { Feld aus WOHN: Anschrift }, für die diese Antworten galten (merkeWohnort()); nach einem Umzug neu fragen. ohne: ['nr', 'plz'] bei jeder Anschrift im Ausland: gibt es dort nicht elternEhe: ja | getrennt | nein
//   dazu je Elternteil/Ehegatte: ausfuellen: hier | selbst | verweigert | unerreichbar (nur Eltern), familienstand (nur außerhalb), beruf: [Kürzel aus BERUF], nichtSeit, inAusbildung, ausbildungArt, behFreibetrag, pflege, tel, mail,
//     kinderDa, kinder: [{ wer | nach, vor, geb, wohnt, gemeinsam: ja | nur | stief, einDa, einArt, einBetrag, ausb, staette, art, klasse, beginn, ende, beh }],
//     unterhaltDa, unterhalt: [{ nach, vor, geb, grund, einDa, einArt, einBetrag, ausb, art, ende }]
//   Einkommen: je Jahr, bei Personen der Akte in p.bafEink['2025'] (einmal für alle Kinder), sonst in e1.eink['2025'] (Jahr: jahr()):
//     { keine, als: [Kürzel aus ALS], bescheid, einspruch, erklaerung, amt, vl, posten: { Kürzel aus POSTEN: 'nein' | Betrag }, einkuenfte, renten, ausland, unterhalt, verordnung: 'nein' | [Zeilen] }
//   konkurrenz: [Kürzel] | ['Keine'], bwzVon, bwzBis (MM.JJJJ), schonBeantragt: ja | nein, antragAm (TT.MM.JJJJ, auch formlos), unabhaengig: Kürzel aus UNABH (vermutlich elternunabhängig, § 11 Abs. 3 BAföG), abschnittAb (MM.JJJJ, Beginn dieser Ausbildung, nur bei ueber30 und erwerb5), beantragt: 'nein' | [Art], riester: 'nein' | Jahresbetrag, einnahmen: ja | nein, ein: { Kürzel aus EIN: 'nein' | Betrag }, vl
//   wenigVermoegen: ja | nein, verm: { Kürzel aus VERM und VERMX: 'nein' | Betrag }, werdegang: [{ von, bis, laufend: ja, name, art, abschluss }] („Zwischenzeit“ als name), sorge: ja | nein, sorgeP: { name, str, nr, plz, ort, land }
//   BAB/Ausbildungsgeld: massnahme, beruf, betrieb, beginn, ende, studium, berufsabschluss, jugendhilfe, asyl, duldung, seit15, wegGrund, einEhe, einKinder: 'nein' | Betrag, bahncard, bahncardPreis, bahncardBis, unfall, wohntBei, wohntSeit, ueber2h, wohnheim, wertmarke, fahrten: 'nein' | [{ zweck, womit, von, nach, kosten, km, tage }]
var BafoegAntrag = (function () {
  'use strict';
  /* global Akte, Gehoert, Gleich, PersonenStand, WohngeldAntrag */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var W = function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('./wohngeld-antrag.js') : null; };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var GL = function () { return typeof Gleich !== 'undefined' ? Gleich : node ? require('./gleich.js') : null; };
  var txt = function (v) { return typeof v === 'object' ? '' : String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  var WILL = ['bafoeg', 'bab', 'abg', 'nein'], KV = ['familie', 'student', 'privat', 'freiwillig', 'anders'], KONK = ['anwaerter', 'sgb', 'begabten'], BERUF = ['arbeiter', 'angestellt', 'beamt', 'selbst', 'nicht'], ALS = ['rv', 'nrv', 'nichtAn', 'ruhe'];
  var EIN = { arbeit: 'Bruttoeinnahmen aus Arbeitsverhältnissen, Ferien- und Minijobs', verguetung: 'Ausbildungs- und Praktikumsvergütung brutto', selbst: 'Selbständige Arbeit, Gewerbe, Vermietung, Landwirtschaft', kapital: 'Kapitalvermögen', waise: 'Waisenrente, Waisengeld, sonstige Renten',
    beihilfe: 'Ausbildungsbeihilfen, Stipendien', unterhalt: 'Unterhalt (nicht der Eltern) für mich', vorschuss: 'Unterhaltsvorschuss für mich', weitere: 'Weitere Einnahmen' };
  var EINBA = Object.assign({}, EIN, { waise: 'Waisenrente, Waisengeld', rente: 'Sonstige Renten (z. B. Unfallrente)' }); // BAB-Vordruck 13.4 und 13.5 getrennt
  // Gründe für „vermutlich elternunabhängig“, § 11 Abs. 3 Satz 1 Nr. 1 bis 4 BAföG. Text: „Kläre das zuerst mit dem Amt. Bestätigt es das, brauchst du kein Formblatt 03 der Eltern.“
  var UNABH = ['nein', 'kolleg', 'ueber30', 'erwerb5', 'erwerb3'];
  var VERM = { bar: 'Bargeld', bank: 'Bank- und Sparguthaben', bauspar: 'Bausparguthaben', wert: 'Wertpapiere', kfz: 'Kraftfahrzeuge', leben: 'Lebensversicherungen', riester: 'Riester-Vermögen', immo: 'Grundstücke, Wohnungen', betrieb: 'Betriebsvermögen', forderung: 'Forderungen, digitales Vermögen', sonst: 'Sonstige Gegenstände' };
  var VERMX = { frei: 'Rechtlich nicht verwertbar', uebergang: 'Übergangsbeihilfen', schulden: 'Schulden', lasten: 'Lasten' };
  var POSTEN = { kapital: 'Kapitalvermögen (brutto)', minijob: 'Minijob (brutto)', erlass: 'Nach dem Auslandstätigkeitserlass steuerfrei', kapst: 'Kapitalertragsteuer (nicht im Steuerbescheid)', kist: 'Kirchensteuer (nicht im Steuerbescheid)', gewst: 'Gewerbesteuer', riester: 'Riester-Beiträge', betreuung: 'Kinderbetreuungskosten', lohnst: 'Lohn- und Kirchensteuer, Solidaritätszuschlag' };
  var OHNEBESCHEID = ['betreuung', 'lohnst']; // Zeile 61 und 62: nur ohne Steuerbescheid
  // Listen im Einkommen: [Felder], so viele Zeilen hat der Vordruck
  var LISTEN = { einkuenfte: [['art', 'betrag'], 2], renten: [['art', 'beginn', 'betrag'], 3], ausland: [['staat', 'steuer', 'brutto'], 1], unterhalt: [['name', 'verh', 'betrag'], 1], verordnung: [['art', 'betrag'], 3] };
  var LISTE_NAME = { einkuenfte: 'Einkünfte ohne Steuerbescheid', renten: 'Rente', ausland: 'Einnahmen im Ausland', unterhalt: 'Unterhalt für mich selbst', verordnung: 'Einnahmen nach der BAföG-Einkommensverordnung' };
  var FELD_NAME = { art: 'Art', betrag: 'Jahresbetrag (Euro)', beginn: 'Beginn', staat: 'Staat', steuer: 'Steuerbetrag/Währung', brutto: 'Jahresbrutto/Währung', name: 'Name, Vorname', verh: 'Verwandtschaftsverhältnis' };
  var MAX = { kinder4: 3, kinder3: 2, unterhalt: 1, werdegang: 16, beantragt: 2 }, WO = ['e1', 'e2', 'ehe'], EHE = ['ja', 'getrennt', 'nein'];
  var FAM = { ledig: '1', verheiratet: '2', eingetragen: '2', getrennt: '3', verwitwet: '4', geschieden: '5', aufgehoben: '5' }, FAMTEXT = { eingetragen: 'eingetragene Lebenspartnerschaft', getrennt: 'dauernd getrennt lebend' };
  var G = { w: '1', m: '2', d: '3', k: '4' }, GTEXT = { 1: 'weiblich', 2: 'männlich', 3: 'divers', 4: 'ohne Angabe' };

  // ---------- Schreibweise ----------
  // Länder: Unterscheidungszeichen, wie sie der Vordruck verlangt („z. B. NL für Niederlande“). Andere Länder: Name ausschreiben
  var LAENDER = [['A', 'Österreich'], ['B', 'Belgien'], ['BG', 'Bulgarien'], ['CH', 'Schweiz'], ['CZ', 'Tschechien'], ['DK', 'Dänemark'], ['E', 'Spanien'], ['F', 'Frankreich'], ['GR', 'Griechenland'], ['H', 'Ungarn'], ['HR', 'Kroatien'], ['I', 'Italien'], ['IRL', 'Irland'], ['L', 'Luxemburg'], ['N', 'Norwegen'], ['NL', 'Niederlande'], ['P', 'Portugal'], ['PL', 'Polen'], ['RO', 'Rumänien'], ['S', 'Schweden'], ['TR', 'Türkei'], ['UA', 'Ukraine']];
  // Kürzel der ISO-Norm und des alltäglichen Gebrauchs (auch aus älteren Akten) → Unterscheidungszeichen für den Vordruck. Wo sich beide unterscheiden, zählt ISO („ES“ = Spanien)
  var LANDNAME = { A: 'at aut republikösterreich', B: 'be bel', BG: 'bgr', CH: 'che', CZ: 'cze tschechischerepublik', DK: 'dnk', E: 'es esp', F: 'fr fra', GR: 'grc el', H: 'hu hun', HR: 'hrv', I: 'it ita', IRL: 'ie', L: 'lu lux', N: 'no nor', NL: 'nld holland', P: 'pt prt', PL: 'pol', RO: 'rou rom', S: 'se swe', TR: 'tur türkiye', UA: 'ukr' }, LANDVON = null;
  // '' = Deutschland. Kennzeichen für bekannte Länder, sonst das Kürzel oder der Name, wie er da steht
  function landCode(v) {
    var t = txt(v), n = GL().text(t); if (!n || /^(d|de|deu|ger|brd|deutschland|bundesrepublikdeutschland)$/.test(n)) return '';
    if (!LANDVON) { LANDVON = {}; LAENDER.forEach(function (x) { [x[0], x[1]].concat((LANDNAME[x[0]] || '').split(' ')).forEach(function (y) { LANDVON[GL().text(y)] = x[0]; }); }); }
    return Object.prototype.hasOwnProperty.call(LANDVON, n) ? LANDVON[n] : /^[a-z]{1,3}$/.test(n) ? t.toUpperCase() : t;
  }
  // ohne: ['nr', 'plz'] = gibt es dort nicht (nur im Ausland)
  function ohneFeld(o, id) { return /^(nr|plz)$/.test(id) && !!landCode((o || {}).land) && Array.isArray(o.ohne) && o.ohne.indexOf(id) >= 0; }
  function monat(v) { var m = /^(\d{1,2})[./](\d{4})$/.exec(txt(v)); return m && +m[1] >= 1 && +m[1] <= 12 && +m[2] >= 1900 ? { iso: m[2] + '-' + ('0' + m[1]).slice(-2), lang: ('0' + m[1]).slice(-2) + m[2], kurz: ('0' + m[1]).slice(-2) + '/' + m[2].slice(2), zeig: ('0' + m[1]).slice(-2) + '/' + m[2] } : null; }
  function iso(d) { return d.split('.').reverse().join('-'); }
  function cent(v) { var b = A().betrag(v); return b ? Math.round(parseFloat(b.replace(/\./g, '').replace(',', '.')) * 100) : 0; }
  // 'ab': heute oder später (voraussichtliches Ende nie vergangen)
  function ab(v, tag) { var d = A().datum(v); return d && tag && iso(d) >= tag ? d : ''; }
  function lies(o, id, art, tag) {
    var v = (o || {})[id], K = A(), n;
    if (Array.isArray(art)) return art.indexOf(v) >= 0 ? v : '';
    if (art === 'jn') return v === 'ja' || v === 'nein' ? v : '';
    if (art === 'vor') return K.datumLage(v, 'vor', tag); if (art === 'ab') return ab(v, tag); if (art === 'datum') return K.datum(v); if (art === 'monat') return monat(v) ? txt(v) : '';
    if (art === 'betrag') return K.betrag(v); if (art === 'oderNein') return v === 'nein' ? v : K.betrag(v); if (art === 'plz') return landCode((o || {}).land) ? txt(v) : K.plz(v);
    if (art === 'land') return /\d/.test(txt(v)) ? '' : landCode(v) || '-';
    if (art === 'nummer') { n = txt(v).replace(/\s/g, ''); return /^\d{1,15}$/.test(n) ? n : ''; }
    return txt(v);
  }
  function weiss(o, id) { return Array.isArray((o || {}).weiss) && o.weiss.indexOf(id) >= 0; }
  // Auswahl mit „Keine“: null = offen oder widersprüchlich
  function auswahl(v, erlaubt) { var l = Array.isArray(v) ? v : [], g = erlaubt.filter(function (x) { return l.indexOf(x) >= 0; }), k = l.indexOf('Keine') >= 0; return g.length && k ? null : g.length ? g : k ? [] : null; }
  function reihe(v) { return v === 'nein' ? [] : Array.isArray(v) && v.length ? v : null; } // null = offen
  function frisch(stand, tag) { var s = String(stand || ''), t = String(tag || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) && /^\d{4}-\d{2}-\d{2}$/.test(t) && s <= t && s.slice(0, 7) === t.slice(0, 7); }

  // ---------- Personen ----------
  function antraege(a) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return /^(bafoeg|bab|abg)$/.test((x.p.baf || {}).will); }); }
  function nachId(a, id) { return (a.personen || []).filter(function (p) { return !!id && p.id === id; })[0] || null; }
  function verbunden(q) { return /^(verheiratet|eingetragen)$/.test(q.familienstand); }
  // Ehegatte aus der Akte: nur, wenn Person 1 und Partner beide „verheiratet“ (oder beide „eingetragen“) sind
  function eheAkte(a, q) { var ich = (a.personen || [])[0] || {}, pa = (a.personen || []).filter(function (p, i) { return i && p.rolle === 'partner'; })[0]; return pa && verbunden(ich) && ich.familienstand === pa.familienstand ? (q === ich ? pa : q === pa ? ich : null) : null; }
  // Stammdaten einer Person, die in der Akte steht (wer) oder eigens eingegeben ist. Angaben der Akte gehen immer vor
  function person(c, o) {
    var p = nachId(c.a, o.wer), ich = (c.a.personen || [])[0] || {}; if (!p) return { o: o, da: o, wohn: o, g: G[o.geschlecht] || '', eink: o.eink || {}, familienstand: o.familienstand };
    return { o: o, p: p, i: c.a.personen.indexOf(p), da: p, wohn: ich, g: G[((c.pr.personen || {})[p.id] || {}).geschlecht] || '', eink: p.bafEink || {}, familienstand: p.familienstand };
  }
  // Name, Vorname, Geburtsdatum: da oder ausdrücklich unbekannt. Personen der Akte können nichts Unbekanntes haben (stamm)
  function gueltig(c, o) { var p = person(c, o); return ['nach', 'vor', 'geb'].every(function (f) { return !!lies(p.da, f, f === 'geb' ? 'vor' : 'text', c.tag) || (!p.p && weiss(o, f)); }); }
  // Zeilen einer Liste, die eingetragen werden: erst filtern, dann zählen
  function zeilenP(c, l) { return (l || []).filter(function (o) { return !(o.wer && o.wer === c.q.id) && gueltig(c, o); }); }
  function teilname(p) { return [p.nach, p.vor].map(txt).filter(Boolean).join(', '); }
  // Person der Akte nur bei lage 'akte': Ein übrig gebliebenes wer darf nie Namen und Einkommen eines anderen Menschen neben die eingegebene Anschrift stellen
  function nurAkte(o) { if (!o || o.lage === 'akte' || o.wer === undefined) return o; var n = Object.assign({}, o); delete n.wer; return n; }
  function lebt(o) { return !!o && (o.lage === 'akte' || o.lage === 'aussen'); }
  function ohneWohnung(a) { return (((a.personen || [])[0] || {}).jn || {}).keinWohnsitz === 'ja'; }
  // Die Antwort muss zum bekannten Familienstand jedes Elternteils passen
  function elternEhe(c) {
    var v = lies(c.b, 'elternEhe', EHE), x = person(c, c.e1), y = person(c, c.e2), fs = [x, y].map(function (z) { return FAM[z.familienstand] || ''; }), streit = false; if (!v) return { wert: '' };
    if (x.p && y.p && eheAkte(c.a, x.p) === y.p) streit = v !== 'ja'; else streit = (v === 'ja' && (fs.some(function (z) { return z && z !== '2'; }) || [x, y].some(function (z) { return z.p && eheAkte(c.a, z.p); }))) || (v === 'getrennt' && fs.some(function (z) { return z && z !== '3'; }));
    return { wert: streit ? '' : v, streit: streit };
  }

  // Veränderliche Angaben mit gemeinsamem Stand (Kalendermonat); ohne gültigen Stand wird nichts davon eingetragen
  var WECHSEL = ['vollzeit', 'kinder', 'kinderListe', 'wohnsitz', 'beiEltern', 'eigentumEltern', 'ausbAnschrift', 'aus', 'bescheid', 'konto', 'kv', 'pvSelbst', 'elternEhe', 'konkurrenz', 'beantragt', 'riester', 'einnahmen', 'ein', 'vl', 'sorge', 'sorgeP', 'jugendhilfe', 'asyl', 'duldung', 'wohntBei', 'wohntSeit', 'ueber2h', 'wohnheim', 'wertmarke', 'fahrten', 'seit15', 'wegGrund', 'einEhe', 'einKinder', 'bahncard', 'bahncardPreis', 'bahncardBis'];
  var WECHSELE = ['anschriftLage', 'ausfuellen', 'familienstand', 'beruf', 'nichtSeit', 'inAusbildung', 'ausbildungArt', 'behFreibetrag', 'pflege', 'kinderDa', 'kinder', 'unterhaltDa', 'unterhalt'];
  // Hängt an der Wohnung während der Ausbildung: nach einem Umzug neu fragen, auch wenn die Anschrift an anderer Stelle geändert wurde
  var WOHN = ['beiEltern', 'wohntBei', 'wohntSeit', 'wohnheim', 'ueber2h', 'eigentumEltern', 'fahrten'];
  function wohnKey(c) { var o = c.b.ausbAnschrift === 'gleich' ? wohnsitz(c) : c.b.ausbAnschrift === 'anders' ? c.b.aus || {} : null; return c.b.ausbAnschrift === 'offen' ? 'offen' : o && adresseGanz(o) ? GL().schluessel({ str: o.str, nr: ohneFeld(o, 'nr') ? '' : o.nr, plz: ohneFeld(o, 'plz') ? '' : o.plz, ort: o.ort, land: landCode(o.land) }) : ''; }
  function umzug(c) { var k = wohnKey(c), f = c.b.wohnFuer || {}; return k ? WOHN.filter(function (x) { return !!f[x] && f[x] !== k && (c.b[x] !== undefined || weiss(c.b, x)); }) : []; }
  // Nach jeder Antwort auf ein Feld aus WOHN (feld) und vor jedem Lesen (ohne feld: nur, was noch keine Anschrift hat)
  function merkeWohnort(a, i, tag, feld) { var b = ((a.personen || [])[i] || {}).baf, k; if (!b) return; k = wohnKey(lage(a, i, tag, null, true)); WOHN.forEach(function (x) { if (b[x] === undefined && !weiss(b, x)) return; b.wohnFuer = b.wohnFuer || {}; if (x === feld) b.wohnFuer[x] = k; else if (!b.wohnFuer[x] && k) b.wohnFuer[x] = k; }); }
  // Anderer Mensch auf derselben Karte (src/personen-stand.js): sein Antrag und sein Einkommen sind weg; wo er in einem anderen Antrag Elternteil, Ehegatte, Kind oder Geschwister war, wird neu gefragt.
  // Wer als Elternteil ausgewählt war und nicht mehr da ist, bleibt gespeichert, steht aber in keinem Formblatt: Die Person wird neu gewählt
  var VON_ELTERN = ['elternEhe', 'sorge', 'sorgeP', 'beiEltern', 'eigentumEltern'];
  function elternteilWeg(b, w) { delete b[w]; if (w === 'ehe') { delete b.einEhe; return; } VON_ELTERN.forEach(function (k) { delete b[k]; }); if (/^e[12]$/.test(b.bescheid)) delete b.bescheid; }
  // Listen mit eingetippten Namen sagen nicht, ob die alte Person darin steht: ganz neu fragen (Fund 28.12.2026: „Unterhalt für andere“ nannte den früheren Ehemann). Zeilen mit Kennung räumt verweiseWeg()
  function namenWeg(b) {
    var ohneWer = function (o, da, liste) { if (Array.isArray(o[liste]) && o[liste].some(function (z) { return !(z || {}).wer; })) { delete o[da]; delete o[liste]; delete o.einKinder; } }, uh = function (e) { Object.keys(e || {}).forEach(function (j) { if (e[j] && typeof e[j] === 'object') delete e[j].unterhalt; }); };
    WO.forEach(function (w) { var o = b[w]; if (!o) return; delete o.unterhaltDa; delete o.unterhalt; ohneWer(o, 'kinderDa', 'kinder'); uh(o.eink); }); ohneWer(b, 'kinder', 'kinderListe');
  }
  function verweiseWeg(b, karten) {
    var ist = function (id) { return !!id && karten.indexOf(id) >= 0; }, zeilen = function (o, da, liste) { if (!Array.isArray(o[liste])) return; var l = o[liste].filter(function (z) { return !ist((z || {}).wer); }); l.forEach(function (z) { if (z && ist((z.anderer || {}).wer)) delete z.anderer; }); if (l.length < o[liste].length) { delete o.einKinder; if (!l.length) delete o[da]; } if (l.length || !o[liste].length) o[liste] = l; else delete o[liste]; }, nicht = function (o) { if (Array.isArray(o.nichtKind)) o.nichtKind = o.nichtKind.filter(function (id) { return !ist(id); }); };
    WO.forEach(function (w) { var o = b[w]; if (!o) return; if ((w === 'ehe' || o.lage === 'akte') && ist(o.wer)) elternteilWeg(b, w); else { zeilen(o, 'kinderDa', 'kinder'); nicht(o); } }); zeilen(b, 'kinder', 'kinderListe'); nicht(b);
  }
  var BEREICHE = [{ bereich: 'baf', alt: function (a) { return (a.personen || []).map(function (p) { return p.baf; }); }, weg: function (a, w) { var neu = w.karten.indexOf(((a.personen || [])[0] || {}).id) >= 0; (a.personen || []).forEach(function (p, i) { if (w.karten.indexOf(p.id) >= 0) { delete p.baf; delete p.bafEink; return; } if (w.karten.length || w.fort) Object.keys(p.bafEink || {}).forEach(function (j) { if (p.bafEink[j]) delete p.bafEink[j].unterhalt; }); if (p.baf) {
    if (w.karten.length || w.fort) namenWeg(p.baf); verweiseWeg(p.baf, w.karten); if (neu) delete p.baf.konto; if (i && p.rolle !== 'partner') return; if (a.personen.some(function (x, j) { return j !== i && (!j || x.rolle === 'partner') && w.karten.indexOf(x.id) >= 0; })) delete p.baf.einEhe; if (a.personen.some(function (x) { return x.rolle === 'kind' && w.karten.indexOf(x.id) >= 0; })) delete p.baf.einKinder;
  } }); } }];
  // Unterhalt für Ehe- oder Lebenspartner gehört zu genau diesem Menschen, Unterhalt für Kinder zu genau diesen Kindern: Karte entfernt, neu angelegt oder anderer Mensch → neu fragen
  var GE = function () { return typeof Gehoert !== 'undefined' ? Gehoert : node ? require('./gehoert.js') : null; };
  function bezuege(a) {
    var l = a.personen || [], karte = function (p) { return p ? (p.id || '?') + (p.mensch ? '#' + p.mensch : '') : 'keine'; }, ich = l[0], pa = l.filter(function (p, i) { return i && p.rolle === 'partner'; })[0], kinder = l.filter(function (p, i) { return i && p.rolle === 'kind'; }).map(karte).join() || 'keine';
    return l.filter(function (p) { return !!p.baf; }).reduce(function (z, p) { var paar = p === ich || p === pa; return z.concat({ id: '', o: p.baf, fest: [paar ? karte(p === ich ? pa : ich) : ''], text: [], felder: ['einEhe'] }, { id: '', o: p.baf, fest: [paar ? kinder : ''], text: [], felder: ['einKinder'] }); }, []);
  }
  function aufraeumen(a) { PS().aufraeumen(a, BEREICHE); bezuege(a).forEach(GE().nachfuehren); return a; }
  function passend(a, roh) {
    var fort = function (p) { return ['e1', 'e2'].filter(function (w) { var o = (p.baf || {})[w] || {}; return o.lage === 'akte' && !nachId(a, o.wer); }); }; a = PS().passend(a, BEREICHE, roh); if (bezuege(a).some(function (r) { return GE().gewechselt(r).length; })) { a = PS().kopie(a); bezuege(a).forEach(function (r) { GE().gewechselt(r).forEach(function (f) { delete r.o[f]; }); }); } if (roh || !(a.personen || []).some(function (p) { return fort(p).length; })) return a;
    a = PS().kopie(a); a.personen.forEach(function (p) { fort(p).forEach(function (w) { elternteilWeg(p.baf, w); }); }); return a;
  }
  // roh: für fehlende() und formulare() (Fragen auch bei altem Stand zeigen); sonst ohne veraltete Angaben
  function lage(a, i, tag, privat, roh) {
    a = passend(a, roh);
    var q = (a.personen || [])[i] || {}, b = q.baf || {}, K = A(), c = { a: a, i: i, q: q, tag: tag, pr: K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} } }; c.gilt = frisch(b.stand, tag);
    if (!roh && !c.gilt) { b = JSON.parse(JSON.stringify(b)); WECHSEL.forEach(function (k) { delete b[k]; }); WO.forEach(function (w) { if (b[w]) WECHSELE.forEach(function (k) { delete b[w][k]; }); }); }
    if (!roh && WO.some(function (w) { return (b[w] || {}).mensch === 'offen'; })) { b = JSON.parse(JSON.stringify(b)); WO.forEach(function (w) { if ((b[w] || {}).mensch === 'offen') WECHSELE.concat(['eink', 'tel', 'mail']).forEach(function (k) { if (k !== 'anschriftLage') delete b[w][k]; }); }); }
    c.b = b; c.bafoeg = b.will === 'bafoeg'; c.e1 = nurAkte(b.e1) || {}; c.e2 = nurAkte(b.e2) || {};
    c.ehe = null; if (verbunden(q)) { var g = eheAkte(a, q); c.ehe = g ? Object.assign({}, (b.ehe || {}).wer === g.id ? b.ehe : {}, { lage: 'akte', wer: g.id }) : nurAkte(b.ehe) || {}; }
    c.umzug = umzug(c); if (!roh && c.umzug.length) { b = c.b = JSON.parse(JSON.stringify(b)); c.umzug.forEach(function (k) { delete b[k]; b.weiss = (b.weiss || []).filter(function (y) { return y !== k; }); }); }
    var von = monat(b.bwzVon), bis = monat(b.bwzBis), am = b.schonBeantragt === 'ja' ? K.datumLage(b.antragAm, 'vor', tag) : '', jetzt = String(tag || '').slice(0, 7);
    c.antragTag = b.schonBeantragt === 'ja' ? (am ? iso(am) : '') : b.schonBeantragt === 'nein' ? tag : '';
    // Zeile 48: Der Zeitraum beginnt frühestens mit dem Monat der Antragstellung. Wer schon (formlos) beantragt hat, nennt diesen Monat
    c.frueh = !!von && von.iso < jetzt; c.bwz = von && bis && bis.iso >= von.iso && bis.iso >= jetzt && (!c.frueh || (am && von.iso >= c.antragTag.slice(0, 7))) ? { von: von, bis: bis, key: von.lang + bis.lang, jahr: String(+von.iso.slice(0, 4) - 2) } : null;
    // Einkommen zählt bei Ausbildungsgeld nur während einer Berufsausbildung (Erläuterung der BA), bei BAB in der Berufsvorbereitung in der Regel nicht (Seite „BAB“ der BA)
    c.mitGeld = c.bafoeg || b.massnahme === 'ausbildung';
    c.werdegang = c.bafoeg ? b.frueher === 'nein' || b.unterbrochen === 'ja' || b.ausland === 'ja' : true; // Seite 5: Erstantrag, nach Unterbrechung, Ausland
    var n = K.alter(q.geb, tag), na = c.antragTag ? K.alter(q.geb, c.antragTag) : null; c.alter = n; c.grenze = na === null ? 0 : na < 30 ? 10000 : 30000; // Zeilen 63, 64: „Bei Antragstellung bin ich …“
    c.vermAlt = !c.antragTag || (am ? b.vermStand !== c.antragTag : !frisch(b.vermStand, tag)) || b.vermGrenze !== c.grenze; c.einAlt = !c.bwz || b.einFuer !== c.bwz.key;
    return c;
  }
  // Vermutlich elternunabhängig: keine Erklärung der Eltern verlangen, bis das Amt entschieden hat
  function frei(c) { return c.bafoeg && UNABH.indexOf(c.b.unabhaengig) > 0 && !unabhStreit(c); }
  // Grund passt nicht zum Alter bei Beginn des Ausbildungsabschnitts (§ 11 Abs. 3 Satz 1 Nr. 2 und 3 BAföG, gesetze-im-internet.de, 25.12.2026), nicht des Zeitraums: 30 vollendet; 5 Jahre Arbeit nach dem
  // 18. Geburtstag → frühestens mit 23. Beginn unbekannt: Wer schon beim Beginn des Zeitraums zu jung ist, war es beim Start der Ausbildung auch. Alter am Ende des Monats, weil der Tag nicht gefragt wird
  var ABALTER = { ueber30: 30, erwerb5: 23 };
  function startSpaet(c) { var m = monat(c.b.abschnittAb); return !!(m && c.bwz && m.iso > c.bwz.bis.iso); }
  function unabhStreit(c) { var ab0 = ABALTER[c.b.unabhaengig]; if (!ab0) return false; return [weiss(c.b, 'abschnittAb') || startSpaet(c) ? null : monat(c.b.abschnittAb), c.bwz && c.bwz.von].some(function (m) { var n = m ? A().alter(c.q.geb, m.iso + '-31') : null; return n !== null && n < ab0; }); }
  // Nicht erreichbar kann nur ein Elternteil außerhalb des Haushalts sein
  function unerreichbar(o) { return o.lage === 'aussen' && o.ausfuellen === 'unerreichbar'; }
  function gefragt(c) { return WO.filter(function (w) { return lebt(c[w]) && !(w !== 'ehe' && frei(c)); }); }
  function erklaerungen(c) { return gefragt(c).filter(function (w) { return w === 'ehe' || !unerreichbar(c[w]); }); }
  function einArten(c) { return c.bafoeg ? EIN : EINBA; }
  // Einkommen des maßgeblichen Jahres; je Jahr gespeichert, damit Geschwister mit verschiedenen Zeiträumen sich nicht überschreiben
  function einkJahr(c, x) { return (c.bwz && x.eink && typeof x.eink[c.bwz.jahr] === 'object' && x.eink[c.bwz.jahr]) || {}; }
  // Einkommen „nein“, aber es stehen Beträge da
  function trotzdem(e) { return ['kapital', 'minijob', 'erlass'].some(function (y) { return cent((e.posten || {})[y]); }) || Object.keys(LISTEN).some(function (y) { return Array.isArray(e[y]) && e[y].length; }); }
  function einStreit(c) { return c.b.einnahmen === 'nein' && Object.keys(einArten(c)).some(function (k) { return cent((c.b.ein || {})[k]); }); }
  function vermSumme(c) { return Object.keys(VERM).reduce(function (s, x) { return s + cent((c.b.verm || {})[x]); }, 0); }
  function vermStreit(c) { return c.b.wenigVermoegen === 'ja' && vermSumme(c) >= c.grenze * 100; }
  // Ist das Kind im Bewilligungszeitraum 18 oder wird es das? (nur dann sind Einnahmen anzugeben)
  function volljaehrig(c, geb, o) { var d = A().datum(geb); if (!d && weiss(o, 'geb')) return (o || {}).voll18 === 'ja'; return !!(d && c.bwz) && (+d.slice(6) + 18) + '-' + d.slice(3, 5) <= c.bwz.bis.iso; }
  function unter14(c, geb) { var x = A().alter(geb, c.tag); return x !== null && x < 14; }
  // Für die Oberfläche beim „Weiter“ der Seite. feld: stand | verm | ein. Bei 'ein' vorher neu ausfüllen lassen, nicht nur bestätigen: Es ist ein anderer Zeitraum. Einkommen der Eltern steht je Jahr, dafür ist nichts zu bestätigen
  // Gilt die gespeicherte Antwort nicht mehr (anderer Zeitraum, anderer Antragstag, Umzug)? Dann zeigt der Bildschirm sie nicht als Antwort
  function veraltet(a, i, tag, id) { var c = lage(a, i, tag, null, true); return id === 'einnahmen' ? c.einAlt : id === 'wenigVermoegen' ? c.vermAlt : c.umzug.indexOf(id) >= 0; }
  function bestaetige(a, i, feld, tag) {
    var q = (a.personen || [])[i], b = q && q.baf; if (!b) return; var c = lage(a, i, tag, null, true);
    if (feld === 'stand') b.stand = tag; else if (feld === 'verm') { b.vermStand = c.antragTag; b.vermGrenze = c.grenze; } else if (feld === 'ein' && c.bwz) b.einFuer = c.bwz.key;
  }

  // ---------- Was noch fehlt: [{ id, seite, person, stamm?, bei?, teil?, nr?, grund? }]. person = wer den Antrag stellt; stamm = Person der Akte, deren Stammdaten fehlen; bei = e1 | e2 | ehe | kinderListe … ----------
  var ja = function (k) { return function (c) { return c.b[k] === 'ja'; }; }, nurBaf = function (c) { return c.bafoeg; }, nurBa = function (c) { return !c.bafoeg; }, baWeg = function (c) { return !c.bafoeg && c.b.beiEltern === 'nein'; }, baFremd = function (c) { return !c.bafoeg && fremd(c.q); };
  // Vordruck 19.2: unter 18, nicht verheiratet (auch früher nicht), kein eigenes Kind im Haushalt und Weg höchstens 2 Stunden → Gründe angeben
  function wegGrund(c) { return baWeg(c) && c.b.massnahme === 'ausbildung' && c.b.ueber2h === 'nein' && c.alter !== null && c.alter < 18 && c.q.familienstand === 'ledig' && !(c.b.kinder === 'ja' && (c.b.kinderListe || []).some(function (k) { return k.wohnt === 'ja'; })); }
  function mitFahrt(c) { return !c.bafoeg && Array.isArray(c.b.fahrten) && c.b.fahrten.length > 0; }
  function mitCard(c) { return mitFahrt(c) && c.b.bahncard === 'ja'; }
  function fremd(p) { return !!txt(p.staat) && !/^deutsch/i.test(txt(p.staat)); }
  var FRAGEN = [
    ['schulart', 'bafAusbildung', ['schule', 'hoch'], nurBaf], ['staette', 'bafAusbildung', 'text', nurBaf], ['klasse', 'bafAusbildung', 'text', nurBaf], ['abschluss', 'bafAusbildung', 'text', nurBaf], ['ausland', 'bafAusbildung', 'jn', nurBaf], ['vollzeit', 'bafAusbildung', 'jn', nurBaf],
    ['massnahme', 'babAusbildung', ['ausbildung', 'bvb', 'ub', 'wfbm'], nurBa], ['beruf', 'babAusbildung', 'text', function (c) { return !c.bafoeg && c.b.massnahme === 'ausbildung'; }], ['betrieb', 'babAusbildung', 'text', nurBa], ['beginn', 'babAusbildung', 'datum', nurBa], ['ende', 'babAusbildung', 'ab', nurBa],
    ['studium', 'babAusbildung', 'jn', nurBa], ['berufsabschluss', 'babAusbildung', 'jn', nurBa], ['jugendhilfe', 'babAusbildung', 'jn', nurBa], ['unfall', 'babAusbildung', 'jn', nurBa], ['asyl', 'babAusbildung', 'jn', baFremd], ['duldung', 'babAusbildung', 'jn', baFremd], ['seit15', 'babAusbildung', 'jn', function (c) { return baFremd(c) && c.b.duldung === 'ja'; }],
    ['frueher', 'bafAusbildung', 'jn'], ['amt', 'bafAusbildung', 'text', ja('frueher')], ['nummer', 'bafAusbildung', 'nummer', function (c) { return c.bafoeg && c.b.frueher === 'ja'; }], ['unterbrochen', 'bafAusbildung', 'jn', function (c) { return c.bafoeg && c.b.frueher === 'ja'; }],
    ['kinder', 'bafKinder', 'jn'], ['wohnsitz', 'bafWohnen', ['hier', 'anders'], function (c) { return c.i > 0; }],
    ['beiEltern', 'bafWohnen', 'jn'], ['eigentumEltern', 'bafWohnen', 'jn', function (c) { return c.bafoeg && c.b.beiEltern === 'nein'; }], ['ausbAnschrift', 'bafWohnen', ['gleich', 'anders', 'offen']],
    ['wohntBei', 'babWohnen', 'text', baWeg], ['wohntSeit', 'babWohnen', 'datum', baWeg], ['ueber2h', 'babWohnen', 'jn', baWeg], ['wohnheim', 'babWohnen', 'jn', baWeg], ['wegGrund', 'babWohnen', 'text', wegGrund], ['wertmarke', 'babFahrt', 'jn', nurBa], ['bahncard', 'babFahrt', 'jn', mitFahrt], ['bahncardPreis', 'babFahrt', 'betrag', mitCard], ['bahncardBis', 'babFahrt', 'ab', mitCard],
    ['bescheid', 'bafKontakt', ['wohnsitz', 'ausbildung', 'e1', 'e2', 'sorge', 'vollmacht'], nurBaf], ['konto', 'bafKontakt', ['akte', 'anderes'], function (c) { return c.i > 0; }],
    ['kv', 'bafKasse', KV, nurBaf], ['pvSelbst', 'bafKasse', 'jn', nurBaf],
    ['bwzVon', 'bafZeitraum', 'monat'], ['bwzBis', 'bafZeitraum', 'monat'], ['schonBeantragt', 'bafZeitraum', 'jn'], ['antragAm', 'bafZeitraum', 'vor', ja('schonBeantragt')], ['unabhaengig', 'bafEltern', UNABH, function (c) { return c.bafoeg && c.alter !== null && c.alter >= 18; }], ['abschnittAb', 'bafEltern', 'monat', function (c) { return c.bafoeg && c.alter !== null && c.alter >= 18 && !!ABALTER[c.b.unabhaengig]; }],
    ['einEhe', 'bafEinnahmen', 'oderNein', function (c) { return !c.bafoeg && c.mitGeld && !!c.ehe; }], ['einKinder', 'bafEinnahmen', 'oderNein', function (c) { return !c.bafoeg && c.mitGeld && c.b.kinder === 'ja'; }],
    ['riester', 'bafEinnahmen', 'oderNein', function (c) { return c.mitGeld; }], ['sorge', 'bafSorge', 'jn', function (c) { return c.bafoeg && c.b.schulart === 'schule'; }]
  ];
  var PFLICHT = ['schonBeantragt', 'antragAm', 'bwzVon', 'bwzBis']; // „weiß ich nicht“ gilt hier nicht: Daran hängen Einkommensjahr, Einnahmen und Vermögen
  var ADR = [['str', 'text'], ['nr', 'text'], ['plz', 'plz'], ['ort', 'text']];

  function fehlende(a, tag) {
    var aus = PS().offene(a, BEREICHE); a = passend(a, true); (a.personen || []).forEach(function (p, i) { if (WILL.indexOf((p.baf || {}).will) < 0) aus.push({ id: 'will', seite: 'bafStart', person: i }); });
    var da = antraege(a); if (!da.length && !aus.length) aus.push({ id: 'will', seite: 'bafStart', grund: 'widerspruch' });
    da.forEach(function (x) { fehltBei(lage(a, x.i, tag, null, true), aus); }); return aus;
  }
  function fehltBei(c, aus) {
    var b = c.b, q = c.q, tag = c.tag, ich = (c.a.personen || [])[0] || {};
    var dazu = function (id, seite, m, grund) { var e = Object.assign({ id: id, seite: seite, person: c.i }, m); if (grund) e.grund = grund; if (!aus.some(function (y) { return JSON.stringify(y) === JSON.stringify(e); })) aus.push(e); };
    var pr = function (o, id, art, seite, m) { if (!weiss(o, id) && !lies(o, id, art, tag)) dazu(id, seite, m); };
    var adresse = function (o, seite, m) { ADR.concat([['land', 'land']]).forEach(function (f) { if (!ohneFeld(o, f[0])) pr(o, f[0], f[1], seite, m); }); };
    var akteAdresse = function () { if (!ohneWohnung(c.a)) ADR.forEach(function (f) { if (!lies(ich, f[0], f[1])) dazu(f[0], 'person', { stamm: 0 }); }); };
    var stamm = function (o, felder, seite, m) { var p = nachId(c.a, o.wer); felder.forEach(function (f) { var art = f === 'geb' ? 'vor' : 'text'; if (p) { if (!lies(p, f, art, tag)) dazu(f, 'person', { stamm: c.a.personen.indexOf(p) }); } else pr(o, f, art, seite, m); }); };
    // Art und Betrag gehören zusammen
    var geld = function (o, seite, m) { var v = lies(o, 'einDa', 'jn'); if (!v) dazu('einDa', seite, m); else if (v === 'ja') { pr(o, 'einArt', 'text', seite, m); pr(o, 'einBetrag', 'betrag', seite, m); } };

    ['nach', 'vor', 'geb', 'staat', 'geburtsort'].forEach(function (f) { if (!lies(q, f, f === 'geb' ? 'vor' : 'text', tag)) dazu(f, 'person', { stamm: c.i }); });
    if (!FAM[q.familienstand]) dazu('familienstand', 'familie', { stamm: c.i });
    if (!c.gilt) dazu('stand', 'bafStart', null, b.stand ? 'veraltet' : '');
    FRAGEN.forEach(function (f) { if (f[3] && !f[3](c)) return; if (PFLICHT.indexOf(f[0]) < 0) pr(b, f[0], f[2], f[1]); else if (!lies(b, f[0], f[2], tag)) dazu(f[0], f[1]); });
    FRAGEN.concat([['fahrten', 'babFahrt', '', nurBa]]).forEach(function (f) { if (c.umzug.indexOf(f[0]) >= 0 && (!f[3] || f[3](c))) dazu(f[0], f[1], null, 'veraltet'); });
    if (c.bafoeg && c.alter >= 18 && ABALTER[b.unabhaengig] && startSpaet(c) && !weiss(b, 'abschnittAb')) dazu('abschnittAb', 'bafEltern', null, 'widerspruch');
    if (c.bafoeg && c.alter >= 18 && unabhStreit(c)) dazu('unabhaengig', 'bafEltern', null, 'widerspruch');
    if (c.i === 0 || b.wohnsitz === 'hier') akteAdresse(); else if (b.wohnsitz === 'anders') adresse(b, 'bafWohnen');
    if (b.ausbAnschrift === 'anders') adresse(b.aus || {}, 'bafWohnen', { bei: 'aus' });
    if (b.bescheid === 'ausbildung' && /^(gleich|offen)$/.test(b.ausbAnschrift)) dazu('bescheid', 'bafKontakt', null, 'widerspruch');
    if (b.bescheid === 'sorge' && (b.schulart === 'hoch' || b.sorge === 'nein')) dazu('bescheid', 'bafKontakt', null, 'widerspruch'); // Sorgerecht nur bei Schülern gefragt und nur bei „ja“ mit Namen
    if (/^e[12]$/.test(b.bescheid) && c[b.bescheid].lage && !erreichbar(c[b.bescheid])) dazu('bescheid', 'bafKontakt', null, 'widerspruch');
    if (monat(b.bwzVon) && monat(b.bwzBis) && !c.bwz && (!c.frueh || c.antragTag)) ['bwzVon', 'bwzBis'].forEach(function (id) { dazu(id, 'bafZeitraum', null, c.frueh ? 'veraltet' : 'widerspruch'); }); // beide: Der Fehler kann am Anfang oder am Ende liegen
    if (c.bafoeg) { if (!auswahl(b.konkurrenz, KONK)) dazu('konkurrenz', 'bafEinnahmen'); var bt = reihe(b.beantragt); if (!bt || !bt.every(txt)) dazu('beantragt', 'bafEinnahmen'); }
    if (c.bafoeg && b.schulart === 'schule' && b.sorge === 'ja') { pr(b.sorgeP, 'name', 'text', 'bafSorge', { bei: 'sorgeP' }); adresse(b.sorgeP || {}, 'bafSorge', { bei: 'sorgeP' }); }
    if (!c.bafoeg) { var fa = reihe(b.fahrten); if (!fa) dazu('fahrten', 'babFahrt'); else fa.forEach(function (z, nr) { var m = { bei: 'fahrten', nr: nr }; ['zweck', 'womit', 'von', 'nach'].forEach(function (k) { pr(z, k, 'text', 'babFahrt', m); }); if (!lies(z, 'kosten', 'betrag') && !txt(z.km)) dazu('kosten', 'babFahrt', m); }); }

    // Eigene Einnahmen im Bewilligungszeitraum
    if (c.mitGeld && c.bwz) {
      if (!lies(b, 'einnahmen', 'jn')) dazu('einnahmen', 'bafEinnahmen'); else if (c.einAlt) dazu('einnahmen', 'bafEinnahmen', null, 'veraltet'); else if (einStreit(c)) dazu('einnahmen', 'bafEinnahmen', null, 'widerspruch');
      else if (b.einnahmen === 'ja') {
        var e = b.ein || {}, k = Object.keys(einArten(c)), offen = k.filter(function (x) { return !lies(e, x, 'oderNein'); }); offen.forEach(function (x) { dazu(x, 'bafEinnahmen', { bei: 'ein' }); });
        if (!offen.length && !k.some(function (x) { return cent(e[x]); })) dazu('einnahmen', 'bafEinnahmen', null, 'widerspruch'); if (cent(e.arbeit) && !lies(b, 'vl', 'jn')) dazu('vl', 'bafEinnahmen');
      }
    }
    // Vermögen am Tag des Antrags
    if (c.bafoeg && c.grenze) {
      if (!lies(b, 'wenigVermoegen', 'jn')) dazu('wenigVermoegen', 'bafVermoegen'); else if (c.vermAlt) dazu('wenigVermoegen', 'bafVermoegen', null, 'veraltet'); else if (vermStreit(c)) dazu('wenigVermoegen', 'bafVermoegen', null, 'widerspruch');
      else if (b.wenigVermoegen === 'nein') { var v = b.verm || {}, leer = Object.keys(VERM).concat(Object.keys(VERMX)).filter(function (x) { return !lies(v, x, 'oderNein'); }); leer.forEach(function (x) { dazu(x, 'bafVermoegen', { bei: 'verm' }); });
        if (!leer.length && vermSumme(c) < c.grenze * 100) dazu('wenigVermoegen', 'bafVermoegen', null, 'widerspruch'); }
    }
    // Werdegang: ganze Zeilen, ohne Lücke
    if (c.werdegang) {
      var w = Array.isArray(b.werdegang) ? b.werdegang : [], ganz = true; if (!w.length) dazu('werdegang', 'bafWerdegang');
      w.forEach(function (z, nr) { zeileFehlt(z).forEach(function (f) { ganz = false; dazu(f, 'bafWerdegang', { bei: 'werdegang', nr: nr }); }); });
      if (w.length && ganz && luecke(w, tag)) dazu('werdegang', 'bafWerdegang', null, luecke(w, tag));
    }
    // Eigene Kinder
    if (/^(ja|nein)$/.test(b.kinder)) fehltKind(c, null, b).forEach(function (i) { dazu('kinder', 'bafKinder', { wen: i }, 'widerspruch'); });
    if (b.kinder === 'ja') { var ki = b.kinderListe || []; if (!ki.length) dazu('kinderListe', 'bafKinder'); ki.forEach(function (o, nr) {
      var m = { bei: 'kinderListe', nr: nr }, s = 'bafKinder', geb = person(c, o).da.geb; if (o.wer && o.wer === q.id) { dazu('wer', s, m, 'widerspruch'); return; } stamm(o, ['nach', 'vor', 'geb'], s, m); pr(o, 'wohnt', 'jn', s, m); if (!c.bafoeg) return;
      pr(o, 'ausb', 'jn', s, m); if (o.ausb === 'ja') { pr(o, 'staette', 'text', s, m); pr(o, 'art', 'text', s, m); } if (weiss(o, 'geb')) pr(o, 'voll18', 'jn', s, m); if (volljaehrig(c, geb, o)) geld(o, s, m);
      if (o.wohnt === 'ja' && unter14(c, geb)) { pr(o, 'zuschlag', 'jn', s, m); if (o.zuschlag === 'ja') { pr(o, 'auchAnderer', 'jn', s, m); if (o.auchAnderer === 'ja') stamm(o.anderer || {}, ['nach', 'vor', 'geb'], s, { bei: 'kinderListe', nr: nr, teil: 'anderer' }); } }
    }); }
    // Eltern und Ehegatte
    var anschriftFehlt = function (o, m) {
      if (o.lage === 'akte') { akteAdresse(); return; }
      if (['aktuell', 'zuletzt', 'unbekannt'].indexOf(o.anschriftLage) < 0) dazu('anschriftLage', 'bafEltern', m); else if (o.anschriftLage !== 'unbekannt') adresse(o, 'bafEltern', m);
    };
    ['e1', 'e2'].forEach(function (wo) {
      var o = c[wo], m = { bei: wo }; if (['akte', 'aussen', 'verstorben', 'unbekannt', 'keine'].indexOf(o.lage) < 0) { dazu('lage', 'bafEltern', m); return; }
      if (o.lage === 'unbekannt' || o.lage === 'keine') return;
      if (o.lage === 'akte') { var p = nachId(c.a, o.wer); if (!p) { dazu('wer', 'bafEltern', m); return; } if (keinElternteil(c, p, wo)) dazu('wer', 'bafEltern', Object.assign({ ausweg: 'aussen' }, m), 'widerspruch'); }
      if (o.lage === 'aussen' && o.mensch === 'offen') dazu('mensch', 'bafEltern', m); stamm(o, ['nach', 'vor', 'geb', 'staat'], 'bafEltern', m);
      if (o.lage === 'verstorben') pr(o, 'gestorben', 'vor', 'bafEltern', m); else anschriftFehlt(o, m);
    });
    if (c.e1.lage === 'keine' && c.e2.lage === 'keine') dazu('lage', 'bafEltern', { bei: 'e2' }, 'widerspruch');
    if (lebt(c.e1) && lebt(c.e2)) { var ee = elternEhe(c); if (!ee.wert) dazu('elternEhe', 'bafEltern', null, ee.streit ? 'widerspruch' : ''); }
    if (c.ehe) { if (!lebt(c.ehe)) dazu('lage', 'bafEltern', { bei: 'ehe' }); else { if (c.ehe.lage === 'aussen' && c.ehe.mensch === 'offen') dazu('mensch', 'bafEltern', { bei: 'ehe' }); stamm(c.ehe, ['nach', 'vor', 'geb', 'staat'], 'bafEltern', { bei: 'ehe' }); anschriftFehlt(c.ehe, { bei: 'ehe' }); } }
    if (c.mitGeld) gefragt(c).forEach(function (wo) {
      var o = c[wo], x = person(c, o), m = { bei: wo }, s = 'bafErklaerung', f = function (id, art, seite) { pr(o, id, art, seite || s, m); };
      f('ausfuellen', wo === 'ehe' || o.lage === 'akte' ? ['hier', 'selbst', 'verweigert'] : ['hier', 'selbst', 'verweigert', 'unerreichbar']); if (o.ausfuellen !== 'hier') return;
      if (!FAM[x.familienstand]) { if (x.p) dazu('familienstand', 'familie', { stamm: x.i }); else dazu('familienstand', s, m); } else if (wo === 'ehe' && FAM[x.familienstand] !== '2') dazu('familienstand', s, m, 'widerspruch');
      if (c.bafoeg) {
        var be = berufe(o); if (!be.l.length) dazu('beruf', s, m, be.streit ? 'widerspruch' : ''); else if (be.l[0] === 'nicht') f('nichtSeit', 'vor');
        f('inAusbildung', 'jn'); if (o.inAusbildung === 'ja') f('ausbildungArt', 'text'); f('behFreibetrag', 'jn'); f('pflege', 'jn'); f('unterhaltDa', 'jn');
        if (o.unterhaltDa === 'ja') { if (!(o.unterhalt || []).length) dazu('unterhalt', s, m); (o.unterhalt || []).forEach(function (y, nr) { var n = { bei: wo, teil: 'unterhalt', nr: nr }; stamm(y, ['nach', 'vor', 'geb'], s, n); pr(y, 'grund', 'text', s, n); geld(y, s, n); pr(y, 'ausb', 'jn', s, n); if (y.ausb === 'ja') { pr(y, 'art', 'text', s, n); pr(y, 'ende', 'ab', s, n); } }); }
      }
      f('kinderDa', 'jn', 'bafGeschwister'); if (/^(ja|nein)$/.test(o.kinderDa)) fehltKind(c, wo, o).forEach(function (i) { dazu('kinderDa', 'bafGeschwister', { bei: wo, wen: i }, 'widerspruch'); });
      if (o.kinderDa === 'ja') { if (!(o.kinder || []).length) dazu('kinder', 'bafGeschwister', m); (o.kinder || []).forEach(function (y, nr) {
        var n = { bei: wo, teil: 'kinder', nr: nr }, t = 'bafGeschwister'; if (y.wer && y.wer === q.id) { dazu('wer', t, n, 'widerspruch'); return; } // die antragstellende Person nicht noch einmal
        stamm(y, ['nach', 'vor', 'geb'], t, n); pr(y, 'wohnt', 'jn', t, n); pr(y, 'gemeinsam', ['ja', 'nur', 'stief'], t, n); if (weiss(y, 'geb')) pr(y, 'voll18', 'jn', t, n); if (volljaehrig(c, person(c, y).da.geb, y)) geld(y, t, n);
        pr(y, 'ausb', 'jn', t, n); if (y.ausb === 'ja') { ['staette', 'art', 'klasse'].forEach(function (g) { pr(y, g, 'text', t, n); }); pr(y, 'beginn', 'datum', t, n); pr(y, 'ende', 'ab', t, n); pr(y, 'beh', 'jn', t, n); } }); }
      if (c.bwz) einkommenFehlt(c, einkJahr(c, x), m, dazu, pr);
    });
  }
  function einkommenFehlt(c, o, m, dazu, pr) {
    var s = 'bafEinkommen', f = function (id, art) { pr(o, id, art, s, m); }; if (!lies(o, 'keine', 'jn')) { dazu('keine', s, m); return; } if (o.keine === 'ja') { if (trotzdem(o)) dazu('keine', s, m, 'widerspruch'); return; }
    if (!(Array.isArray(o.als) && o.als.some(function (y) { return ALS.indexOf(y) >= 0; }))) dazu('als', s, m); f('bescheid', 'jn'); if (o.bescheid === 'ja') f('einspruch', 'jn'); if (o.bescheid === 'nein') f('erklaerung', 'jn'); if (o.bescheid === 'ja' || (o.bescheid === 'nein' && o.erklaerung === 'ja')) f('amt', 'text'); f('vl', 'jn');
    Object.keys(POSTEN).forEach(function (y) { if ((OHNEBESCHEID.indexOf(y) < 0 || o.bescheid === 'nein') && !lies(o.posten, y, 'oderNein')) dazu(y, s, { bei: m.bei, teil: 'posten' }); });
    var leer = true, offen = false; Object.keys(LISTEN).forEach(function (y) { if (y === 'einkuenfte' && o.bescheid !== 'nein') return; var l = reihe(o[y]); if (!l) { offen = true; dazu(y, s, m); return; } if (l.length) leer = false; l.forEach(function (z, nr) { LISTEN[y][0].forEach(function (g) { pr(z, g, artVon(g), s, { bei: m.bei, teil: y, nr: nr }); }); }); });
    if (!offen && leer && o.bescheid === 'nein' && ['kapital', 'minijob', 'erlass'].every(function (y) { return lies(o.posten, y, 'oderNein') && !cent(o.posten[y]); })) dazu('keine', s, m, 'widerspruch'); // „Einkommen ja“, aber nirgends welches
  }
  // Kinder der Akte, die in der Liste stehen müssten → [Index]. wo = null: eigene Kinder (Formblatt 04), sonst weitere Kinder der erklärenden Person (Formblatt 03, Seite 2).
  // Verhältnis bekannt: danach. Bei Person 1 zählt ein Kind auch ohne Angabe; Geschwister nur unter 18 (ältere nur, wenn unterhalten oder in Ausbildung → wird nicht behauptet)
  function fehltKind(c, wo, o) {
    var ps = c.a.personen || [], wer = wo ? nachId(c.a, c[wo].wer) : c.q, r = wer === ps[0] ? 'zuMir' : wer && wer.rolle === 'partner' ? 'zuPartner' : '', l = (wo ? (o.kinderDa === 'ja' ? o.kinder : []) : (o.kinder === 'ja' ? o.kinderListe : [])) || [], aus = []; if (!r) return aus;
    ps.forEach(function (p, i) {
      if (!i || p.rolle !== 'kind' || p === c.q || p === wer || l.some(function (y) { return y.wer === p.id; }) || (o.nichtKind || []).indexOf(p.id) >= 0) return;
      var z = (p.kg || {})[r] || (p.kiz || {})[r] || '', n = A().alter(p.geb, c.tag); if (z ? (wo ? /^(keins|geschwister)$/ : /^(stief|pflege|enkel|keins|geschwister)$/).test(z) : r === 'zuPartner') return; if (!wo || (n !== null && n < 18)) aus.push(i); }); return aus;
  }
  function artVon(g) { return g === 'betrag' ? 'betrag' : g === 'beginn' ? 'datum' : 'text'; }
  function berufe(o) { var l = (Array.isArray(o.beruf) ? o.beruf : []).filter(function (y) { return BERUF.indexOf(y) >= 0; }); return l.length > 1 && l.indexOf('nicht') >= 0 ? { l: [], streit: true } : { l: l }; }
  // TEXT zum Widerspruch 'wer' (ausweg: 'aussen'): „Diese Person kann nach deinen Angaben kein Elternteil sein. Prüfe die Auswahl und das Geburtsdatum. Stimmt beides, trage den Elternteil als Person außerhalb der Akte ein.“
  // Dieselbe Person zweimal, die antragstellende Person selbst, ihr Ehegatte, oder jemand, zu dem das Kind schon als Stief-, Pflege- oder Enkelkind angegeben ist
  function keinElternteil(c, p, wo) {
    var q = c.q, r = p === (c.a.personen || [])[0] ? 'zuMir' : p.rolle === 'partner' ? 'zuPartner' : '', z = r && q.rolle === 'kind' ? (q.kg || {})[r] || (q.kiz || {})[r] : '', an = c[wo === 'e1' ? 'e2' : 'e1'];
    var ich = (c.a.personen || [])[0], y = A().datum(p.geb), u = A().datum(q.geb);
    if ((q === ich && /^(partner|kind)$/.test(p.rolle)) || (q.rolle === 'partner' && p === ich) || (y && u && +u.slice(6) - +y.slice(6) < 12)) return true; // Partner, eigenes Kind, Gleichaltrige oder Jüngere
    return p === q || (an.lage === 'akte' && an.wer === p.id) || (!!c.ehe && c.ehe.wer === p.id) || /^(stief|pflege|enkel|keins|geschwister)$/.test(z || '');
  }
  function zwischen(z) { return /^zwischenzeit$/i.test(txt(z.name)); }
  function zeileFehlt(z) { var f = []; if (!monat(z.von)) f.push('von'); if (!monat(z.bis) && z.laufend !== 'ja') f.push('bis'); if (!txt(z.name)) f.push('name'); else if (!zwischen(z)) { if (!txt(z.art)) f.push('art'); if (!txt(z.abschluss) && z.laufend !== 'ja') f.push('abschluss'); } return f; }
  function sortiert(w) { return w.slice().sort(function (x, y) { var v = monat(x.von).iso, u = monat(y.von).iso; return v < u ? -1 : v > u ? 1 : 0; }); }
  function luecke(w, tag) {
    var zahl = function (iso) { return +iso.slice(0, 4) * 12 + +iso.slice(5, 7); }, jetzt = zahl(String(tag)), ende = 0, fehler = '';
    sortiert(w).forEach(function (z) { var v = zahl(monat(z.von).iso), b = z.laufend === 'ja' ? Math.max(jetzt, v) : zahl(monat(z.bis).iso); if (b < v) fehler = 'widerspruch'; if (ende && v > ende + 1 && !fehler) fehler = 'luecke'; ende = Math.max(ende, b); }); return fehler || (ende < jetzt ? 'luecke' : ''); // „lückenlos“: bis zum heutigen Monat
  }
  function werdegangDa(c) { var w = c.b.werdegang; return c.werdegang && Array.isArray(w) && w.length && !w.some(function (z) { return zeileFehlt(z).length; }) && !luecke(w, c.tag) ? sortiert(w) : []; }

  // ---------- Einträge: { k, wert } Text, { k } Kreuz; name, zeig: Bezeichnung und Anzeige für Beiblatt und Datenblatt. k mit Punkt: Teil einer Zeile, die nur ganz eingetragen wird (k1a.staette) ----------
  function werkzeug(c, art) {
    var aus = []; aus.art = art; aus.blatt = []; // blatt: hat im Vordruck keinen Platz
    var rein = function (e, name, zu, zeig) { if (name) e.name = name; if (zeig) e.zeig = zeig; (zu ? aus.blatt : aus).push(e); };
    var w = { aus: aus, t: function (k, v, name, zu, zeig) { v = txt(v); if (v) rein({ k: k, wert: v }, name, zu, zeig); }, x: function (k, name, zu, zeig) { rein({ k: k }, name, zu, zeig); }, jn: function (k, v, name, zu) { if (v === 'ja' || v === 'nein') rein({ k: k + '_' + v }, name, zu, v); } };
    // Datum in Kästchen TTMMJJJJ; lage: 'vor' (nie nach heute), 'ab' (nie vor heute), 'datum'
    w.d = function (k, v, lage, name, zu) { var d = lies({ v: v }, 'v', lage, c.tag); if (d) w.t(k, d.replace(/\./g, ''), name, zu, d); };
    return w;
  }
  function volle(p) { return txt(p.nach) && txt(p.vor) ? txt(p.nach) + ', ' + txt(p.vor) : ''; }
  function adresseGanz(o) { return !!lies(o, 'land', 'land') && ADR.every(function (f) { return ohneFeld(o, f[0]) || lies(o, f[0], f[1]); }); }
  function anschriftText(o) { return [txt(txt(o.str) + ' ' + (ohneFeld(o, 'nr') ? '' : txt(o.nr))), txt([landCode(o.land), ohneFeld(o, 'plz') ? '' : o.plz, o.ort].map(txt).join(' '))].join(', '); }
  function erreichbar(o) { return lebt(o) && (o.lage === 'akte' || o.anschriftLage === 'aktuell' || !o.anschriftLage); } // Bescheid nur an eine bekannte, aktuelle Anschrift
  // Anschrift nur ganz. zuletzt: Zusatz im Feld Ort (Hinweis zu Zeile 36 und 41)
  function anschrift(w, v, o, zuletzt) { if (!adresseGanz(o)) return; w.t(v + 'str', o.str); if (!ohneFeld(o, 'nr')) w.t(v + 'nr', o.nr); if (!ohneFeld(o, 'plz')) w.t(v + 'plz', lies(o, 'plz', 'plz')); w.t(v + 'ort', txt(o.ort) + (zuletzt ? ', zuletzt' : '')); w.t(v + 'land', landCode(o.land)); }
  function akteWohnung(c) { return ohneWohnung(c.a) ? {} : (c.a.personen || [])[0] || {}; }
  function wohnsitz(c) { return c.i === 0 || c.b.wohnsitz === 'hier' ? akteWohnung(c) : c.b.wohnsitz === 'anders' ? c.b : {}; }
  function betrag(v) { return cent(v) ? A().betrag(v) : ''; } // 0 ist kein Betrag
  function keins(v) { return !!lies({ v: v }, 'v', 'oderNein') && !cent(v); } // „nein“ oder 0
  function konto(c) { // { iban, inhaber (nur, wenn nicht die antragstellende Person) }
    var ich = (c.a.personen || [])[0] || {}, i = A().iban(c.pr.iban); if (!i || (c.i > 0 && c.b.konto !== 'akte')) return null;
    var wer = txt(c.pr.inhaber) || volle(ich); (c.a.personen || []).forEach(function (p) { if (volle(p) && wer && !W().fremdesKonto({ inhaber: wer }, p)) wer = volle(p); }); return wer ? { iban: i, inhaber: W().fremdesKonto({ inhaber: wer }, c.q) ? wer : '' } : null;
  }
  function telefon(c) { return c.i ? txt(c.b.tel) : txt(c.b.tel) || txt(c.q.tel); }
  function geschlecht(c, p) { return G[((c.pr.personen || {})[p.id] || {}).geschlecht] || ''; }
  function kopfPerson(c, w, v) { w.t(v + 'nach', c.q.nach); w.t(v + 'vor', c.q.vor); w.d(v + 'geb', c.q.geb, 'vor'); w.t(v + 'ort', c.q.geburtsort); }

  function namenDa(o, p) { return ['nach', 'vor'].every(function (f) { return txt(p.da[f]) || (!p.p && weiss(o, f)); }); }

  function blatt1(c) {
    var b = c.b, q = c.q, w = werkzeug(c, 'BAF1'), t = w.t, x = w.x, jn = w.jn, K = A();
    t('kopf', volle(q)); t('staette', b.staette); t('klasse', b.klasse); t('abschluss', b.abschluss); jn('vollzeit', b.vollzeit); jn('frueher', b.frueher); if (b.frueher === 'ja') { t('amt', b.amt); t('nummer', lies(b, 'nummer', 'nummer')); }
    t('nach', q.nach); t('vor', q.vor); t('gebname', q.geburtsname); w.d('geb', q.geb, 'vor'); t('fs', FAM[q.familienstand], 'Familienstand', false, FAMTEXT[q.familienstand] || q.familienstand); t('gebort', q.geburtsort); t('g', geschlecht(c, q), 'Geschlecht', false, GTEXT[geschlecht(c, q)]); t('staat', q.staat); if (lebt(c.ehe)) t('eheStaat', person(c, c.ehe).da.staat); if (b.kinder === 'ja') x('kinder');
    anschrift(w, 'w_', wohnsitz(c)); jn('beiEltern', b.beiEltern); if (b.beiEltern === 'nein') jn('eigentum', b.eigentumEltern); if (b.ausbAnschrift === 'anders') anschrift(w, 'a_', b.aus || {});
    t('tel', telefon(c)); t('mail', b.mail);
    if (lies(b, 'bescheid', ['wohnsitz', 'ausbildung', 'e1', 'e2', 'sorge', 'vollmacht']) && !(b.bescheid === 'ausbildung' && b.ausbAnschrift !== 'anders') && !(b.bescheid === 'sorge' && !(b.schulart === 'schule' && b.sorge === 'ja')) && !(/^e[12]$/.test(b.bescheid) && !erreichbar(c[b.bescheid]))) x('an_' + b.bescheid);
    var ko = konto(c); if (ko) { t('iban', ko.iban); t('inhaber', ko.inhaber); }
    if (KV.indexOf(b.kv) >= 0) x('kv_' + b.kv, 'Krankenversicherung', false, { familie: 'gesetzlich familienversichert', student: 'studentisch gesetzlich versichert', privat: 'privat versichert', freiwillig: 'freiwillig gesetzlich versichert', anders: 'anders versichert' }[b.kv]);
    jn('pv', b.pvSelbst, 'Selbst beitragspflichtig pflegeversichert'); if (b.pvSelbst === 'ja') { var st = K.steuer(((c.pr.personen || {})[q.id] || {}).steuer); if (st && !K.doppelt(c.pr, 'steuer', q.id)) t('steuer', st); }
    ['e1', 'e2'].forEach(function (wo) {
      var o = c[wo], v = wo + '_', p = person(c, o), s = p.da; if ((!lebt(o) && o.lage !== 'verstorben') || (o.lage === 'akte' && (!p.p || keinElternteil(c, p.p, wo))) || !namenDa(o, p)) return;
      t(v + 'nach', s.nach); t(v + 'vor', s.vor); t(v + 'g', p.g, (wo === 'e1' ? '1' : '2') + '. Elternteil: Geschlecht', false, GTEXT[p.g]); w.d(v + 'geb', s.geb, 'vor'); t(v + 'staat', s.staat);
      if (o.lage === 'verstorben') w.d(v + 'tot', o.gestorben, 'vor'); else if (o.lage === 'akte') anschrift(w, v, akteWohnung(c)); else if (/^(aktuell|zuletzt)$/.test(o.anschriftLage)) anschrift(w, v, o, o.anschriftLage === 'zuletzt');
    });
    var ee = lebt(c.e1) && lebt(c.e2) ? elternEhe(c).wert : (c.e1.lage === 'verstorben' && (lebt(c.e2) || c.e2.lage === 'verstorben')) || (c.e2.lage === 'verstorben' && lebt(c.e1)) ? 'nein' : ''; // „leben und sind … verheiratet“ trifft nicht zu, wenn jemand verstorben ist
    if (ee) x('elternEhe_' + ee);
    var l = auswahl(b.konkurrenz, KONK); if (l) { l.forEach(function (k) { x('k_' + k); }); if (!l.length) x('k_keine'); }
    if (c.bwz) { t('von', c.bwz.von.lang, 'Bewilligungszeitraum von', false, c.bwz.von.zeig); t('bis', c.bwz.bis.lang, 'Bewilligungszeitraum bis', false, c.bwz.bis.zeig); }
    var bt = (reihe(b.beantragt) || []).map(txt).filter(Boolean); bt.forEach(function (y, i) { t('s.' + (i + 1), y, 'Beantragte Sozialleistung ' + (i + 1), bt.length > MAX.beantragt); }); t('riester', betrag(b.riester), 'Riester-Beiträge im Jahr (Euro)');
    if (c.bwz && !c.einAlt && !einStreit(c)) { jn('ein', b.einnahmen, 'Einnahmen im Bewilligungszeitraum'); if (b.einnahmen === 'ja') { Object.keys(EIN).forEach(function (k) { t('ein_' + k, betrag((b.ein || {})[k]), EIN[k] + ' (Euro, gesamter Zeitraum)'); }); if (cent((b.ein || {}).arbeit) && b.vl === 'ja') x('vl', 'Darin vermögenswirksame Leistungen des Arbeitgebers'); } }
    if (c.grenze && !c.vermAlt && !vermStreit(c)) { jn(c.grenze === 10000 ? 'v63' : 'v64', b.wenigVermoegen, 'Vermögen unter ' + (c.grenze === 10000 ? '10.000' : '30.000') + ' Euro');
      if (b.wenigVermoegen === 'nein') { Object.keys(VERM).forEach(function (k) { var v = lies(b.verm, k, 'oderNein'); if (v && !cent(v)) x('v_' + k + '_nein', VERM[k], false, 'nein'); else t('v_' + k, v, VERM[k] + ' (Euro)'); }); Object.keys(VERMX).forEach(function (k) { t('v_' + k, betrag((b.verm || {})[k]), VERMX[k] + ' (Euro)'); }); } }
    var wg = werdegangDa(c), zu = wg.length > MAX.werdegang; wg.forEach(function (z, i) {
      var nr = i + 1, n = 'Zeile ' + nr + ': '; t('w.von' + nr, monat(z.von).kurz, n + 'von', zu, monat(z.von).zeig); if (z.laufend !== 'ja') t('w.bis' + nr, monat(z.bis).kurz, n + 'bis', zu, monat(z.bis).zeig); t('w.name' + nr, zwischen(z) ? 'Zwischenzeit' : z.name, n + 'Ausbildungsstätte/Arbeitgeber, Ort', zu); if (!zwischen(z)) { t('w.art' + nr, z.art, n + 'Schulart/Tätigkeit', zu); t('w.abschluss' + nr, z.abschluss, n + 'Abschluss/Bruttolohn', zu); } });
    if (b.schulart === 'schule') { if (b.sorge === 'nein') x('sorge_nein'); if (b.sorge === 'ja') { x('sorge_ja'); if (txt((b.sorgeP || {}).name)) { t('so_name', b.sorgeP.name); anschrift(w, 'so_', b.sorgeP); } } }
    return w.aus;
  }

  function blatt4(c) {
    var b = c.b, w = werkzeug(c, 'BAF4'), t = w.t, erster = ''; t('kopf', volle(c.q)); kopfPerson(c, w, ''); t('gebname', c.q.geburtsname); if (b.kinder !== 'ja') return w.aus;
    zeilenP(c, b.kinderListe).forEach(function (o, i) {
      var n = i + 1, zu = n > MAX.kinder4, p = person(c, o).da, v = 'k' + n, s = n + '. Kind: ';
      t(v + 'n.nach', p.nach, s + 'Name', zu); t(v + 'n.vor', p.vor, s + 'Vorname', zu); w.d(v + 'n.geb', p.geb, 'vor', s + 'Geburtsdatum', zu); w.jn(v + '_wohnt', o.wohnt, s + 'wohnt mit mir in einem Haushalt', zu);
      if (o.ausb === 'ja' && txt(o.staette) && txt(o.art)) { t(v + 'a.staette', o.staette, s + 'Ausbildungsstätte', zu); t(v + 'a.art', o.art, s + 'Ausbildungsverhältnis', zu); }
      kindGeld(c, w, v, o, p, s, zu); if (o.wohnt !== 'ja' || !unter14(c, p.geb) || o.zuschlag !== 'ja') return; w.x(v + '_zuschlag', s + 'Kinderbetreuungszuschlag soll mir gewährt werden', zu);
      if (zu || o.auchAnderer !== 'ja') return; if (!o.anderer || !gueltig(c, o.anderer)) return; var an = person(c, o.anderer).da, id = teilname(an) + '|' + A().datum(an.geb); // Erklärung des anderen Elternteils: nur Namen, nie Unterschrift; das Blatt fasst eine Person
      if (!erster) { erster = id; t('an.nach', an.nach); t('an.vor', an.vor); w.d('an.geb', an.geb, 'vor'); } if (erster === id) { t('d' + n + '.nach', p.nach); t('d' + n + '.vor', p.vor); }
    }); return w.aus;
  }
  function kindGeld(c, w, v, o, p, s, zu) { if (volljaehrig(c, p.geb, o)) geldZeile(w, v, o, s, zu); }
  function geldZeile(w, v, o, s, zu) { var g = A().betrag(o.einBetrag); if (o.einDa === 'ja' && txt(o.einArt) && g) { w.t(v + 'e.art', o.einArt, s + 'Art der Einnahmen', zu); w.t(v + 'e.betrag', g, s + 'monatliche Einnahmen brutto (Euro)', zu); } }

  function blatt3(c, wo) {
    var w = werkzeug(c, 'BAF3'), t = w.t, x = w.x, jn = w.jn, o = c[wo], p, s; if (!lebt(o)) return w.aus; p = person(c, o); s = p.da; if (wo !== 'ehe' && o.lage === 'akte' && (!p.p || keinElternteil(c, p.p, wo))) return w.aus;
    t('kopf', volle(c.q)); if (namenDa(o, p)) t('kopfE', teilname(s)); x(wo === 'ehe' ? 'vonEhe' : 'vonEltern'); kopfPerson(c, w, 'q_');
    if (namenDa(o, p)) { t('nach', s.nach); t('vor', s.vor); w.d('geb', s.geb, 'vor'); if (p.g) x('g_' + p.g); if (o.lage === 'akte') anschrift(w, '', akteWohnung(c)); else if (o.anschriftLage === 'aktuell') anschrift(w, '', o); } // die letzte bekannte Anschrift ist nicht die eigene
    if (o.ausfuellen !== 'hier' || !namenDa(o, p)) return w.aus; // Rest füllt diese Person selbst aus
    if (wo !== 'ehe' || FAM[p.familienstand] === '2') t('fs', FAM[p.familienstand], 'Familienstand', false, FAMTEXT[p.familienstand] || p.familienstand); berufe(o).l.forEach(function (y) { if (y === 'nicht') w.d('nichtSeit', o.nichtSeit, 'vor'); else x('b_' + y); });
    jn('ausb', o.inAusbildung); if (o.inAusbildung === 'ja') t('ausbArt', o.ausbildungArt); t('tel', txt(o.tel) || (p.i === 0 ? s.tel : '')); t('mail', o.mail); if (o.behFreibetrag === 'ja') x('beh'); if (o.pflege === 'ja') x('pflege');
    if (o.kinderDa === 'ja') zeilenP(c, o.kinder).forEach(function (y, i) {
      var n = i + 1, zu = n > MAX.kinder3, k = person(c, y).da, v = 'k' + n, l = n + '. Kind: ';
      t(v + 'n.nach', k.nach, l + 'Name', zu); t(v + 'n.vor', k.vor, l + 'Vorname', zu); w.d(v + 'n.geb', k.geb, 'vor', l + 'Geburtsdatum', zu); jn(v + '_wohnt', y.wohnt, l + 'wohnt bei den Eltern/einem Elternteil', zu);
      if (/^(ja|nur|stief)$/.test(y.gemeinsam)) x(v + '_gem_' + y.gemeinsam, l + 'Verhältnis', zu, { ja: 'gemeinsames Kind', nur: 'Kind nur der erklärenden Person', stief: 'Stief-, Pflege- oder Enkelkind im Haushalt' }[y.gemeinsam]);
      kindGeld(c, w, v, y, k, l, zu); if (y.ausb !== 'ja') return;
      if (txt(y.staette) && txt(y.art)) { t(v + 'a.staette', y.staette, l + 'Ausbildungsstätte', zu); t(v + 'a.art', y.art, l + 'Ausbildungsverhältnis', zu); t(v + 'a.klasse', y.klasse, l + 'Klasse/Semester', zu); w.d(v + 'a.beginn', y.beginn, 'datum', l + 'Ausbildungsbeginn', zu); w.d(v + 'a.ende', y.ende, 'ab', l + 'voraussichtliches Ausbildungsende', zu); } if (y.beh === 'ja') x(v + '_beh', l + 'Ausbildungsmaßnahme für Menschen mit Behinderung', zu); });
    if (o.unterhaltDa === 'ja') zeilenP(c, o.unterhalt).filter(function (y) { return txt(y.grund) || weiss(y, 'grund'); }).forEach(function (y, i) {
      var zu = i >= MAX.unterhalt, k = person(c, y).da, v = i ? 'u' + (i + 1) : 'u', l = 'Unterhaltsberechtigte Person ' + (i + 1) + ': ';
      t(v + 'n.nach', k.nach, l + 'Name', zu); t(v + 'n.vor', k.vor, l + 'Vorname', zu); w.d(v + 'n.geb', k.geb, 'vor', l + 'Geburtsdatum', zu); t(v + 'n.grund', y.grund, l + 'Grund der Unterhaltspflicht', zu);
      geldZeile(w, v, y, l, zu); if (y.ausb === 'ja' && txt(y.art)) { t(v + 'a.art', y.art, l + 'Art der Ausbildung', zu); w.d(v + 'a.ende', y.ende, 'ab', l + 'voraussichtliches Ausbildungsende', zu); } });
    einkommen(c, w, einkJahr(c, p)); return w.aus;
  }
  // Einkommen nur für das richtige Jahr und bei gültigem Stand (ein Steuerbescheid kann inzwischen da sein)
  function einkommenGilt(c, e) { return c.gilt && !!c.bwz && /^(ja|nein)$/.test(e.keine) && !(e.keine === 'ja' && trotzdem(e)); }
  function zeilenEink(e, y) { return y === 'einkuenfte' && e.bescheid !== 'nein' ? [] : (reihe(e[y]) || []).filter(function (z) { return LISTEN[y][0].every(function (g) { return lies(z, g, artVon(g)) || (g !== 'betrag' && g !== 'art' && weiss(z, g)); }); }); }
  function einkommen(c, w, e) {
    if (!einkommenGilt(c, e)) return; if (e.keine === 'ja') { w.x('keine'); return; }
    (Array.isArray(e.als) ? e.als : []).forEach(function (y) { if (ALS.indexOf(y) >= 0) w.x('als_' + y); }); w.jn('bescheid', e.bescheid); if (e.bescheid === 'ja' && e.einspruch === 'ja') w.x('einspruch'); if (e.bescheid === 'nein' && e.erklaerung === 'ja') w.x('erklaerung', 'Steuererklärung abgegeben oder geplant'); if (e.bescheid === 'ja' || (e.bescheid === 'nein' && e.erklaerung === 'ja')) w.t('finanzamt', e.amt); if (e.vl === 'ja') w.x('vl');
    Object.keys(POSTEN).forEach(function (y) { if (OHNEBESCHEID.indexOf(y) < 0 || e.bescheid === 'nein') w.t('p_' + y, betrag((e.posten || {})[y]), POSTEN[y] + ' (Euro, ganzes Jahr)'); });
    Object.keys(LISTEN).forEach(function (y) { zeilenEink(e, y).forEach(function (z, i) { LISTEN[y][0].forEach(function (g) { var k = y + (i + 1) + '.' + g, l = LISTE_NAME[y] + ' ' + (i + 1) + ': ' + FELD_NAME[g], zu = i >= LISTEN[y][1]; if (g === 'beginn') w.d(k, z[g], 'datum', l, zu); else w.t(k, g === 'betrag' ? A().betrag(z[g]) : z[g], l, zu); }); }); });
  }

  // [{ vordruck: 'BAF1' | 'BAF3' | 'BAF4' | 'BAB' | 'ABG', person, bei? }]; BAB und ABG haben keine Datei, nur datenblatt()
  function formulare(a, tag) {
    var aus = []; antraege(a).forEach(function (x) { var c = lage(a, x.i, tag, null, true); if (!c.bafoeg) { aus.push({ vordruck: c.b.will === 'bab' ? 'BAB' : 'ABG', person: x.i }); return; }
      aus.push({ vordruck: 'BAF1', person: x.i }); erklaerungen(c).forEach(function (wo) { aus.push({ vordruck: 'BAF3', person: x.i, bei: wo }); }); if (c.b.kinder === 'ja') aus.push({ vordruck: 'BAF4', person: x.i }); }); return aus;
  }
  function eintraege(a, privat, tag, f) { var c = lage(a, f.person, tag, privat); return !c.bafoeg ? werkzeug(c, f.vordruck).aus : f.vordruck === 'BAF1' ? blatt1(c) : f.vordruck === 'BAF4' ? blatt4(c) : blatt3(c, f.bei); }

  // ---------- Füllen ----------
  // Zeile oder Anschrift, die nur ganz eingetragen wird
  function gruppe(k) { var m = /^(w_|a_|so_|e[12]_|)(str|nr|plz|ort|land)$/.exec(k); return m ? 'adr:' + m[1] : k.indexOf('.') > 0 ? k.slice(0, k.indexOf('.')) : ''; }
  // Passt der Name einer Person nicht, bleibt alles zu dieser Person leer. '*' = das ganze Blatt (antragstellende oder erklärende Person)
  function block(k) {
    var m; if (/^(q_)?(nach|vor)$/.test(k)) return /^/; if ((m = /^(e[12])_(nach|vor)$/.exec(k))) return new RegExp('^' + m[1] + '_'); if ((m = /^(k\d)n\.(nach|vor)$/.exec(k))) return new RegExp('^(' + m[1] + '[nae_]|d' + m[1].slice(1) + '\\.)');
    if (/^un\.(nach|vor)$/.test(k)) return /^u[nae]\./; if (/^an\.|^d\d\./.test(k)) return /^(an|d\d)\./; if (k === 'so_name') return /^so_/; return k === 'inhaber' ? /^(iban|inhaber)$/ : null;
  }
  // Wie WohngeldAntrag.fuellen, dazu: Zeilen, Anschriften und Personen nur ganz, und Kopfzeilen, die auf mehreren Seiten dasselbe Feld sind
  // zeichner: siehe WohngeldAntrag.fuellen (ı, ş, ł, kyrillisch); ohne ihn kommen solche Texte in zuLang
  function fuellen(P, bytes, liste, zeichner) {
    var kopf = {}, zu = [], haupt = liste.filter(function (e) { if (/^kopfE?$/.test(e.k)) { kopf[e.k] = e.wert; return false; } return true; });
    var lauf = function (l) { l.art = liste.art; return W().fuellen(P, bytes, l, FASSUNGEN, zeichner).then(function (r) {
      if (!r.zuLang.length) return r;
      // Runder Betrag zu breit („250.000,00“): ohne „,00“ noch einmal, sonst Beiblatt
      var kurz = false, l2 = l.map(function (e) { if (r.zuLang.indexOf(e.k) < 0 || !/^[\d.]+,00$/.test(e.wert || '')) return e; kurz = true; return Object.assign({}, e, { wert: e.wert.slice(0, -3) }); }); if (kurz) return lauf(l2);
      var bl = r.zuLang.map(block).filter(Boolean), g = r.zuLang.map(gruppe).filter(Boolean);
      return lauf(l.filter(function (e) { var weg = r.zuLang.indexOf(e.k) >= 0 || g.indexOf(gruppe(e.k)) >= 0 || bl.some(function (y) { return y.test(e.k); }); if (weg) zu.push(e.k); return !weg; })); }); };
    return lauf(haupt).then(function (r) {
      var fa = FASSUNGEN.filter(function (x) { return x.id === r.fassung; })[0], e = { bytes: r.bytes, fassung: r.fassung, zuLang: zu, ohneFeld: r.ohneFeld };
      if (zu.some(function (k) { return /^(q_)?(nach|vor)$/.test(k); })) { e.zuLang = zu.concat(Object.keys(kopf)); return e; }
      return W().lesen(P, r.bytes, FASSUNGEN).then(function (d) {
        var n = 0; Object.keys(kopf).forEach(function (k) { var w = d.felder.filter(function (x) { return x.name === fa.kopf[k] && x.art === 'T'; }); if (!w.length) { e.ohneFeld.push(k); return; } var fremd1 = /[^\u0020-\u007e]/.test(kopf[k]), bild = w.map(function (x) { return fremd1 && zeichner && P.soloXfa ? zeichner(kopf[k], x) : null; });
          if (kopf[k].length * 5 > w[0].breite || (/[^\u0020-\u007e\u00a0-\u00ff\u0160\u0161\u017d\u017e]/.test(kopf[k].normalize('NFC')) && bild.some(function (y) { return !y; }))) { zu.push(k); return; } w.forEach(function (x, i) { n++; d.doc.annotationStorage.setValue(x.id, bild[i] ? { value: kopf[k], soloPfad: bild[i] } : { value: kopf[k] }); }); });
        var schluss = function () { try { d.doc.destroy(); } catch (x) { /* schon zu */ } return e; }; return n ? d.doc.saveDocument().then(function (y) { e.bytes = y; return schluss(); }) : schluss(); });
    });
  }
  // Zusätzliches Blatt: was im Vordruck keine Zeile hat oder beim Füllen nicht passte → [{ gruppe, name, wert, zeile }], oben der Kopf
  function anzeige(e, art) {
    var f = FASSUNGEN.filter(function (x) { return x.art === art; })[0].felder[e.k], feld = Array.isArray(f) ? f : [f && f.felder ? 'IBAN' : f, null];
    return { gruppe: titel(e.k, art), name: e.name || feld[0] || e.k, wert: e.zeig || e.wert || feld[1] || 'ja', zeile: zeileVon(e.k, art) };
  }
  function titel(k, art) {
    if (/^w\./.test(k)) return 'Schulischer und beruflicher Werdegang (Seite 5)'; if (/^(k\d+[nae_]|d\d|an\.)/.test(k)) return 'Kinder'; if (/^u\d*[nae]\./.test(k)) return 'Sonstige Unterhaltsberechtigte'; if (/^e[12]_|^elternEhe/.test(k)) return 'Eltern';
    if (art === 'BAF1') return /^v_|^v6/.test(k) ? 'Vermögen' : /^(ein|vl|s\.|riester|von|bis|k_)/.test(k) ? 'Leistungen und Einnahmen' : 'Ausbildung und Person'; return art === 'BAF3' && /^(p_|als_|einkuenfte|renten|ausland|unterhalt|verordnung|keine|bescheid|einspruch|erklaerung|finanzamt|vl)/.test(k) ? 'Einkommen im vorletzten Kalenderjahr' : 'Personen';
  }
  var ZEILE = {
    BAF1: [[/^staette/, '1'], [/^klasse/, '2'], [/^abschluss/, '3'], [/^(amt|nummer)/, '6'], [/^nach/, '7'], [/^(vor|gebname)/, '8'], [/^(geb|fs)$/, '9'], [/^(gebort|g)$/, '10'], [/^(staat|eheStaat)/, '11'], [/^w_/, '13–14'], [/^a_/, '17–18'], [/^tel/, '19'], [/^mail/, '20'], [/^iban/, '24'], [/^inhaber/, '26'], [/^e1_/, '32–36'], [/^e2_/, '37–41'], [/^s\./, '49–50'], [/^riester/, '51'], [/^ein_/, '53–62'], [/^v_(frei|uebergang)/, '76–77'], [/^v_(schulden|lasten)/, '78–79'], [/^v_/, '65–75'], [/^w\./, '80'], [/^so_/, '82–84']],
    BAF3: [[/^q_/, '2–3'], [/^(nach|vor)/, '4'], [/^(geb|fs)/, '5'], [/^(str|nr|plz|ort|land)$/, '7–8'], [/^ausbArt/, '11'], [/^tel/, '12'], [/^mail/, '13'], [/^k2[nae_]/, '23–29'], [/^k\d/, '16–22'], [/^u\d*[nae]\./, '30–33'], [/^finanzamt/, '42'], [/^p_kapital/, '43'], [/^p_minijob/, '44'], [/^einkuenfte/, '45–46'], [/^renten/, '47–49'], [/^p_erlass/, '50'], [/^ausland/, '51'], [/^unterhalt/, '52'], [/^verordnung/, '53–55'], [/^p_/, '57–62']],
    BAF4: [[/^nach/, '1'], [/^(vor|gebname)/, '2'], [/^(geb|ort)/, '3'], [/_zuschlag/, '16'], [/^k2[nae_]/, '8–11'], [/^k3[nae_]/, '12–15'], [/^k\d/, '4–7'], [/^an\./, '18–19'], [/^d/, '20–22']]
  };
  function zeileVon(k, art) { var t = (ZEILE[art] || []).filter(function (x) { return x[0].test(k); })[0]; return t ? t[1] : ''; }
  function beiblatt(a, privat, tag, f, ergebnis) {
    var l = eintraege(a, privat, tag, f), zu = (ergebnis || {}).zuLang || [], z = l.filter(function (e) { return zu.indexOf(e.k) >= 0 && !/^kopf/.test(e.k); }).concat(l.blatt).map(function (e) { return anzeige(e, l.art); }); if (!z.length) return z;
    var c = lage(a, f.person, tag, privat), g = 'Beiblatt', kopf = [['Zu', FASSUNGEN.filter(function (x) { return x.art === l.art; })[0].name], ['Auszubildende Person', volle(c.q)], ['Geburtsdatum', lies(c.q, 'geb', 'vor', tag)], ['Förderungsnummer', '']]; if (f.bei) kopf.push(['Erklärende Person', teilname(person(c, c[f.bei]).da)]); // Förderungsnummer trägt die Person selbst ein
    return kopf.map(function (x) { return { gruppe: g, name: x[0], wert: x[1], zeile: '' }; }).concat(z);
  }

  // ---------- Was SoLo nicht einträgt ----------
  // 'unbekannt:<bei>.<Feld>' = die Person weiß es nicht. 'anlage:formblatt08' = Antrag auf Vorausleistung (Elternteil verweigert Angaben). 'pruefen:elternunabhaengig:<Grund>': zuerst mit dem Amt klären, ob das Einkommen der Eltern zählt (§ 11 Abs. 3 BAföG); solange kein Formblatt 03 der Eltern
  // 'pruefen:nichtErreichbar:<bei>': Aufenthalt unbekannt oder Unterhalt im Inland nicht möglich → Einkommen bleibt außer Betracht (§ 11 Abs. 2a BAföG, § 67 Abs. 5 SGB III), Bemühungen nachweisen
  // 'folgeantrag': Weiterförderung spätestens 2 Monate vor Ende des Zeitraums beantragen (§ 50 Abs. 4 BAföG). 'anlage:formblatt09': Studierende können statt Formblatt 01 den kürzeren Folgeantrag nehmen
  // 'pruefen:babBeiEltern' (§ 60 Abs. 1), 'pruefen:babWeg' (§ 60 Abs. 1, 2), 'pruefen:babGestattung' und 'pruefen:babDuldung' (§ 60 Abs. 3 SGB III): Hinweis, dass die Förderung daran scheitern kann, nie als Absage
  // 'pruefen:formblatt07': Einkommen im Bewilligungszeitraum voraussichtlich wesentlich niedriger als im vorletzten Jahr → Aktualisierungsantrag bis zum Ende des Zeitraums, Geld unter Vorbehalt der Rückforderung (§ 24 Abs. 3 BAföG). 'beiblatt' → beiblatt() ausdrucken und beilegen
  // 'bab:waisenrente': Der Vordruck fragt, ob die Waisenrente nach dem Bundesversorgungsgesetz gezahlt wird. 'bab:kinder': Die Agentur stellt zu eigenen Kindern ergänzende Fragen (Vordruck 15)
  // 'offen:<Kürzel>' = freiwillige Angabe, die SoLo eintragen kann: telefon, mail (auszubildende Person, wenn nicht Person 1), e1_tel, e1_mail, … ehe_mail (p.baf.e1.tel …)
  function hatRente(b) { return !!cent((b.ein || {}).waise); }
  function vonHand(a, privat, tag, f, ergebnis) {
    var e = ergebnis || {}, c = lage(a, f.person, tag, privat), b = c.b, q = c.q, aus = ['unterschrift', 'datum'], dazu = function (x) { if (aus.indexOf(x) < 0) aus.push(x); }, l = eintraege(a, privat, tag, f), hat = function (k) { return l.some(function (y) { return y.k === k; }); };
    var unb = function (o, v) { (Array.isArray((o || {}).weiss) ? o.weiss : []).forEach(function (k) { dazu('unbekannt:' + v + k); }); };
    var eltern = function () { ['e1', 'e2'].forEach(function (wo) { var o = c[wo]; if (o.lage === 'unbekannt' || o.lage === 'keine') dazu('elternteil:' + o.lage + ':' + wo); if (o.anschriftLage === 'unbekannt') dazu('unbekannt:' + wo + '.anschrift'); unb(o, wo + '.'); }); };
    var ohne = function () { if (ohneWohnung(a)) dazu('ohneWohnung'); }, wer = function (y) { return c.mitGeld && gefragt(c).some(function (wo) { return c[wo].ausfuellen === y; }); };
    var weg = function () { if (c.mitGeld) ['e1', 'e2'].forEach(function (wo) { if (gefragt(c).indexOf(wo) >= 0 && unerreichbar(c[wo])) dazu('pruefen:nichtErreichbar:' + wo); }); }, monate = c.bwz ? (+c.bwz.bis.iso.slice(0, 4) - +c.bwz.von.iso.slice(0, 4)) * 12 + +c.bwz.bis.iso.slice(5) - +c.bwz.von.iso.slice(5) + 1 : 0;
    if (f.vordruck === 'BAF1') {
      dazu('foerderungsnummer'); dazu('adresszusatz'); if (!hat('gebname')) dazu('geburtsname'); if (!hat('g')) dazu('geschlecht'); if (b.frueher === 'ja') dazu('familienstandSeit'); if (!hat('mail')) dazu('offen:mail'); if (!hat('tel')) dazu(c.i ? 'offen:telefon' : 'telefon'); ohne();
      dazu(konto(c) ? 'bank' : 'konto'); if (b.pvSelbst === 'ja' && !hat('steuer')) dazu('steuerId'); unb(b, ''); unb(b.aus, 'aus.'); unb(b.sorgeP, 'sorge.'); eltern(); ['e1', 'e2'].forEach(function (wo) { if ((hat(wo + '_nach') || hat(wo + '_vor')) && !hat(wo + '_g')) dazu('geschlecht:' + wo); });
      if (b.ausbAnschrift === 'offen') dazu('ausbildungsanschrift'); if (c.alter !== null && (c.alter < 15 || (c.alter < 18 && b.schulart === 'hoch'))) dazu('unterschriftVertreter');
      dazu(b.schulart === 'hoch' ? 'anlage:immatrikulation' : 'anlage:formblatt02'); if (b.schulart === 'hoch') dazu('anlage:formblatt05'); if (b.ausland === 'ja') dazu('anlage:formblatt06'); if (wer('verweigert')) dazu('anlage:formblatt08'); if (frei(c)) dazu('pruefen:elternunabhaengig:' + b.unabhaengig); weg(); dazu('folgeantrag'); if (b.schulart === 'hoch' && b.frueher === 'ja' && b.unterbrochen === 'nein' && b.ausland === 'nein') dazu('anlage:formblatt09'); if (monate > 12) dazu('pruefen:zeitraum');
      var w1 = werdegangDa(c)[0], gj = A().datum(q.geb); if (w1 && gj && +monat(w1.von).iso.slice(0, 4) > +gj.slice(6) + 8) dazu('pruefen:werdegangBeginn'); // Schulzeit fehlt vermutlich
      if (fremd(q)) dazu('nachweis:aufenthalt'); if (b.beiEltern === 'nein') dazu('nachweis:wohnung'); if (b.kv && b.kv !== 'familie') dazu('nachweis:krankenkasse'); if (b.bescheid === 'vollmacht') dazu('anlage:vollmacht'); if (hat('s.1') || l.blatt.some(function (y) { return y.k === 's.1'; })) dazu('nachweis:sozialleistung'); if ((auswahl(b.konkurrenz, KONK) || []).length) dazu('nachweis:konkurrenz');
      if (cent(b.riester)) dazu('nachweis:riester'); if (hat('ein_ja')) dazu('nachweis:einnahmen'); if (hat('v63_nein') || hat('v64_nein')) dazu('nachweis:vermoegen'); if (b.sorge === 'ja') dazu('nachweis:sorge'); if (c.werdegang) dazu('nachweis:werdegang');
    } else if (f.vordruck === 'BAF4') {
      dazu('foerderungsnummer'); if (!hat('gebname')) dazu('geburtsname'); dazu('nachweis:geburtsurkunde'); var ki = zeilenP(c, b.kinderListe), z = ki.filter(function (o) { return o.zuschlag === 'ja' && o.auchAnderer === 'ja'; }), n = {}; if (z.length) dazu('unterschriftAnderer'); z.forEach(function (o) { n[teilname(person(c, o.anderer || {}).da)] = 1; }); if (Object.keys(n).length > 1 || z.some(function (o) { return ki.indexOf(o) >= MAX.kinder4; })) dazu('mehrAndere'); // weitere Erklärung auf einem zweiten Blatt
      ki.forEach(function (o, i) { unb(o, 'kind' + (i + 1) + '.'); unb(o.anderer, 'kind' + (i + 1) + '.anderer.'); if (weiss(o, 'geb')) dazu('pruefen:zuschlag'); if (o.einDa === 'ja' && volljaehrig(c, person(c, o).da.geb, o)) dazu('nachweis:einnahmen'); });
    } else if (f.vordruck === 'BAF3') {
      var o = c[f.bei] || {}, p = person(c, o), ek = einkJahr(c, p); aus[0] = 'unterschriftErklaerende'; dazu('foerderungsnummer'); dazu('adresszusatz'); if (!p.g) dazu('geschlecht'); if (o.lage === 'akte') ohne(); if (!hat('str')) dazu('anschrift'); unb(o, f.bei + '.');
      if (o.ausfuellen !== 'hier') dazu('rest:' + (o.ausfuellen || 'offen')); else {
        if (b.frueher === 'ja') dazu('familienstandSeit'); if (!hat('tel')) dazu(p.i === 0 ? 'telefon' : 'offen:' + f.bei + '_tel'); if (!hat('mail')) dazu('offen:' + f.bei + '_mail'); if (o.inAusbildung === 'ja') dazu('nachweis:ausbildung'); if (o.behFreibetrag === 'ja') dazu('nachweis:behinderung'); if (o.pflege === 'ja') dazu('nachweis:pflege');
        (o.kinderDa === 'ja' ? zeilenP(c, o.kinder) : []).forEach(function (y, i) { unb(y, 'kind' + (i + 1) + '.'); if (y.ausb === 'ja' || y.einDa === 'ja') dazu('nachweis:kinder'); }); (o.unterhaltDa === 'ja' ? zeilenP(c, o.unterhalt) : []).forEach(function (y, i) { unb(y, 'unterhalt' + (i + 1) + '.'); });
        if (einkommenGilt(c, ek)) { unb(ek, 'eink.'); Object.keys(LISTEN).forEach(function (y) { (reihe(ek[y]) || []).forEach(function (r, i) { unb(r, 'eink.' + y + (i + 1) + '.'); }); }); if (ek.keine === 'nein') { dazu(ek.bescheid === 'ja' ? 'nachweis:steuerbescheid' : 'nachweis:einkommen'); if ((ek.als || []).indexOf('nichtAn') >= 0) dazu('nachweis:befreiung'); } } else dazu('einkommen'); dazu('pruefen:formblatt07'); }
    } else {
      dazu('online'); dazu('kundennummer'); ohne(); if (!telefon(c)) dazu(c.i ? 'offen:telefon' : 'telefon'); if (!txt(b.mail)) dazu('offen:mail'); if (!konto(c)) dazu('konto'); if (b.massnahme === 'ausbildung') dazu('anlage:ausbildungsvertrag'); if (c.mitGeld) { dazu('anlage:verguetung'); if (erklaerungen(c).length) dazu('nachweis:einkommenEltern'); } if (b.wohnheim === 'ja') dazu('anlage:wohnheim'); if (b.unfall === 'ja') dazu('anlage:unfall'); if (b.massnahme === 'bvb') dazu('pruefen:einkommen'); if (c.alter !== null && c.alter < 18) dazu('unterschriftVertreter');
      var ausb = b.will === 'bab' && b.massnahme === 'ausbildung'; if (ausb && b.beiEltern === 'ja') dazu('pruefen:babBeiEltern'); if (ausb && b.asyl === 'ja') dazu('pruefen:babGestattung'); if (ausb && b.duldung === 'ja' && b.seit15 === 'nein') dazu('pruefen:babDuldung'); if (wegGrund(c)) dazu('pruefen:babWeg'); if (b.wertmarke === 'ja') dazu('nachweis:wertmarke'); if (b.wohnheim === 'ja') dazu('wohnheimErstattung'); if (hatRente(b)) dazu('bab:waisenrente'); if (b.berufsabschluss === 'ja') dazu('pruefen:zweitausbildung'); if (monate > 18) dazu('pruefen:zeitraum'); dazu('folgeantrag');
      if (b.kinder === 'ja') { dazu('bab:kinder'); zeilenP(c, b.kinderListe).forEach(function (y, i) { unb(y, 'kind' + (i + 1) + '.'); }); } weg(); eltern(); unb(b, ''); if (wer('verweigert')) dazu('pruefen:vorausleistung'); if (wer('selbst')) dazu('rest:selbst'); return aus; // Vorausleistung: § 68 SGB III
    }
    if (beiblatt(a, privat, tag, f, e).length) dazu('beiblatt');
    return aus.concat((e.zuLang || []).map(function (k) { return 'zuLang:' + k; }), (e.ohneFeld || []).map(function (k) { return 'feld:' + k; }));
  }

  // ---------- Datenblatt: [{ gruppe, name, wert }] ----------
  // BAB und Ausbildungsgeld: zum Abschreiben in den Online-Antrag oder den Vordruck der Agentur für Arbeit (Reihenfolge wie „BAB01neu – 06/2021“).
  // BAföG: alle Angaben der Formblätter, falls die Datei eine unbekannte Fassung ist. Offenes steht in fehlende(), nie als „nein“
  function datenblatt(a, privat, tag, i) {
    var c = lage(a, i, tag, privat), b = c.b, q = c.q, K = A(), aus = [], g = ''; if (!/^(bafoeg|bab|abg)$/.test(b.will)) return aus;
    if (c.bafoeg) { formulare(a, tag).filter(function (f) { return f.person === i; }).forEach(function (f) { var l = eintraege(a, privat, tag, f), n = FASSUNGEN.filter(function (x) { return x.art === f.vordruck; })[0].name; l.concat(l.blatt).forEach(function (e) { if (/^kopf/.test(e.k)) return; var z = anzeige(e, f.vordruck); z.gruppe = n + (f.bei ? ' (' + { e1: '1. Elternteil', e2: '2. Elternteil', ehe: 'Ehe-/Lebenspartner' }[f.bei] + ')' : '') + ': ' + z.gruppe; aus.push(z); }); }); return aus; }
    var z = function (name, wert) { wert = txt(wert); if (wert) aus.push({ gruppe: g, name: name, wert: wert }); }, jn = function (name, v) { if (v === 'ja' || v === 'nein') z(name, v); }, euro = function (name, v) { var w = betrag(v); if (w) z(name, w + ' €'); };
    var adr = function (o) { return adresseGanz(o) ? anschriftText(o) : ''; }, gebe = function (p) { return lies(p, 'geb', 'vor', tag); };
    g = 'Persönliche Angaben'; z('Name, Vorname', volle(q)); z('Frühere Namen', q.geburtsname); z('Geburtsdatum', gebe(q)); z('Geburtsort', q.geburtsort); z('Anschrift', adr(wohnsitz(c))); z('Telefon', telefon(c)); z('E-Mail', b.mail); if (FAM[q.familienstand]) z('Familienstand', FAMTEXT[q.familienstand] || q.familienstand); z('Staatsangehörigkeit', q.staat);
    if (fremd(q)) { jn('Asylverfahren mit Aufenthaltsgestattung', b.asyl); jn('Duldung', b.duldung); if (b.duldung === 'ja') jn('Seit mindestens 15 Monaten ununterbrochen in Deutschland (erlaubt, gestattet oder geduldet)', b.seit15); } var ko = konto(c); if (ko) { z('IBAN', ko.iban.replace(/(.{4})(?=.)/g, '$1 ')); z('Kontoinhaber', ko.inhaber || volle(q)); }
    jn('Früher schon beantragt', b.frueher); if (b.frueher === 'ja') z('Zuletzt bei', b.amt);
    g = 'Ausbildung oder Maßnahme'; z('Art', { ausbildung: 'Berufsausbildung', bvb: 'Berufsvorbereitende Bildungsmaßnahme', ub: 'Unterstützte Beschäftigung', wfbm: 'Werkstatt für behinderte Menschen oder anderer Leistungsanbieter (Eingangsverfahren, Berufsbildungsbereich)' }[b.massnahme]); if (b.massnahme === 'ausbildung') z('Ausbildungsberuf', b.beruf); z('Ausbildungsstätte mit Anschrift', b.betrieb); z('Beginn', K.datum(b.beginn)); z('Ende', ab(b.ende, tag)); jn('In Verbindung mit einem Studium', b.studium); jn('Schon ein Berufsabschluss (mindestens 2 Jahre Ausbildung)', b.berufsabschluss); jn('Hilfe zur Erziehung durch das Jugendamt', b.jugendhilfe); jn('Ausbildung beruht auf einem Schadensereignis', b.unfall);
    g = 'Schule und Beruf bisher'; werdegangDa(c).forEach(function (y) { z(monat(y.von).zeig + ' bis ' + (y.laufend === 'ja' ? 'heute' : monat(y.bis).zeig), zwischen(y) ? 'Zwischenzeit' : [y.name, y.art, y.abschluss].map(txt).filter(Boolean).join(' – ')); });
    g = 'Wohnen während der Ausbildung'; jn('Im Haushalt der Eltern oder eines Elternteils', b.beiEltern); if (b.beiEltern === 'nein') { z('Ich wohne bei/in', b.wohntBei); z('Seit', K.datum(b.wohntSeit)); jn('Weg von den Eltern zur Ausbildung hin und zurück über 2 Stunden', b.ueber2h); jn('Wohnheim oder Internat mit voller Verpflegung', b.wohnheim); if (wegGrund(c)) z('Warum nicht bei den Eltern', b.wegGrund); } z('Anschrift während der Ausbildung', b.ausbAnschrift === 'gleich' ? adr(wohnsitz(c)) : b.ausbAnschrift === 'anders' ? adr(b.aus || {}) : '');
    g = 'Fahrkosten'; jn('Wertmarke für kostenlosen Nahverkehr', b.wertmarke); if (mitFahrt(c)) { jn('BahnCard', b.bahncard); if (b.bahncard === 'ja') { euro('BahnCard Preis', b.bahncardPreis); z('BahnCard gültig bis', ab(b.bahncardBis, tag)); } } if (b.fahrten === 'nein') z('Fahrkosten', 'keine'); (reihe(b.fahrten) || []).forEach(function (y) { if (['zweck', 'womit', 'von', 'nach'].every(function (k) { return txt(y[k]); }) && (K.betrag(y.kosten) || txt(y.km))) z(txt(y.zweck), txt(y.womit) + ', ' + txt(y.von) + ' – ' + txt(y.nach) + (txt(y.tage) ? ', ' + txt(y.tage) + ' Tage je Woche' : '') + (K.betrag(y.kosten) ? ', ' + K.betrag(y.kosten) + ' €' : '') + (txt(y.km) ? ', ' + txt(y.km).replace(/\s*km$/i, '') + ' km' : '')); });
    g = 'Eigenes Einkommen'; if (c.bwz) z('Bewilligungszeitraum', c.bwz.von.zeig + ' bis ' + c.bwz.bis.zeig); if (c.mitGeld && !c.einAlt && !einStreit(c)) { if (b.einnahmen === 'nein') z('Einkommen im Bewilligungszeitraum', 'keins'); if (b.einnahmen === 'ja') { Object.keys(EINBA).forEach(function (k) { euro(EINBA[k] + ' (gesamt)', (b.ein || {})[k]); }); if (cent((b.ein || {}).arbeit)) jn('Darin vermögenswirksame Leistungen des Arbeitgebers', b.vl); } } if (c.mitGeld) { if (keins(b.riester)) z('Riester-Beiträge', 'keine'); else euro('Riester-Beiträge (Jahr)', b.riester); if (c.ehe) { if (keins(b.einEhe)) z('Einnahmen für den Unterhalt meines Ehe-/Lebenspartners', 'keine'); else euro('Einnahmen für den Unterhalt meines Ehe-/Lebenspartners', b.einEhe); } if (b.kinder === 'ja') { if (keins(b.einKinder)) z('Einnahmen für den Unterhalt meiner Kinder', 'keine'); else euro('Einnahmen für den Unterhalt meiner Kinder', b.einKinder); } }
    g = 'Eigene Kinder'; jn('Eigene Kinder', b.kinder); if (b.kinder === 'ja') zeilenP(c, b.kinderListe).forEach(function (o, i) { var p = person(c, o).da; z('Kind ' + (i + 1), (teilname(p) || 'Name unbekannt') + ', geboren ' + (gebe(p) || 'unbekannt') + (o.wohnt === 'ja' ? ', wohnt bei mir' : o.wohnt === 'nein' ? ', wohnt nicht bei mir' : '')); });
    g = 'Eltern'; if (lebt(c.e1) && lebt(c.e2)) z('Eltern miteinander verheiratet oder verpartnert', { ja: 'ja', getrennt: 'ja, aber dauernd getrennt lebend', nein: 'nein' }[elternEhe(c).wert]);
    WO.forEach(function (wo) {
      var o = c[wo]; if (!o || !(lebt(o) || o.lage === 'verstorben')) return; var p = person(c, o), s = p.da; if (!namenDa(o, p) || (wo !== 'ehe' && o.lage === 'akte' && (!p.p || keinElternteil(c, p.p, wo)))) return; g = { e1: '1. Elternteil', e2: '2. Elternteil', ehe: 'Ehe- oder Lebenspartner' }[wo]; z('Name, Vorname', teilname(s)); z('Geburtsdatum', gebe(s)); z('Staatsangehörigkeit', s.staat); if (o.lage === 'verstorben') { z('Verstorben am', lies(o, 'gestorben', 'vor', tag)); return; }
      z(o.lage === 'aussen' && o.anschriftLage === 'zuletzt' ? 'Letzte bekannte Anschrift' : 'Anschrift', o.lage === 'akte' ? adr(akteWohnung(c)) : /^(aktuell|zuletzt)$/.test(o.anschriftLage) ? adr(o) : ''); if (c.mitGeld && wo !== 'ehe' && unerreichbar(o)) z('Erreichbar', 'nein'); if (!c.mitGeld || o.ausfuellen !== 'hier') return; if (FAM[p.familienstand]) z('Familienstand', FAMTEXT[p.familienstand] || p.familienstand);
      if (o.kinderDa === 'nein') z('Weitere Kinder', 'keine'); if (o.kinderDa === 'ja') zeilenP(c, o.kinder).forEach(function (y, i) {
        var k = person(c, y).da, n = 'Weiteres Kind ' + (i + 1), m = K.betrag(y.einBetrag); z(n, (teilname(k) || 'Name unbekannt') + ', geboren ' + (gebe(k) || 'unbekannt')); z(n + ': Verhältnis', { ja: 'gemeinsames Kind der Eltern', nur: 'Kind nur dieser Person', stief: 'Stief-, Pflege- oder Enkelkind im Haushalt' }[y.gemeinsam]); jn(n + ': wohnt bei den Eltern/einem Elternteil', y.wohnt);
        jn(n + ': in Ausbildung oder Schule', y.ausb); if (y.ausb === 'ja') { z(n + ': Ausbildungsstätte', y.staette); z(n + ': Art, Klasse', [y.art, y.klasse].map(txt).filter(Boolean).join(', ')); z(n + ': Beginn', K.datum(y.beginn)); z(n + ': voraussichtliches Ende', ab(y.ende, tag)); jn(n + ': Maßnahme für Menschen mit Behinderung', y.beh); }
        if (volljaehrig(c, k.geb, y)) { if (y.einDa === 'nein') z(n + ': Einnahmen', 'keine'); if (y.einDa === 'ja' && txt(y.einArt) && m) z(n + ': Einnahmen monatlich brutto', txt(y.einArt) + ', ' + m + ' €'); } });
      var e = einkJahr(c, p); if (!einkommenGilt(c, e)) return; g += ', Einkommen im Jahr ' + c.bwz.jahr; if (e.keine === 'ja') { z('Einkommen', 'keins'); return; } z('Einkommen als', (Array.isArray(e.als) ? e.als : []).map(function (y) { return { rv: 'rentenversicherungspflichtig beschäftigt oder in Ausbildung', nrv: 'nicht rentenversicherungspflichtig beschäftigt oder im Ruhestand mit Alterssicherung', nichtAn: 'nicht Arbeitnehmer oder befreit', ruhe: 'Ruhestandsalter oder nicht erwerbstätig' }[y]; }).filter(Boolean).join('; ')); jn('Einkommensteuerbescheid liegt vor', e.bescheid); if (e.bescheid === 'ja') jn('Einspruch oder Klage läuft', e.einspruch); jn('Vermögenswirksame Leistungen vom Arbeitgeber', e.vl); if (e.bescheid === 'nein') jn('Steuererklärung abgegeben oder geplant', e.erklaerung); z('Finanzamt', e.bescheid === 'ja' || e.erklaerung === 'ja' ? e.amt : '');
      Object.keys(POSTEN).forEach(function (y) { if (OHNEBESCHEID.indexOf(y) < 0 || e.bescheid === 'nein') euro(POSTEN[y], (e.posten || {})[y]); }); Object.keys(LISTEN).forEach(function (y) { zeilenEink(e, y).forEach(function (r) { z(LISTE_NAME[y], LISTEN[y][0].map(function (h) { return h === 'betrag' ? K.betrag(r[h]) + ' €' : h === 'beginn' && K.datum(r[h]) ? 'seit ' + K.datum(r[h]) : txt(r[h]); }).filter(Boolean).join(', ')); }); });
    });
    return aus;
  }

  // ---------- Felder (am Seitenbild geprüft) ----------
  function jnf(f, k, name) { f[k + '_ja'] = [name, 'ja']; f[k + '_nein'] = [name, 'nein']; }
  var ORT = [['str', 'Straße'], ['nr', 'Hausnummer'], ['land', 'Land'], ['plz', 'Postleitzahl'], ['ort', 'Ort']];
  function fb1() {
    var f = { staette: 'Ausbildungsstätte und Ausbildungsort', klasse: 'Klasse/Fachrichtung', abschluss: 'angestrebter Abschluss', amt: 'bisheriges Amt für Ausbildungsförderung', nummer: 'bisherige Förderungsnummer', nach: 'Name', vor: 'Vorname', gebname: 'Geburtsname', geb: 'Geburtsdatum', fs: 'Familienstand', gebort: 'Geburtsort', g: 'Geschlecht', staat: 'eigene Staatsangehörigkeit', eheStaat: 'Staatsangehörigkeit Ehegatte/eingetr. Lebenspartner/-in', kinder: ['eigene Kinder', 'ja'],
      tel: 'Kontaktdaten Telefon', mail: 'Kontaktdaten E-Mail', iban: { felder: [1, 2, 3, 4, 5, 6].map(function (n) { return 'IBAN ' + n; }), teile: [4, 4, 4, 4, 4, 2] }, inhaber: 'Name, Vorname Kontoinhaber', steuer: 'Steueridentifikationsnummer', k_anwaerter: 'Anwärterbezüge oder ähnliche Leistungen aus öffentlichen Mitteln', k_sgb: 'Leistungen SGB II oder SGB III', k_begabten: 'Leistungen Begabtenförderungswerk', k_keine: 'nein, keine der vorstehenden Leistungen',
      von: 'Bewilligungszeitraum von', bis: 'Bewilligungszeitraum bis', 's.1': 'Sozialleistungen 1', 's.2': 'Sozialleistungen 2', riester: 'Riester Euro', vl: 'Abeitgeberanteil enthalten Euro', ein_arbeit: 'Bruttoeinnahmen Euro', ein_verguetung: 'Ausbildungs- und Praktikumsvergütung brutto Euro', ein_selbst: 'Einkünfte Euro', ein_kapital: 'Kapitalvermögen  Euro', ein_waise: 'Waisenrente / Waisengeld / Renten  Euro', ein_beihilfe: 'Ausbildungsbeihilfen Euro', ein_unterhalt: 'Unterhaltsleistungen Euro', ein_vorschuss: 'Unterhaltsvorschussleistungen Euro', ein_weitere: 'Weitere Einnahmen Euro',
      v_frei: 'Vermögenswerte anrechnungsfrei Euro', v_uebergang: 'Übergangsbeihilfen Euro', v_schulden: 'Schulden Euro', v_lasten: 'Lasten Euro', so_name: 'Name, Vorname Sorgeberechtigte/r', sorge_nein: ['Sorgeberechtigte/r', 'nein'], sorge_ja: ['Sorgeberechtigte/r', 'ja, und zwar'], elternEhe_ja: ['Verhältnis Elternteile', 'ja'], elternEhe_getrennt: ['Verhältnis Elternteile', 'ja, aber dauernd getrennt lebend'], elternEhe_nein: ['Verhältnis Elternteile', 'nein'] }, i;
    [['vollzeit', 'Vollzeitausbildung'], ['frueher', 'früherer BAföG-Antrag'], ['beiEltern', 'häusliche Gemeinschaft mit Eltern'], ['eigentum', 'Eigentum/Miteigentum der Eltern'], ['pv', 'Pflegeversicherung'], ['ein', 'voraussichtliche Einnahmen'], ['v63', 'u30J+Verm u10.000E'], ['v64', 'ü30J+Verm u30.000E']].forEach(function (x) { jnf(f, x[0], x[1]); });
    // FALLE: Das Kästchen „studentisch gesetzlich versichert“ heißt im PDF „studentisch familienversichert“
    [['familie', 'gesetzlich familienversichert'], ['student', 'studentisch familienversichert'], ['privat', 'privat versichert'], ['freiwillig', 'freiwillig gesetzlich versichert'], ['anders', 'anders versichert']].forEach(function (x) { f['kv_' + x[0]] = ['Krankenversicherung', x[1]]; });
    [['wohnsitz', 'mich (ständiger Wohnsitz)'], ['ausbildung', 'mich (Wohnsitz am Ausbildungsort)'], ['e1', 'meinen ersten Elternteil'], ['e2', 'meinen zweiten Elternteil'], ['sorge', 'meine/-n Sorgeberechtigte/-n'], ['vollmacht', 'die von mir bevollmächtigte Person']].forEach(function (x) { f['an_' + x[0]] = ['Der Bescheid soll übermittelt werden an', x[1]]; });
    ORT.forEach(function (y) { f['w_' + y[0]] = 'Anschrift ' + y[1]; f['a_' + y[0]] = 'Anschrift Ausbildung ' + y[1]; f['so_' + y[0]] = y[1] + ' Sorgeberechtigte/r'; });
    // FALLE: beim 2. Elternteil steht vor der Ziffer teils ein doppeltes Leerzeichen
    [['e1_', ' 1. Elternteil', ' 1. Elternteil'], ['e2_', ' 2. Elternteil', '  2. Elternteil']].forEach(function (x) { f[x[0] + 'nach'] = 'Name' + x[1]; f[x[0] + 'vor'] = 'Vorname Name' + x[1]; f[x[0] + 'g'] = 'Geschlecht' + x[1]; f[x[0] + 'geb'] = 'Geburtsdatum' + x[1]; ORT.concat([['staat', 'Staatsangehörigkeit'], ['tot', 'Sterbedatum']]).forEach(function (y) { f[x[0] + y[0]] = y[1] + x[2]; }); });
    [['bar', 'Barvermögen'], ['bank', 'Bank- und Sparguthaben'], ['bauspar', 'Bauspar- und Prämienguthaben'], ['wert', 'Wertpapiere'], ['kfz', 'Kraftfahrzeuge'], ['leben', 'Lebensversicherungen'], ['riester', 'Altersvorsorgevermögen'], ['immo', 'Grundstücke, Wohnungen'], ['betrieb', 'Betriebsvermögen'], ['forderung', 'Geldforderungen'], ['sonst', 'Vermögensgegenstände']].forEach(function (x) { f['v_' + x[0]] = x[1] + ' Euro'; f['v_' + x[0] + '_nein'] = x[1] + ' nein'; });
    for (i = 1; i <= MAX.werdegang; i++) { f['w.von' + i] = 'Monat / Jahr von ' + i; f['w.bis' + i] = 'Monat / Jahr bis ' + i; f['w.name' + i] = 'Name und Ort ' + i; f['w.art' + i] = 'Schulart/Fachrichtung/Tätigkeit ' + i; f['w.abschluss' + i] = 'Abschluss / Bruttolohn /Leistung ' + i; }
    return f;
  }
  function fb3() {
    var q = ' auszubildende Person', e = ' erklärende Person', u = 'Sonstige Unterhaltsberechtigte ', f = { vonEhe: 'von Ehegatten / Eingetragenen Lebenspartner', vonEltern: 'eines Elternteils', q_nach: 'Name' + q, q_vor: 'Vorname' + q, q_geb: 'Geburtsdatum' + q, q_ort: 'Geburtsort' + q, nach: 'Name' + e, vor: 'Vorname' + e, geb: 'Geburtsdatum' + e, fs: 'Familienstand', str: 'Straße' + e, nr: 'Hausnummer' + e, land: 'Land' + e, plz: 'PLZ' + e, ort: 'Ort' + e,
      g_1: ['Geschlecht', 'weiblich'], g_2: ['Geschlecht', 'männlich'], g_3: ['Geschlecht', 'divers'], g_4: ['Geschlecht', 'ohne Angabe (gemäß Geburtenregister'], b_arbeiter: 'Arbeiter/Arbeiterin', b_angestellt: 'Angestellte/Angestellter', b_beamt: 'Beamtin/Beamter', b_selbst: 'Selbständige/Selbständiger', nichtSeit: 'nicht erwerbstätig seit', ausb_ja: ['Im Bewilligungszeitraum in Ausbildung', 'ja, und zwar'], ausb_nein: ['Im Bewilligungszeitraum in Ausbildung', 'nein'], ausbArt: 'Art der Ausbildung' + e, tel: 'Telefon' + e, mail: 'E-Mail' + e, beh: 'Freibetrag wegen Behinderung', pflege: 'Berücksichtigung des Pflege-Pauschbetrages',
      'un.nach': u + 'Name', 'un.vor': u + 'Vorname', 'un.geb': u + 'Geburtsdatum', 'un.grund': u + 'Verwandtschaftsverhältnis oder Grund der gesetzl. Unterhaltspflicht', 'ue.art': u + 'Art der Einnahmen', 'ue.betrag': u + 'monatliche Einnahmen in Euro', 'ua.art': u + 'Art Ausbildungsverhältnis', 'ua.ende': u + 'Ausbildungsende',
      keine: 'im vorletzten Kalenderjahr keine in den Zeilen 35 bis 55 anzugebende Einnahmen oder Einkünfte', als_rv: 'rentenversicherungspflichtig', als_nrv: 'nichtrentenversicherungspflichtig', als_nichtAn: 'Nichtarbeitnehmer', als_ruhe: 'Ruhestand', einspruch: 'Einspruch ja', erklaerung: 'Einkommensteuerbescheid kommt ja', finanzamt: 'Name Finanzamt', p_kapital: 'Einnahmen Kapitalvermögen Euro', p_minijob: 'Einnahmen Minijob Euro', p_erlass: 'Jahressumme Euro',
      'ausland1.staat': 'Staat', 'ausland1.steuer': 'Steuerbetrag / Währung', 'ausland1.brutto': 'Jahresbrutto / Währung', 'unterhalt1.name': 'Name, Vorname', 'unterhalt1.verh': 'Verwandtschaftsverhältnis', 'unterhalt1.betrag': 'Euro (Jahresbetrag)', vl: 'vermögenswirksame Leistungen ja', p_kapst: 'Kapitalertragssteuer Jahressumme', p_kist: 'Kirchensteuer Jahressumme', p_gewst: 'Gewerbesteuer Jahressumme', p_riester: 'Altersvorsorge Jahressumme', p_betreuung: 'Kinderbetreuungskosten Jahressumme', p_lohnst: 'Lohn- und Kirchensteuer, Soli Jahressumme' }, i;
    jnf(f, 'bescheid', 'Einkommensteuerbescheid');
    for (i = 1; i <= 3; i++) { if (i < 3) { f['einkuenfte' + i + '.art'] = 'Art der Einkünfte ' + i; f['einkuenfte' + i + '.betrag'] = 'Einkünfte ' + i + ' ohne Einkommensteuerbescheid Euro'; } f['renten' + i + '.art'] = 'Art der Rente ' + i; f['renten' + i + '.beginn'] = 'Rentenbeginn ' + i; f['renten' + i + '.betrag'] = 'Rente ' + i + ' Jahrebruttobetrag Euro'; f['verordnung' + i + '.art'] = 'Art der Einnahmen ' + i; f['verordnung' + i + '.betrag'] = 'Jahressumme Euro ' + i; }
    [1, 2].forEach(function (n) { var k = n + '. Kind ', v = 'k' + n, m = k + 'Gemeinsames Kind'; f[v + 'n.nach'] = k + 'Name'; f[v + 'n.vor'] = k + 'Vorname'; f[v + 'n.geb'] = k + 'Geburtsdatum'; jnf(f, v + '_wohnt', k + 'wohnt bei den Eltern'); f[v + '_gem_ja'] = [m, 'ja']; f[v + '_gem_nur'] = [m, 'nein, Kind nur im Verhältnis zur erklärenden Person']; f[v + '_gem_stief'] = [m, 'Stiefkind, Pflegekind, Enkelkind, sofern in den Haushalt aufgenommen'];
      f[v + 'e.art'] = k + 'Art der Einnahmen'; f[v + 'e.betrag'] = k + 'monatliche Einnahmen in Euro'; f[v + 'a.staette'] = k + 'Name Ausbildungsstätte'; f[v + 'a.art'] = k + 'Art Ausbildungsverhältnis'; f[v + 'a.klasse'] = k + 'Klasse / Semester'; f[v + 'a.beginn'] = k + 'Ausbildungsbeginn'; f[v + 'a.ende'] = k + 'Ausbildungsende'; f[v + '_beh'] = k + 'Ausbildungsmaßnahme ja'; });
    return f;
  }
  function fb4() {
    var f = { nach: 'Name', vor: 'Vorname', gebname: 'Geburtsname', geb: 'Geburtsdatum', ort: 'Geburtsort', 'an.nach': 'anderer Elternteil Name', 'an.vor': 'anderer Elternteil Vorname', 'an.geb': 'anderer Elternteil Geburtsdatum' };
    [1, 2, 3].forEach(function (n) { var k = n + '. Kind ', v = 'k' + n, h = 'wohnt mit mir in einem Haushalt' + (n > 1 ? ' Kind ' + n : ''); f[v + 'n.nach'] = k + 'Name'; f[v + 'n.vor'] = k + 'Vorname'; f[v + 'n.geb'] = k + 'Geburtsdatum'; f[v + '_wohnt_ja'] = [h, 'nein']; f[v + '_wohnt_nein'] = [h, 'ja, ich bin jetzt']; // FALLE: Das Kästchen neben „ja“ heißt im PDF „nein“ und umgekehrt
      f[v + 'a.staette'] = k + 'Name der Ausbildungsstelle'; f[v + 'a.art'] = k + 'Art Ausbildungsverhältnis'; f[v + 'e.art'] = k + 'Art der Einnahmen'; f[v + 'e.betrag'] = k + 'monatliche Einnahmen'; f[v + '_zuschlag'] = n + '. Kind'; f['d' + n + '.nach'] = 'Name des ' + n + '. Kindes'; f['d' + n + '.vor'] = 'Vorname des ' + n + '. Kindes'; });
    return f;
  }
  var FASSUNGEN = [
    { id: 'BAF1-2025', art: 'BAF1', name: 'Formblatt 01 – Antrag auf Ausbildungsförderung', stand: '2025', pruef: [[235, '82ae52fd8b735']], kopf: { kopf: 'auszubildende Person' }, felder: fb1() },
    { id: 'BAF3-2025', art: 'BAF3', name: 'Formblatt 03 – Einkommenserklärung', stand: '2025', pruef: [[127, 'e276eda615c71']], kopf: { kopf: 'auszubildende Person', kopfE: 'erklärende Person' }, felder: fb3() },
    { id: 'BAF4-2025', art: 'BAF4', name: 'Formblatt 04 – Kinder der auszubildenden Person', stand: '2025', pruef: [[50, 'fefd72b65125d']], kopf: { kopf: 'auszubildende Person' }, felder: fb4() }
  ];
  return { FASSUNGEN: FASSUNGEN, WILL: WILL, KV: KV, KONK: KONK, BERUF: BERUF, ALS: ALS, EIN: EIN, EINBA: EINBA, UNABH: UNABH, VERM: VERM, VERMX: VERMX, POSTEN: POSTEN, LISTEN: LISTEN, LAENDER: LAENDER, landCode: landCode, WOHN: WOHN, merkeWohnort: merkeWohnort, aufraeumen: aufraeumen, gueltige: function (a, i, tag) { var c = lage(a, i, tag); return { b: c.b, e1: c.e1, e2: c.e2, ehe: c.ehe, eink: function (w) { return einkJahr(c, person(c, c[w])); } }; }, veraltet: veraltet, formulare: formulare, bestaetige: bestaetige, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, fuellen: fuellen, beiblatt: beiblatt, datenblatt: datenblatt, jahr: function (a, i, tag) { var c = lage(a, i, tag, null, true); return c.bwz ? c.bwz.jahr : ''; } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BafoegAntrag;
