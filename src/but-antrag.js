// Bildung und Teilhabe aus der Haushaltsakte: je Kind ein Antrag. Auftrag David 25.12.2026.
// Kein Bundesmuster: Städte und Landkreise haben eigene Vordrucke. Daher zuerst das Datenblatt mit allen üblichen Angaben (Fragen gelesen am 25.12.2026 aus den Vordrucken
// Landkreis Heilbronn, Stadt Bielefeld und Landkreis Freising); ausfüllbar zugeordnet ist Heilbronn (Quellen: docs/VORDRUCKE-LAENDER.md).
// Die zuständige Stelle hängt von der Leistung ab, die das Kind bezieht → stelle(): nur die Art der Stelle, nie eine Anschrift.
// Antworten: p.but = je Kind (Bereich b), Stammdaten aus der Akte. Füllen: AntragBogen.fuellen(P, pdf-lib, WohngeldAntrag, bytes, eintraege, ButAntrag.FASSUNGEN).
// STAND: Veränderliche Angaben gelten nur im Kalendermonat der Bestätigung (a.but.stand, bestaetige(a, tag)); veraltet → eine Frage „stand“, bis dahin nichts davon eintragen.
// Grundsätze wie src/akte.js: nie raten, offene Frage nie „nein“, nie Unterschrift, ihr Datum oder Einwilligung; „… ist beigefügt“ kreuzt SoLo nie an (weiß es nicht).
var ButAntrag = (function () {
  'use strict';
  /* global Akte, AntragBogen, Gehoert */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var B = typeof AntragBogen !== 'undefined' ? AntragBogen : node ? require('./antrag-bogen.js') : null, txt = B.txt, STATUS = ['beantragen', 'nein'];
  var GE = function () { return typeof Gehoert !== 'undefined' ? Gehoert : node ? require('./gehoert.js') : null; };
  var GRUPPEN = { butKind: 'Kind', butBezug: 'Leistung, die das Kind bezieht', butSchule: 'Schule oder Kita', butLeistungen: 'Beantragte Leistungen', butAusflug: 'Ausflug und Klassenfahrt', butWeg: 'Schulweg', butLernen: 'Lernförderung', butMittag: 'Mittagessen', butTeilhabe: 'Sport, Musik und Freizeit', butKonto: 'Konto' };
  var hat = function (v) { return function (c) { return Array.isArray(c.b.leistungen) && c.b.leistungen.indexOf(v) >= 0; }; }, ist = function (id, v) { return function (c) { return c.b[id] === v; }; };
  var und = function (x, y) { return function (c) { return x(c) && y(c); }; }, schule = ist('einrichtung', 'schule'), f = { frei: true };
  var b = function (id, g, art, name, mehr) { return B.frage('b', id, g, art, name, mehr); }, F = function (wenn) { return { frei: true, wenn: wenn }; };
  var BEZUG = { bewilligt: 'bewilligt', beantragt: 'beantragt, noch nicht bewilligt', nein: 'nein' };
  var FRAGEN = [
    b('folge', 'butKind', 'w', 'Antrag', { wahl: { nein: 'erster Antrag', ja: 'Folgeantrag' } }), b('anschrift', 'butKind', 't', 'Anschrift des Kindes, wenn abweichend', f),
    b('sgb2', 'butBezug', 'w', 'Grundsicherungsgeld (SGB II)', { wahl: BEZUG }), b('sgb12', 'butBezug', 'w', 'Sozialhilfe oder Grundsicherung (SGB XII)', { wahl: BEZUG }), b('asylblg', 'butBezug', 'w', 'Asylbewerberleistungen', { wahl: BEZUG }), b('wohngeld', 'butBezug', 'w', 'Wohngeld', { wahl: BEZUG }), b('kiz', 'butBezug', 'w', 'Kinderzuschlag', { wahl: BEZUG }),
    b('bezugNr', 'butBezug', 't', 'Aktenzeichen oder BG-Nummer', F(function (c) { return !!stelle(c.b).length; })),
    b('leistungen', 'butLeistungen', 'l', 'Beantragt wird', { wahl: { schulbedarf: 'persönlicher Schulbedarf', ausflug: 'eintägige Ausflüge', fahrt: 'mehrtägige Klassenfahrt oder Kitafahrt', weg: 'Schülerbeförderung', lernen: 'Lernförderung', mittag: 'gemeinschaftliches Mittagessen', teilhabe: 'soziale und kulturelle Teilhabe (15 € im Monat)' } }),
    b('einrichtung', 'butSchule', 'w', 'Das Kind besucht', { wahl: { schule: 'eine Schule', kita: 'eine Kita', tagespflege: 'eine Kindertagespflege', hort: 'einen Hort', keine: 'keine Einrichtung' } }),
    b('einrName', 'butSchule', 't', 'Name der Einrichtung', { wenn: function (c) { return /^(schule|kita|tagespflege|hort)$/.test(c.b.einrichtung); } }), b('einrAnschrift', 'butSchule', 't', 'Anschrift der Einrichtung', { wenn: function (c) { return /^(schule|kita|tagespflege|hort)$/.test(c.b.einrichtung); } }),
    b('klasse', 'butSchule', 't', 'Klasse oder Gruppe', F(function (c) { return /^(schule|kita|hort)$/.test(c.b.einrichtung); })), b('schulart', 'butSchule', 'w', 'Schulart', { wahl: { allgemein: 'allgemeinbildend', beruf: 'berufsbildend' }, wenn: schule }), b('verguetung', 'butSchule', 'jn', 'Bekommt das Kind Ausbildungsvergütung?', { wenn: und(schule, ist('schulart', 'beruf')) }),
    b('ausflugWas', 'butAusflug', 't', 'Ausflug: wohin', { wenn: hat('ausflug') }), b('ausflugAm', 'butAusflug', 'da', 'Ausflug am', { wenn: hat('ausflug') }), b('ausflugKosten', 'butAusflug', 'b', 'Kosten des Ausflugs', { wenn: hat('ausflug') }),
    b('fahrtWas', 'butAusflug', 't', 'Fahrt: wohin', { wenn: hat('fahrt') }), b('fahrtVon', 'butAusflug', 'da', 'Fahrt von', { wenn: hat('fahrt') }), b('fahrtBis', 'butAusflug', 'da', 'Fahrt bis', { wenn: hat('fahrt') }), b('fahrtKosten', 'butAusflug', 'b', 'Kosten der Fahrt', { wenn: hat('fahrt') }),
    b('wegKosten', 'butWeg', 'b', 'Fahrkosten im Monat', { wenn: hat('weg') }), b('wegZuschuss', 'butWeg', 'jn', 'Zahlt jemand anderes etwas zum Schulweg dazu?', { wenn: hat('weg') }), b('wegBetrag', 'butWeg', 'b', 'Zuschuss zum Schulweg im Monat', { wenn: und(hat('weg'), ist('wegZuschuss', 'ja')) }),
    b('lernFach', 'butLernen', 't', 'Fächer', { wenn: hat('lernen') }), b('lernAnbieter', 'butLernen', 't', 'Anbieter der Lernförderung', F(hat('lernen'))), b('lernUmfang', 'butLernen', 't', 'Umfang (Stunden)', F(hat('lernen'))), b('lernJugendamt', 'butLernen', 'jn', 'Gibt es dafür schon Leistungen vom Jugendamt?', { wenn: hat('lernen') }),
    b('mittagOrt', 'butMittag', 'w', 'Das Mittagessen gibt es', { wahl: { schule: 'in der Schule', kita: 'in der Kita', tagespflege: 'in der Kindertagespflege', hort: 'im Hort' }, wenn: hat('mittag') }), b('mittagAb', 'butMittag', 'da', 'Mittagessen ab', { wenn: hat('mittag') }), b('mittagBis', 'butMittag', 'da', 'Mittagessen bis', F(hat('mittag'))),
    b('mittagZuschuss', 'butMittag', 'jn', 'Zahlt jemand anderes etwas zum Mittagessen dazu?', { wenn: hat('mittag') }), b('mittagBetrag', 'butMittag', 'b', 'Zuschuss zum Mittagessen im Monat', { wenn: und(hat('mittag'), ist('mittagZuschuss', 'ja')) }),
    b('teilhabeArt', 'butTeilhabe', 'l', 'Art der Aktivität', { wahl: { verein: 'Sport, Spiel, Kultur, Geselligkeit (z. B. Verein)', unterricht: 'Unterricht in künstlerischen Fächern (z. B. Musik)', kultur: 'angeleitete kulturelle Bildung (z. B. Museum)', freizeit: 'Freizeiten' }, wenn: hat('teilhabe') }),
    b('teilhabeWas', 'butTeilhabe', 't', 'Welche Aktivität', { wenn: hat('teilhabe') }), b('teilhabeAnbieter', 'butTeilhabe', 't', 'Name und Anschrift des Anbieters', { wenn: hat('teilhabe') }), b('teilhabeAb', 'butTeilhabe', 'da', 'Teilnahme ab', { wenn: hat('teilhabe') }), b('teilhabeBis', 'butTeilhabe', 'da', 'Teilnahme bis', F(hat('teilhabe'))),
    b('teilhabeKosten', 'butTeilhabe', 'b', 'Kosten', { wenn: hat('teilhabe') }), b('teilhabeTurnus', 'butTeilhabe', 'w', 'Kosten fallen an', { wahl: { monat: 'im Monat', quartal: 'im Quartal', halbjahr: 'im Halbjahr', jahr: 'im Jahr', einmal: 'einmalig' }, wenn: hat('teilhabe') })
  ];

  // ---------- Zuständige Stelle ----------
  // SGB II → Jobcenter (§ 28 SGB II); SGB XII → Sozialamt (§ 34 SGB XII); Asylbewerberleistungen → die Stelle, die sie zahlt (§ 3 Abs. 4 AsylbLG);
  // Wohngeld oder Kinderzuschlag → Stelle für Bildung und Teilhabe nach Landesrecht (§ 6b BKGG), nicht Familienkasse oder Wohngeldstelle von selbst annehmen
  var STELLE = { sgb2: 'jobcenter', sgb12: 'sozialamt', asylblg: 'asyl', wohngeld: 'kommune', kiz: 'kommune' };
  var STELLENTEXT = { jobcenter: 'Jobcenter', sozialamt: 'Sozialamt', asyl: 'die Stelle, die die Asylbewerberleistungen zahlt', kommune: 'Stelle für Bildung und Teilhabe der Stadt, der Gemeinde oder des Landkreises (je nach Land verschieden)' };
  var ARTEN = Object.keys(STELLE);
  function bezug(v, stand) { return ARTEN.filter(function (k) { return (v || {})[k] === stand; }); }
  // Erst wenn alle fünf beantwortet sind. Bewilligtes geht vor. Nur beantragt, aber bei verschiedenen Stellen: [] und offeneStelle()
  // Bewilligtes bei verschiedenen Stellen: Die Person wählt (stelleWahl); ohne Wahl mehrere Einträge, nie eine Auswahl von selbst
  function stellen(v) { return ARTEN.some(function (k) { return !BEZUG[(v || {})[k]]; }) ? [] : arten(bezug(v, 'bewilligt')); }
  function stelle(v) { if (ARTEN.some(function (k) { return !BEZUG[(v || {})[k]]; })) return []; var l = stellen(v); if (l.length) return l.length > 1 && l.indexOf(v.stelleWahl) >= 0 ? [v.stelleWahl] : l; l = arten(bezug(v, 'beantragt')); return l.length > 1 ? [] : l; }
  function arten(l) { return l.map(function (x) { return STELLE[x]; }).filter(function (x, i, m) { return m.indexOf(x) === i; }); }
  function offeneStelle(v) { return !ARTEN.some(function (k) { return !BEZUG[(v || {})[k]]; }) && !bezug(v, 'bewilligt').length && arten(bezug(v, 'beantragt')).length > 1; }
  var BILDUNG = /^(schulbedarf|ausflug|fahrt|weg|lernen)$/;
  // Ohne Leistungen für Bildung: mit Ausbildungsvergütung oder ab 25 (§ 28 Abs. 1 Satz 2 SGB II). Teilhabe (Abs. 7) ist davon nicht betroffen; Mittagessen: Hinweis statt Sperre
  function ohneBildung(c, tag) { var v = c.b, alt = A().alter(c.p.geb, tag); return /^(jobcenter|kommune)$/.test(stelle(v).join()) && ((v.verguetung === 'ja' && v.schulart === 'beruf' && v.einrichtung === 'schule') || (alt !== null && alt >= 25)); }
  // Ab 18 ohne Schule, Kita, Hort und Tagespflege bleibt keine der Leistungen (Teilhabe nur unter 18, der Rest nur über eine Einrichtung)
  function ohneAlles(p, tag) { var j = A().alter(p.geb, tag); return j !== null && j >= 18 && (p.but || {}).einrichtung === 'keine'; }
  function auswahl(a, tag) { return kinder(a).filter(function (x) { var j = A().alter(x.p.geb, tag); return !(j !== null && j >= 25) && !(B.frisch((a.but || {}).stand, tag) && ohneAlles(x.p, tag)); }); } // Kinder, für die ein Antrag infrage kommt
  function vorbei(d, tag) { var g = A().datum(d); return !!g && !!tag && g.split('.').reverse().join('-') < tag; }

  function kinder(a) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.i && x.p.rolle === 'kind'; }); }
  function mit(a, s) { return kinder(a).filter(function (x) { return (x.p.but || {}).status === s; }); }
  // tag mitgegeben: veraltete Angaben fallen weg; nur ob beantragt wird, bleibt
  function bestaetige(a, tag) { (a.but = a.but || {}).stand = tag; }
  function ohneWohnung(ich) { return (ich.jn || {}).keinWohnsitz === 'ja'; }
  // Angaben, die zu einer anderen gehören (src/gehoert.js). Rein lesend
  function bezuege(a) { return kinder(a).filter(function (x) { return !!x.p.but; }).reduce(function (l, x) { var v = x.p.but; return l.concat({ id: 'gleich:schule', seite: 'butSchule', person: x.i, o: v, fest: [v.einrichtung], text: [v.einrName], felder: ['einrAnschrift', 'klasse'] }, { id: '', seite: 'butBezug', person: x.i, o: v, fest: [bezug(v, 'bewilligt').join(), v.stelleWahl], text: [], felder: ['bezugNr'] }); }, []); }
  function kontext(a, i, tag) { var p = a.personen[i], alt = tag !== undefined && !B.frisch((a.but || {}).stand, tag), v = alt ? B.nur(p.but, ['status']) : Object.assign({}, p.but), wartet = []; bezuege(a).forEach(function (r) { if (r.person !== i) return; var w = GE().wartet(r); w.concat(GE().gewechselt(r)).forEach(function (f) { delete v[f]; }); wartet = wartet.concat(w); }); if (!txt(v.bezugNr) && txt(a.bgNr) && stelle(v).join() === 'jobcenter') v.bezugNr = a.bgNr; return { a: a, alt: alt, wartet: wartet, p: p, b: v, ich: a.personen[0] || {} }; }

  // Ort geheim (Antwort beim Unterhaltsvorschuss, gilt für den ganzen Haushalt): auch hier nichts, was die Gegend verrät
  function OG() { return typeof OrtGeheim !== 'undefined' ? OrtGeheim : require('./ort-geheim.js'); } // eine Regel für alle Stellen
  function geheim(a) { return OG().ja(a); }
  var ORT = /^(str|ort|tel|kindAnschrift|schule|klasse|wegSchule|anschrift|bezugNr|einrName|einrAnschrift|ausflugWas|fahrtWas|lernAnbieter|teilhabeWas|teilhabeAnbieter)$/;
  // Frage noch offen (auch nach einem Wechsel des Elternteils): bis zur Antwort ebenfalls keine Ortsangaben. Ohne Unterhaltsvorschuss wird sie beim ersten Kind gestellt
  function geheimFrage(a) { var l = OG().fragen(a), k = kinder(a); if (OG().lage(a, false) === 'offen') l = l.concat(OG().offene(a).filter(function (i) { return l.indexOf(i) < 0; })); return l.length || !k.length || OG().lage(a, false) !== 'offen' ? l : [k[0].i]; }
  function gesperrt(a) { return !!OG().lage(a, false); }
  var OFFEN = 'bleibt leer, bis die Frage zum geheimen Ort beim Unterhaltsvorschuss beantwortet ist';
  function geheimLeer(c, tag) { return ['str', 'ort', 'tel'].filter(function (k) { return txt(c.ich[k]); }).concat(B.sammeln(FRAGEN, c, tag).filter(function (z) { return ORT.test(z.f.id) && z.lage === 'ok'; }).map(function (z) { return z.f.id; })); }
  function fehlende(a, tag) {
    var K = A(), ich = (a.personen || [])[0] || {}, aus = [], dazu = function (id, seite, i, wider) { var x = { id: id, seite: seite }; if (i != null) x.person = i; if (wider) x.grund = 'widerspruch'; if (!aus.some(function (y) { return JSON.stringify(y) === JSON.stringify(x); })) aus.push(x); };
    ['vor', 'nach', 'geb'].concat(ohneWohnung(ich) || geheim(a) ? [] : ['str', 'nr', 'plz', 'ort']).forEach(function (k) { if (k === 'geb' ? !K.datumLage(ich.geb, 'vor', tag) : k === 'plz' ? !K.plz(ich.plz) : !txt(ich[k])) dazu(k, 'person', 0); });
    if (!kinder(a).length) dazu('kind', 'haushalt');
    if (mit(a, 'beantragen').length && !B.frisch((a.but || {}).stand, tag)) aus.push((a.but || {}).stand ? { id: 'stand', seite: 'butStart', grund: 'veraltet' } : { id: 'stand', seite: 'butStart' });
    kinder(a).forEach(function (x) { var j = K.alter(x.p.geb, tag); if (STATUS.indexOf((x.p.but || {}).status) < 0 && !(j !== null && j >= 25)) dazu('status', 'butKind', x.i); });
    if (!geheim(a) && mit(a, 'beantragen').length) geheimFrage(a).forEach(function (i) { dazu('geheim', 'uvgWohnen', i); });
    mit(a, 'beantragen').forEach(function (x) {
      var c = kontext(a, x.i), v = c.b, l = B.wert(FRAGEN.filter(function (q) { return q.id === 'leistungen'; })[0], v.leistungen, tag), alt = K.alter(x.p.geb, tag);
      ['vor', 'nach', 'geb'].forEach(function (k) { if (k === 'geb' ? !K.datumLage(x.p.geb, 'vor', tag) : !txt(x.p[k])) dazu(k, 'person', x.i); });
      B.sammeln(FRAGEN, c, tag).forEach(function (z) { if (z.lage === 'fehlt' && c.wartet.indexOf(z.f.id) < 0 && !(geheim(a) && ORT.test(z.f.id))) dazu(z.f.id, z.f.gruppe, x.i); });
      bezuege(a).forEach(function (r) { if (r.id && r.person === x.i && GE().wartet(r).length) dazu(r.id, r.seite, x.i); }); // nur anders geschrieben oder etwas anderes?
      if (stelle(v).length > 1) dazu('stelleWahl', 'butBezug', x.i); // zwei verschiedene Stellen: Die Person wählt
      if (ohneAlles(x.p, tag)) { aus = aus.filter(function (y) { return !(y.id === 'leistungen' && y.person === x.i); }); dazu('status', 'butKind', x.i, true); dazu('einrichtung', 'butSchule', x.i, true); return; } // „nein“ wählen oder die Einrichtung ändern
      if (v.einrichtung === 'keine' && l.some(function (y) { return /^(ausflug|fahrt|mittag)$/.test(y); })) dazu('einrichtung', 'butSchule', x.i, true); // gibt es nur über Schule, Kita, Hort oder Tagespflege
      if (v.einrichtung && v.einrichtung !== 'schule' && l.some(function (y) { return /^(schulbedarf|weg|lernen)$/.test(y); })) dazu('leistungen', 'butLeistungen', x.i, true); // nur für Schülerinnen und Schüler (§ 28 Abs. 3 bis 5 SGB II)
      if (alt !== null && alt >= 18 && l.indexOf('teilhabe') >= 0) dazu('leistungen', 'butLeistungen', x.i, true); // nur unter 18 (§ 28 Abs. 7 SGB II)
      if (ohneBildung(c, tag) && l.some(function (y) { return BILDUNG.test(y); })) dazu('leistungen', 'butLeistungen', x.i, true); // Teilhabe und Mittagessen bleiben möglich
      var iso = function (d) { return K.datum(d).split('.').reverse().join(''); }; [['fahrtVon', 'fahrtBis', 'butAusflug'], ['mittagAb', 'mittagBis', 'butMittag'], ['teilhabeAb', 'teilhabeBis', 'butTeilhabe']].forEach(function (z) { if (iso(v[z[0]]) && iso(v[z[1]]) && iso(v[z[0]]) > iso(v[z[1]])) dazu(z[1], z[2], x.i, true); });
    });
    if (kinder(a).length && kinder(a).every(function (x) { return STATUS.indexOf((x.p.but || {}).status) >= 0 || K.alter(x.p.geb, tag) >= 25; }) && !mit(a, 'beantragen').length) { if (auswahl(a, tag).length) dazu('status', 'butKind', null, true); else aus.push({ id: 'keinKind', seite: 'butKind', grund: 'sperre' }); } // kein passendes Kind: erklären statt immer wieder fragen
    return aus;
  }

  function privat0(a, privat) { return A().privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }; }
  function eintraege(a, privat, tag, fo) {
    var c = kontext(a, fo.person, tag || ''), K = A(), aus = [], v = c.b, t = function (k, w) { w = txt(w); if (w) aus.push({ k: k, wert: w }); }, x = function (k) { aus.push({ k: k }); }; aus.art = 'BUT-HN'; aus.blatt = /^(name|kind)$/; aus.gruppen = [/^(str|ort)$/, /^(schule|klasse)$/, /^weg(Zuschuss|Betrag)$/]; if (v.status !== 'beantragen' || stelle((c.p.but || {})).join() === 'jobcenter') return aus; // Vordruck gilt nicht für das Jobcenter → Datenblatt
    var name = function (p) { return txt(p.nach) && txt(p.vor) ? txt(p.nach) + ', ' + txt(p.vor) : ''; }, an = B.anschrift(c.ich), da = {}; B.sammeln(FRAGEN, c, tag).forEach(function (z) { if (z.lage === 'ok') da[z.f.id] = z.wert; });
    if (da.folge) x(da.folge === 'ja' ? 'folge' : 'erst'); if (stelle(v).length === 1) bezug(v, 'bewilligt').forEach(function (y) { x('bz_' + y); }); // „Ich erhalte“: nur Bewilligtes
    t('name', name(c.ich)); if (an.str && an.ort && !ohneWohnung(c.ich)) { t('str', an.str); t('ort', an.ort); } t('tel', c.ich.tel); var ko = B.konto(a, privat0(a, privat)); if (ko && ko.eigen) t('iban', ko.iban.slice(2)); // „DE“ ist vorgedruckt
    t('kind', name(c.p)); t('geb', K.datumLage(c.p.geb, 'vor', tag)); t('kindAnschrift', da.anschrift);
    var l = da.leistungen || [], ein = { schule: 'schule', kita: 'kita', hort: 'kita' }, einr = da.einrName && da.einrAnschrift ? da.einrName + ', ' + da.einrAnschrift : ''; // Vordruck zählt den Hort zu den Kindertageseinrichtungen
    l.forEach(function (y) { x('l_' + y); });
    if (l.indexOf('schulbedarf') >= 0 && v.einrichtung === 'schule') { t('schule', einr); t('klasse', da.klasse); }
    if (l.indexOf('weg') >= 0) { if (v.einrichtung === 'schule') t('wegSchule', einr); if (da.wegBetrag) { x('wegZuschuss'); t('wegBetrag', da.wegBetrag); } }
    if (l.indexOf('mittag') >= 0 && ein[da.mittagOrt]) x('mittag_' + ein[da.mittagOrt]); if ((l.indexOf('ausflug') >= 0 || l.indexOf('fahrt') >= 0) && ein[da.einrichtung]) x('fahrt_' + ein[da.einrichtung]);
    (da.teilhabeArt || []).forEach(function (y) { x('t_' + y); });
    if (gesperrt(a)) { var frei = aus.filter(function (e) { return !ORT.test(e.k); }); frei.art = aus.art; frei.blatt = aus.blatt; frei.gruppen = aus.gruppen; return frei; }
    return aus;
  }
  // Nur der Vordruck eines Landkreises ist zugeordnet; fuellen erkennt die Datei. Für alle anderen Stellen: datenblatt()
  function formulare(a) { return mit(a, 'beantragen').map(function (x) { var st = stelle(x.p.but); return { vordruck: st.length === 1 && st[0] !== 'jobcenter' ? 'BUT' : '', person: x.i, stelle: st, datenblatt: true, nurFuer: 'Landkreis Heilbronn' }; }); }

  var HINWEISE = {
    geheimKonto: 'Die IBAN ist eingetragen. An der Bankleitzahl kann man oft die Gegend erkennen. Kläre erst mit dem Jugendamt, ob du sie angibst.',
    geheim: 'Der Ort soll geheim bleiben: Anschrift, Telefon, Schule oder Kita, Anbieter und Aktenzeichen bleiben leer. Kläre erst mit dem Jugendamt, was du der Stelle wie mitteilst.',
    stelleWahl: 'Bewilligt sind Leistungen von verschiedenen Stellen. Der Antrag geht an die Stelle, die du gewählt hast. Frag im Zweifel dort nach, ob sie zuständig ist.',
    stelleOffen: 'Zuständig ist die Stelle, deren Leistung bewilligt wird.',
    mittagKlaeren: 'Mittagessen: Mit Ausbildungsvergütung oder ab 25 Jahren ist das möglicherweise ausgeschlossen. Bitte bei der Stelle klären.',
    fahrtVorbei: 'Ein Ausflug oder eine Fahrt ist schon vorbei. Bitte bei der Stelle klären, ob das noch bezahlt wird.',
    lernGesondert: 'Lernförderung beim Jobcenter gesondert beantragen (§ 37 Abs. 1 Satz 2 SGB II).',
    freizeitJugendhilfe: 'Freizeiten: Manche Stellen verlangen zuerst einen Antrag auf Zuschuss bei der Jugendhilfe. Bitte nachfragen.'
  };
  function vonHand(a, privat, tag, fo, ergebnis) {
    var c = kontext(a, fo.person), v = c.b, K = A(), aus = ['unterschrift', 'stelle', 'bankname'].concat(B.frisch((a.but || {}).stand, tag) ? [] : ['stand'], ohneWohnung(c.ich) ? ['keinWohnsitz'] : []), dazu = function (x) { if (aus.indexOf(x) < 0) aus.push(x); }, ko = B.konto(a, privat0(a, privat)), alt = K.alter(c.p.geb, tag), l = Array.isArray(v.leistungen) ? v.leistungen : [], hatL = function (x) { return l.indexOf(x) >= 0; }, st = stelle(v);
    if (!ko || !ko.eigen) dazu('konto'); if (geheim(a)) { dazu('geheim'); dazu('hinweis:geheim'); if (ko && ko.eigen) dazu('hinweis:geheimKonto'); geheimLeer(c, tag).forEach(function (k) { dazu('geheimLeer:' + k); }); } else if (gesperrt(a)) dazu('geheimOffen'); else if (!txt(c.ich.tel)) dazu('offen:tel');
    B.sammeln(FRAGEN, c, tag).forEach(function (z) { if (z.lage === 'offen' && !(geheim(a) && ORT.test(z.f.id))) dazu('offen:' + z.f.id); });
    if (bezug(v, 'nein').length === ARTEN.length) dazu('keinBezug'); if (bezug(v, 'beantragt').length) dazu('bescheidNachreichen'); if (bezug(v, 'bewilligt').length) dazu('beilage:bescheid');
    if (offeneStelle(v)) dazu('hinweis:stelleOffen'); if (stellen(v).length > 1) dazu('hinweis:stelleWahl');
    if (hatL('mittag') && ohneBildung(c, tag)) dazu('hinweis:mittagKlaeren'); if ((hatL('ausflug') && vorbei(v.ausflugAm, tag)) || (hatL('fahrt') && vorbei(v.fahrtBis, tag))) dazu('hinweis:fahrtVorbei');
    if (st.join() === 'jobcenter') { if (hatL('lernen')) dazu('hinweis:lernGesondert'); } // § 37 Abs. 1 Satz 2 SGB II: Lernförderung gesondert beantragen
    if (hatL('schulbedarf') && alt !== null && (alt < 7 || alt >= 15)) dazu('beilage:schulbescheinigung'); // Vordrucke Heilbronn und Freising: unter 7 und ab 15 Jahren
    if (hatL('ausflug') || hatL('fahrt')) dazu('beilage:bestaetigungFahrt'); if (hatL('weg')) { dazu('beilage:schulbescheinigung'); dazu('beilage:fahrkosten'); } if (hatL('lernen')) dazu('beilage:bestaetigungSchule'); if (hatL('mittag')) dazu('beilage:bestaetigungMittag'); if (hatL('teilhabe')) dazu('beilage:nachweisTeilhabe');
    if (hatL('teilhabe') && Array.isArray(v.teilhabeArt) && v.teilhabeArt.indexOf('freizeit') >= 0) dazu('hinweis:freizeitJugendhilfe'); // Vordruck Heilbronn: zuerst Zuschuss der Jugendhilfe beantragen
    if (ergebnis) { dazu('beigefuegt'); // Kreuze „… ist beigefügt“ erst setzen, wenn die Unterlage dabei ist
      ['ausflugWas', 'fahrtWas', 'lernFach', 'teilhabeWas'].forEach(function (k) { if (txt(v[k])) dazu('datenblatt'); }); // Einzelheiten haben im Vordruck kein Feld (eigene Anlagen) → Datenblatt beilegen
      if (v.einrichtung === 'tagespflege' || v.mittagOrt === 'tagespflege') dazu('zu:einrichtung'); if (v.mittagZuschuss === 'ja') dazu('datenblatt'); B.nachFuellen(ergebnis).forEach(dazu); }
    return aus;
  }

  // Alles zum Abschreiben oder Beilegen: [{ gruppe, name, wert, fehlt?, offen? }]. Ohne person: alle beantragten Kinder nacheinander
  function datenblatt(a, privat, tag, person) {
    if (person == null) return mit(a, 'beantragen').reduce(function (l, x) { return l.concat(datenblatt(a, privat, tag, x.i).map(function (z) { z.wer = x.i; return z; })); }, []); // wer: zu welchem Kind die Zeile gehört (src/antrag-fertig.js jeKind)
    var c = kontext(a, person, tag || ''), K = A(), aus = [], ko = B.konto(a, privat0(a, privat)), st = stelle(c.b), z = function (g, name, w, frei) { var x = { gruppe: g, name: name, wert: txt(w) }; if (!x.wert) x[frei ? 'offen' : 'fehlt'] = true; aus.push(x); }; if (c.b.status !== 'beantragen') return aus;
    var zu = gesperrt(a), leer = geheim(a) ? B.GEHEIM : OFFEN, ich = 'Antragstellende Person', an = B.anschrift(c.ich), kind = GRUPPEN.butKind + ': ' + txt(txt(c.p.vor) + ' ' + txt(c.p.nach)), alle = B.sammeln(FRAGEN, c, tag), teil = function (g) { alle.filter(function (x) { return x.f.gruppe === g && !(zu && ORT.test(x.f.id) && x.lage !== 'ok'); }).forEach(function (x) { aus.push(zu && ORT.test(x.f.id) ? { gruppe: GRUPPEN[g], name: x.f.name, wert: leer } : B.zeilen([x], GRUPPEN)[0]); }); };
    if (c.alt) aus.push({ gruppe: kind, name: 'Sind die Angaben noch aktuell? Bitte in SoLo bestätigen', wert: '', fehlt: true });
    z(kind, 'Vorname', c.p.vor); z(kind, 'Familienname', c.p.nach); z(kind, 'Geburtsdatum', K.datumLage(c.p.geb, 'vor', tag)); teil('butKind');
    z(ich, 'Vorname', c.ich.vor); z(ich, 'Familienname', c.ich.nach); z(ich, 'Geburtsdatum', K.datumLage(c.ich.geb, 'vor', tag)); if (zu) z(ich, 'Anschrift und Telefon', leer); else if (ohneWohnung(c.ich)) z(ich, 'Anschrift', 'zurzeit ohne feste Wohnung'); else { z(ich, 'Straße und Hausnummer', an.str); z(ich, 'Postleitzahl und Ort', an.ort); } if (!zu) z(ich, 'Telefon', c.ich.tel, true);
    teil('butBezug'); if (!offeneStelle(c.b)) z(GRUPPEN.butBezug, 'Antrag geht an', st.length === 1 ? STELLENTEXT[st[0]] : bezug(c.b, 'nein').length === ARTEN.length ? 'keine Stelle: ohne eine dieser Leistungen zuerst beraten lassen' : '');
    ['butLeistungen', 'butSchule', 'butAusflug', 'butWeg', 'butLernen', 'butMittag', 'butTeilhabe'].forEach(teil);
    vonHand(a, privat, tag, { person: person }).forEach(function (h) { var t = HINWEISE[h.replace('hinweis:', '')]; if (/^hinweis:/.test(h) && t) z('Bitte beachten', 'Hinweis', t); });
    z(GRUPPEN.butKonto, 'IBAN', ko && ko.iban, true); if (ko) z(GRUPPEN.butKonto, 'Kontoinhaber', ko.eigen ? txt(c.ich.vor) + ' ' + txt(c.ich.nach) : ko.name); // vieles geht direkt an Schule, Kita oder Verein
    return aus;
  }

  var FASSUNGEN = [{ id: 'BUT-HN-2025-07', art: 'BUT-HN', name: 'Antrag auf Leistungen für Bildung und Teilhabe, Landratsamt Heilbronn', stand: 'Juli 2025', pruef: [[53, '1b600d735c6142']], felder: {
    erst: 'Antrag auf Leistungen für Bildung und Teilhabe', folge: 'Folgeantrag auf Leistungen für Bildung und Teilhabe', bz_asylblg: 'Asylbewerber Leistungen nach AsylbLG', bz_sgb12: 'Sozialhilfe GrundsicherungHilfe zum', bz_wohngeld: 'Wohngeld', bz_kiz: 'Kinderzuschlag',
    name: 'Name Vorname', str: 'Anschrift', ort: 'Lebensunterhalt', tel: 'Telefon', iban: 'IBAN', kind: 'Name Vorname Kind', geb: 'Geburtsdatum', kindAnschrift: 'Anschrift wenn abweichend vom Antragssteller', // „Lebensunterhalt“ ist die zweite Zeile der Anschrift
    l_schulbedarf: 'Schulbedarf Pauschale für den Schulbesuch in der', schule: 'Name und Anschrift der Schule', klasse: 'Klasse', l_weg: 'Schülerbeförderungskosten', wegSchule: 'Name und Anschrift der Schule_1', wegZuschuss: '€ wird gewährt', wegBetrag: 'Ein Zuschuss von Dritten zb Schule in Höhe von monatlich',
    l_mittag: 'gemeinschaftliches Mittagessen', mittag_schule: 'eine allgemein- oder berufsbildenden Schule', mittag_kita: 'eine Kindertageseinrichtung', l_lernen: 'Lernförderung Nachhilfe', l_ausflug: 'eintägige Ausflüge', l_fahrt: 'mehrtägige Klassenfahrten', fahrt_schule: 'eine allgemein- oder berufsbildende Schule', fahrt_kita: 'eine Kindertageseinrichtung_1',
    l_teilhabe: 'Teilhabe am sozialen und kulturellen Leben', t_verein: 'Aktivitäten in den Bereichen Sport Spiel Kultur und Geselligkeit zum Beispiel Mitgliedsbeiträge', t_unterricht: 'Unterricht in künstlerischen Fächern zum Beispiel Musikunterricht', t_kultur: 'vergleichbare angeleitete Aktivitäten der kulturellen Bildung zum Beispiel Museumsbesuche',
    t_freizeit: 'Teilnahme an Freizeiten Bitte zunächst einen Antrag bei der wirtschaftlichen Jugendhilfe Land-' } }];
  return { FASSUNGEN: FASSUNGEN, FRAGEN: FRAGEN, GRUPPEN: GRUPPEN, STATUS: STATUS, STELLENTEXT: STELLENTEXT, HINWEISE: HINWEISE, ORT: ORT, stelle: stelle, stellen: stellen, bezuege: bezuege, bestaetige: bestaetige, kinder: kinder, auswahl: auswahl, formulare: formulare, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, datenblatt: datenblatt };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ButAntrag;
