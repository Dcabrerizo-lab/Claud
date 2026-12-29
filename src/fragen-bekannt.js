// „Schon angegeben“: Welche Frage eines Antrags ist anderswo schon beantwortet? Auftrag David 27.12.2026: Niemand gibt dieselbe Tatsache zweimal ein.
// Nur Vorschläge, nie eine Antwort: Der Fragen-Bildschirm (src/antragsfragen.js, src/antragsweg.js) zeigt sie an der offenen Frage, gespeichert wird erst mit „Ja, stimmt“ oder „Weiter“.
// Eigene Antworten bleiben unangetastet (gefragt wird hier nur bei leeren Fragen), verschiedene Antworten in zwei Anträgen stehen beide zur Wahl. Aus „nicht beantwortet“ wird nie ein „nein“.
// FAKTEN: dieselbe Tatsache an mehreren Orten. Ort = [Antrag, Frage, hin(Antwort) → gemeinsamer Wert, her(gemeinsamer Wert) → Antwort]; undefined oder '' = sagt dort nichts. '*' = Fragen der Akte (gemeinsam.js, Jobcenter)
// RECHNEN: Fragen, deren Antwort sich nur aus mehreren Angaben ergibt (Miete, Ankreuzlisten). Zusammengezählt wird nur, wenn jeder Bestandteil bekannt ist.
// wohnung: Angabe gehört zu einer Wohnung. Sie zählt nur, wenn der Antrag, aus dem sie kommt, sie für die jetzige Anschrift hat. person: Angabe gehört zu genau dieser Person.
// Neue Frage: test/test-keine-doppelfrage.js verlangt entweder einen Ort hier oder eine Ausnahme mit Grund.
var FragenBekannt = (function () {
  'use strict';
  /* global Akte, FragenGemeinsam, FragenArbeitslosengeld, FragenAsylbewerberleistungen, FragenAusweis, FragenBafoeg, FragenBildung, FragenElterngeld, FragenKindergeld, FragenKinderzuschlag, FragenLandespflegegeld, FragenPflegegrad, FragenSozialhilfe, FragenUnterhaltsvorschuss, FragenWbs, FragenWohngeld, FragenAnlagen, WohngeldAntrag, WbsAntrag, SozialhilfeAntrag, Gehoert, Gleich, PersonenStand, LeistungenBekannt, UvgAntrag */
  var node = typeof module !== 'undefined' && typeof require === 'function';
  var TAB = {
    '*': function () { return typeof FragenGemeinsam !== 'undefined' ? FragenGemeinsam : node ? require('./fragen/gemeinsam.js') : null; }, arbeitslosengeld: function () { return typeof FragenArbeitslosengeld !== 'undefined' ? FragenArbeitslosengeld : node ? require('./fragen/arbeitslosengeld.js') : null; },
    asylbewerberleistungen: function () { return typeof FragenAsylbewerberleistungen !== 'undefined' ? FragenAsylbewerberleistungen : node ? require('./fragen/asylbewerberleistungen.js') : null; }, ausweis: function () { return typeof FragenAusweis !== 'undefined' ? FragenAusweis : node ? require('./fragen/ausweis.js') : null; },
    bafoeg: function () { return typeof FragenBafoeg !== 'undefined' ? FragenBafoeg : node ? require('./fragen/bafoeg.js') : null; }, bildung: function () { return typeof FragenBildung !== 'undefined' ? FragenBildung : node ? require('./fragen/bildung.js') : null; }, elterngeld: function () { return typeof FragenElterngeld !== 'undefined' ? FragenElterngeld : node ? require('./fragen/elterngeld.js') : null; },
    kindergeld: function () { return typeof FragenKindergeld !== 'undefined' ? FragenKindergeld : node ? require('./fragen/kindergeld.js') : null; }, kinderzuschlag: function () { return typeof FragenKinderzuschlag !== 'undefined' ? FragenKinderzuschlag : node ? require('./fragen/kinderzuschlag.js') : null; }, pflegegrad: function () { return typeof FragenPflegegrad !== 'undefined' ? FragenPflegegrad : node ? require('./fragen/pflegegrad.js') : null; },
    sozialhilfe: function () { return typeof FragenSozialhilfe !== 'undefined' ? FragenSozialhilfe : node ? require('./fragen/sozialhilfe.js') : null; }, unterhaltsvorschuss: function () { return typeof FragenUnterhaltsvorschuss !== 'undefined' ? FragenUnterhaltsvorschuss : node ? require('./fragen/unterhaltsvorschuss.js') : null; }, wbs: function () { return typeof FragenWbs !== 'undefined' ? FragenWbs : node ? require('./fragen/wbs.js') : null; },
    wohngeld: function () { return typeof FragenWohngeld !== 'undefined' ? FragenWohngeld : node ? require('./fragen/wohngeld.js') : null; }, landespflegegeld: function () { return typeof FragenLandespflegegeld !== 'undefined' ? FragenLandespflegegeld : node ? require('./fragen/landespflegegeld.js') : null; }, anlagen: function () { return typeof FragenAnlagen !== 'undefined' ? FragenAnlagen : node ? require('./fragen/anlagen.js') : null; }
  };
  var A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; }, W = function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('./wohngeld-antrag.js') : null; }, B = function () { return typeof WbsAntrag !== 'undefined' ? WbsAntrag : node ? require('./wbs-antrag.js') : null; };
  var S = function () { return typeof SozialhilfeAntrag !== 'undefined' ? SozialhilfeAntrag : node ? require('./sozialhilfe-antrag.js') : null; }, GE = function () { return typeof Gehoert !== 'undefined' ? Gehoert : node ? require('./gehoert.js') : null; }, PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var LB = function () { return typeof LeistungenBekannt !== 'undefined' ? LeistungenBekannt : node ? require('./leistungen-bekannt.js') : null; };
  var GL = function () { return typeof Gleich !== 'undefined' ? Gleich : node ? require('./gleich.js') : null; };
  var NAME = { meine: 'Meine Anträge', '*': 'Grundsicherungsgeld', anlagen: 'Grundsicherungsgeld', check: 'Check', brief: 'Dein Bescheid', weiterbewilligung: 'Grundsicherungsgeld: Weiterbewilligung', rundfunk: 'Befreiung vom Rundfunkbeitrag' };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, leer = function (v) { return v == null || v === '' || (Array.isArray(v) && !v.length); };
  function name(antrag) { return NAME[antrag] || ((TAB[antrag] ? TAB[antrag]() : null) || {}).name || antrag; }
  // Gemeinsame Angabe ('*'): Nur wer den Antrag beim Jobcenter wirklich ausgefüllt hat, liest „Grundsicherungsgeld“. Sonst der Antrag, der die Frage gestellt hat, sonst der Check (Fund 27.12.2026: „Schon angegeben bei Grundsicherungsgeld“ nach Kindergeld und Check)
  function woher(k, antrag, aus, id) {
    if (aus !== '*') return name(aus); var a = k.a || {}, g = a.gefragt || {}; if (!a.ausCheck || Object.keys(a.gesehen || {}).some(function (s) { return s !== 'haushalt'; })) return name(aus);
    var l = id ? Object.keys(g).filter(function (x) { return x !== antrag && TAB[x] && (g[x] || []).some(function (y) { return y && y.id === id; }); }) : []; return l.length ? name(l[0]) : 'Check';
  }
  function pp(a) { return a.personen || []; }

  // ---------- Gilt die Angabe dort noch? ----------
  // Wohnung: nur, wenn der Antrag die jetzige Anschrift meint und keine Umzugsfrage offen ist
  var WOHNT = {
    '*': function (a) { return A().wohnungGilt(a) && !!(a.wohnungFuer || (a.kiz || {}).wohnFuer || (((a.gs || {}).zu) || {}).miete); }, wohngeld: function (a) { return (a.wg || {}).schonDa === 'ja' && !!a.wg.wohnung && !W().einzugOffen(a) && !W().wohnungAb(a); },
    wbs: function (a) { return !!(a.wbs || {}).wohnung && a.wbs.ohneWohnung !== 'ja' && a.wbs.statusBE !== 'ohne' && !B().wohnungAb(a); },
    sozialhilfe: function (a, frage) { // nur mit dem Merker, zu welcher Anschrift die Angabe gehört (a.gs.zu)
      if (!a.gs || /^(ohne|heim|wohnform)$/.test(a.gs.wohnart || '')) return false; var r = S().bezuege(a).filter(function (x) { return x.id === 'gleich:wohnung'; })[0], zu = a.gs.zu || {}; if (!r || GE().wartet(r).length || GE().gewechselt(r).length) return false; return r.felder.indexOf(frage) >= 0 ? !!zu[frage] : r.felder.some(function (f) { return !!zu[f]; });
    },
    kinderzuschlag: function (a) { return !!(a.kiz || {}).wohnFuer && GL().anschrift(a.kiz.wohnFuer, PS().anschrift(pp(a)[0] || {})); }
  };
    // Als Ziel: Fragt der Antrag gerade nach der jetzigen Wohnung?
  function wohnZiel(antrag, a) { return antrag === 'wohngeld' ? (a.wg || {}).schonDa === 'ja' && !W().einzugOffen(a) : antrag === 'wbs' ? (a.wbs || {}).ohneWohnung !== 'ja' : antrag === 'sozialhilfe' ? !/^(ohne|heim|wohnform)$/.test((a.gs || {}).wohnart || '') : true; }
  // Auf der Karte steht vielleicht ein anderer Mensch und die Frage dazu ist noch offen: nichts vorschlagen
  function personUnklar(a, i) { if (i == null) return false; try { return PS().unklar(a).indexOf((a.personen[i] || {}).id) >= 0; } catch (_) { return true; } }
  // Kind im selben Haushalt oder nicht: gleiche Regel wie src/fragen/verzeichnis.js woanders()
  function hier(p) { return p.rolle !== 'kindAussen' && !(p.rolle === 'kind' && (p.lebtWoanders === true || (p.kg || {}).beiMir === 'nein')); }

  function kontext(k, i, x) { var p = i == null ? null : pp(k.a)[i]; return { a: k.a, privat: k.privat, tag: k.tag, land: k.land, i: i, p: p, x: Object.assign({ person: i == null ? undefined : i }, x), name: '', namen: function () { return ''; }, eintrag: {} }; }
  // Antwort auf eine Frage eines anderen Antrags, gelesen mit deren eigener Funktion; undefined = nicht beantwortet
  function lies(k, antrag, id, i, x) {
    var T = TAB[antrag] && TAB[antrag](), q = T && ((T.fragen || {})[id] || (T.freiwillig || {})[id]); if (!q || !q.lies) return undefined;
    try { var v = q.lies(kontext(k, i, x)); return leer(v) ? undefined : v; } catch (_) { return undefined; }
  }

  // ---------- Dieselbe Tatsache an mehreren Orten ----------
  var jn = function (v) { return v === 'ja' || v === 'nein' ? v : undefined; }, ohneWeiss = function (v) { return v === 'weiss' ? undefined : v; }, nie = function () { return undefined; };
  var ROLLEN = { keine: 'selbst', betreuung: 'betreuer' };
  // Name und Anschrift der Vertretung gelten nur, wenn in beiden Anträgen dieselbe Art gewählt ist (Vollmacht, Betreuung, Eltern …)
  function vertreterGleich(v, k) { var p = k.p || {}, a = ((p.sb || {}).vertretung || {}).art, b = (p.pg || {}).schreibt; return a && b && (ROLLEN[a] || a) === b ? v : undefined; }
  function vertreterZeile(l, k) { var z = (l || [])[0] || {}; return txt(z.vor) && txt(z.nach) ? vertreterGleich(l, k) : undefined; }
  function karte(o) { return function (v) { return Object.prototype.hasOwnProperty.call(o, v) ? o[v] : undefined; }; }
  var KV_GROB = karte({ pflicht: 'gesetzlich', freiwillig: 'gesetzlich', familie: 'gesetzlich', rentner: 'gesetzlich', privat: 'privat', keine: 'keine', gesetzlich: 'gesetzlich' });
  var KV_FEIN = karte({ pflicht: 'pflicht', freiwillig: 'freiwillig', familie: 'familie', privat: 'privat' });
  var datum = function (v) { return A().datum(v) || undefined; }, zeile = function (feld) { return function (l) { return txt((l[0] || {})[feld]) || undefined; }; };
  function kizSteller(k) { var s = (k.a.kiz || {}).steller; return s ? (k.p || {}).id === s : k.i === 0; }
  var FAKTEN = [
    // Wohnung
    { id: 'flaeche', wohnung: true, orte: [['*', 'flaeche', ohneWeiss], ['wohngeld', 'flaeche'], ['wbs', 'flaeche'], ['sozialhilfe', 'flaeche', ohneWeiss]] },
    { id: 'heizart', wohnung: true, orte: [['*', 'heizart', ohneWeiss], ['sozialhilfe', 'heizart', ohneWeiss]] },
    { id: 'eingezogen', wohnung: true, orte: [['sozialhilfe', 'einzug', datum], ['wbs', 'wohntSeit', datum], ['kinderzuschlag', 'einzug', datum]] },
    { id: 'sozialwohnung', wohnung: true, orte: [['wohngeld', 'gefoerdert', jn], ['wbs', 'sozialwohnung', jn], ['wbs', 'gefoerdertBB', jn]] },
    { id: 'mietverhaeltnis', wohnung: true, orte: [['wohngeld', 'ichBin', karte({ haupt: 'haupt', unter: 'unter' })], ['wbs', 'statusBE', karte({ haupt: 'haupt', unter: 'unter', eigentum: 'eigentum' }), karte({ haupt: 'haupt', unter: 'unter', eigentum: 'eigentum' })], ['wbs', 'statusBB', karte({ haupt: 'haupt', unter: 'unter' }), karte({ haupt: 'haupt', unter: 'unter' })],
      ['sozialhilfe', 'wohnart', karte({ miete: 'haupt', untermiete: 'unter', eigentum: 'eigentum' }), karte({ haupt: 'miete', unter: 'untermiete', eigentum: 'eigentum' })], ['*', 'wohnen', karte({ eigentum: 'eigentum' }), karte({ haupt: 'miete', unter: 'miete', eigentum: 'eigentum' })]] },
    // Pflege und Behinderung
    { id: 'pflegegrad', person: true, orte: [['sozialhilfe', 'pflegegrad', karte({ 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', beantragt: 'beantragt', keiner: 'keiner' })], ['wbs', 'pflegegrad', null, karte({ 1: '1', 2: '2', 3: '3', 4: '4', 5: '5' })], ['landespflegegeld', 'pflegegrad', karte({ 2: '2', 3: '3', 4: '4', 5: '5' }), karte({ 2: '2', 3: '3', 4: '4', 5: '5' })], ['pflegegrad', 'pflegegrad', null, karte({ 1: '1', 2: '2', 3: '3', 4: '4', 5: '5' })],
      ['ausweis', 'pflege', function (l) { var o = l[0] || {}; return o.stand === 'bewilligt' ? txt(o.grad) || undefined : o.stand === 'laeuft' ? 'beantragt' : o.stand === 'kein' ? 'keiner' : undefined; }, function (v) { return [v === 'keiner' ? { stand: 'kein' } : v === 'beantragt' ? { stand: 'laeuft' } : { stand: 'bewilligt', grad: v }]; }]] },
    { id: 'gdb', person: true, orte: [['sozialhilfe', 'gdb'], ['wbs', 'gdb']] },
    // Krankenversicherung
    { id: 'kv', person: true, orte: [['pflegegrad', 'versicherung'], ['sozialhilfe', 'kvArt', KV_GROB, karte({ privat: 'privat', keine: 'keine' })], ['elterngeld', 'kv', KV_GROB, karte({ privat: 'privat', keine: 'keine' }), 'eg'], ['asylbewerberleistungen', 'kv', KV_GROB, karte({ privat: 'privat' })]] },
    { id: 'kvGenau', person: true, orte: [['sozialhilfe', 'kvArt', KV_FEIN], ['elterngeld', 'kv', KV_FEIN, null, 'eg'], ['asylbewerberleistungen', 'kv', KV_FEIN]] },
    { id: 'kvBeitrag', person: true, orte: [['sozialhilfe', 'kvBeitrag'], ['asylbewerberleistungen', 'kvBeitrag']] },
    { id: 'versichertennummer', person: true, orte: [['pflegegrad', 'vnr', ohneWeiss], ['ausweis', 'pflege', zeile('vnr'), nie], ['elterngeld', 'vnrA', null, null, 'eg']] },
    // Arbeit
    { id: 'arbeitet', person: true, orte: [['ausweis', 'erwerb', jn], ['sozialhilfe', 'taetig', jn], ['asylbewerberleistungen', 'arbeit', jn]] },
    { id: 'beruf', person: true, orte: [['sozialhilfe', 'taetigkeit'], ['wbs', 'taetigkeit'], ['asylbewerberleistungen', 'beruf', ohneWeiss]] },
    { id: 'steuerklasse', person: true, nurIch: true, orte: [['arbeitslosengeld', 'klasse', ohneWeiss, karte({ 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' })], ['unterhaltsvorschuss', 'm_steuerklasse', karte({ 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', I: '1', II: '2', III: '3', IV: '4', V: '5', VI: '6' }), null, 'uvgIch']] },
    // Person
    // Ein früherer Name kann aus einer früheren Ehe sein: Er wird nie als Geburtsname vorgeschlagen, umgekehrt schon. Der Kinderzuschlag fragt die zweite Person nur nach dem Geburtsnamen
    { id: 'geburtsname', person: true, orte: [['*', 'geburtsname'], ['kinderzuschlag', 'frueherName', function (v, k) { return ((k.p || {}).kiz || {}).frueherAls === 'zweite' ? v : undefined; }, function (v, k) { return kizSteller(k) ? undefined : v; }]] },
    { id: 'frueherName', person: true, orte: [['*', 'geburtsname', null, nie], ['kinderzuschlag', 'frueherName', null, function (v, k) { return kizSteller(k) ? v : undefined; }], ['unterhaltsvorschuss', 'm_frueher', null, null, 'uvgIch'], ['unterhaltsvorschuss', 'frueher', null, null, 'uvgKind']] },
    { id: 'mail', person: true, orte: [['bafoeg', 'mail', null, null, 'bafoeg'], ['unterhaltsvorschuss', 'm_mail', null, null, 'uvgIch']] },
    { id: 'einreise', person: true, orte: [['elterngeld', 'seit', datum, null, 'eg'], ['asylbewerberleistungen', 'einreise', datum]] },
    { id: 'heirat', person: true, orte: [['*', 'familienstandSeit', function (v, k) { return /^(verheiratet|eingetragen)$/.test((k.p || {}).familienstand) ? datum(v) : undefined; }, function (v, k) { return /^(verheiratet|eingetragen)$/.test((k.p || {}).familienstand) ? v : undefined; }], ['kindergeld', 'familienstandSeit', nie, function (v, k) { return /^(verheiratet|eingetragen)$/.test((k.p || {}).familienstand) ? v : undefined; }],
      ['kinderzuschlag', 'familienstandSeit', nie, function (v, k) { return /^(verheiratet|eingetragen)$/.test((k.p || {}).familienstand) ? v : undefined; }], ['wbs', 'eheSeit', datum], ['anlagen', 'UH1_eheSeit', nie]] }, // Anlage UH1 meint die getrennte oder geschiedene Ehe: nur als Ziel
    // Wer handelt für die Person? Dieselben Rollen im Pflegegrad- und im Schwerbehindertenantrag
    { id: 'vertretung', person: true, orte: [['ausweis', 'vertretung', karte({ keine: 'selbst', bevollmaechtigt: 'bevollmaechtigt', betreuung: 'betreuer', eltern: 'eltern', vormund: 'vormund' }), karte({ selbst: 'keine', bevollmaechtigt: 'bevollmaechtigt', betreuer: 'betreuung', eltern: 'eltern', vormund: 'vormund' })], ['pflegegrad', 'schreibt']] },
    { id: 'vertretungIch', person: true, orte: [['ausweis', 'vertretungIch', vertreterGleich], ['pflegegrad', 'vertreterIch', vertreterGleich]] }, { id: 'vertreter', person: true, orte: [['ausweis', 'vertretungPerson', vertreterZeile], ['pflegegrad', 'vertreter', vertreterZeile]] },
    { id: 'vermoegenGrenze', orte: [['wohngeld', 'vermoegenHoch', function (v, k) { return (k.a.wg || {}).vermoegenN === pp(k.a).filter(function (p, i) { return !i || /^(partner|kind)$/.test(p.rolle) && hier(p); }).length ? v : undefined; }], ['wbs', 'vermoegen60', function (v, k) { return (k.a.wbs || {}).vermoegenN === 1 + W().mitglieder(k.a).length ? v : undefined; }]] },
    // Was ist das Kind für mich? „leiblich oder adoptiert“ in der Akte lässt offen, welches von beiden
    { id: 'verhaeltnisKind', person: true, orte: [['kindergeld', 'zuMir', karte({ leiblich: 'leiblich', adoptiv: 'adoptiv', stief: 'stief', enkel: 'enkel', pflege: 'pflege' }), karte({ leiblich: 'leiblich', adoptiv: 'adoptiv', stief: 'stief', enkel: 'enkel', pflege: 'pflege' })], ['*', 'beziehung', karte({ partnerkind: 'stief' }), karte({ leiblich: 'leiblich', adoptiv: 'leiblich', stief: 'partnerkind', enkel: 'sonstig', pflege: 'sonstig' })],
      ['sozialhilfe', 'verhaeltnis', karte({ Enkelkind: 'enkel', Pflegekind: 'pflege' }), karte({ leiblich: 'leiblich', adoptiv: 'leiblich', stief: 'partnerkind', enkel: 'Enkelkind', pflege: 'Pflegekind' })]] },
    // Schule und Ausbildung
    { id: 'schule', person: true, orte: [['bildung', 'einrName', function (v, k) { return ((k.p || {}).but || {}).einrichtung === 'schule' ? v : undefined; }, function (v, k) { return ((k.p || {}).but || {}).einrichtung === 'schule' ? v : undefined; }], ['anlagen', 'UH3_schule'], ['bafoeg', 'staette', null, null, 'bafoeg']] },
    { id: 'ausbildungsberuf', person: true, orte: [['bafoeg', 'beruf', null, null, 'bafoeg'], ['anlagen', 'UH3_beruf']] },
    { id: 'bgNr', orte: [['*', 'bgNr'], ['unterhaltsvorschuss', 'bg', null, null, 'uvgKind']] }
  ];
  // Zusatzangaben, die eine Tabelle zum Lesen braucht; null = diese Tabelle fragt danach bei dieser Person nicht
  var WEG = {
    eg: function (k, i) { var e = k.a.eg || {}, w = i === 0 ? 'A' : e.anderer === 'haushalt' && (pp(k.a)[i] || {}).rolle === 'partner' ? 'B' : ''; return w ? { wer: w } : null; },
    uvgIch: function (k, i) { return i === 0 ? { bereich: 'ich' } : null; }, uvgKind: function (k, i) { return i && (pp(k.a)[i] || {}).rolle === 'kind' ? { bereich: 'u' } : null; }, bafoeg: function (k, i) { return { person: i, stamm: undefined }; }
  };
  // Akte-Angaben ohne eigene gemeinsame Frage
  var AKTE = { bgNr: function (k) { return txt(k.a.bgNr) || undefined; }, flaeche: function (k) { return txt(k.a.flaeche) || undefined; }, heizart: function (k) { return txt(k.a.heizart) || undefined; } };

  function ausFakten(k, antrag, id) {
    var aus = [], i = k.i;
    FAKTEN.forEach(function (f) {
      f.orte.forEach(function (ziel) {
        if (ziel[0] !== antrag || ziel[1] !== id) return; if (f.wohnung && !wohnZiel(antrag, k.a)) return; if (f.person && i == null) return; if (f.person && personUnklar(k.a, i)) return; if (f.nurIch && i !== 0) return;
        f.orte.forEach(function (q) {
          if (q === ziel || (q[0] === antrag && q[1] === id)) return; if (f.wohnung && !(WOHNT[q[0]] && WOHNT[q[0]](k.a, q[1]))) return;
          var werte = f.person ? [i] : q[4] === 'uvgKind' ? pp(k.a).map(function (p, n) { return n; }) : [null];
          werte.forEach(function (n) {
            var x = q[4] ? WEG[q[4]](k, n) : {}; if (!x) return; var kk = kontext(k, n, x), v = q[0] === '*' && AKTE[q[1]] ? AKTE[q[1]](k) : lies(k, q[0], q[1], n, x); if (leer(v)) return;
            v = q[2] ? q[2](v, kk) : v; if (leer(v)) return; v = ziel[3] ? ziel[3](v, k) : v; if (!leer(v)) aus.push({ wert: v, aus: q[0], id: q[1] });
          });
        });
      });
    }); return aus;
  }

  // ---------- Miete: nur zusammenzählen, wenn jeder Bestandteil bekannt ist ----------
  function cent(b) { var t = A().betrag(b); return t ? Math.round(+t.replace(/\./g, '').replace(',', '.') * 100) : null; }
  function euro(c) { return A().betrag((c / 100).toFixed(2).replace('.', ',')); }
  // → { kalt, neben, heiz, alles } in Cent, null = nicht bekannt. alles = Pauschalmiete mit allen Kosten. sonst: es gibt weitere Kosten zur Wohnung → nie eine Summe
  function miete(a) {
    var o = { kalt: null, neben: null, heiz: null, alles: null, sonst: a.sonstigeKosten !== 'nein' }; if (a.wohnen !== 'miete' || !WOHNT['*'](a)) return o;
    if (a.pauschal === 'ja') { o.alles = cent(a.pauschalmiete); return o; } if (a.pauschal !== 'nein') return o; o.kalt = cent(a.grundmiete); o.neben = cent(a.nebenkosten); o.heiz = cent(a.heizkosten); return o;
  }
  function anteil(a, art) { var e = WOHNT.wohngeld(a) ? ((a.wg || {}).enthalten || {})[art] || {} : {}; return e.da === 'nein' ? 0 : e.da === 'ja' && e.ohne !== true ? cent(e.betrag) : null; } // 0 = nicht enthalten, null = nicht bekannt
  function heizungAn(a) { return WOHNT.sozialhilfe(a, 'heizungAn') ? (a.gs || {}).heizungAn || '' : ''; }
  function wgMiete(a) { return WOHNT.wohngeld(a) && W().wohnArt(a) === 'miete' && a.wg.ichBin !== 'eigenesMfh' ? cent(a.wg.gesamtmiete) : null; }
  function w1(wert, aus, teile) { return { wert: wert, aus: aus, teile: teile || '' }; }
  var MITH = 'mit Heizung', RECH = 'von SoLo ausgerechnet', MITR = 'mit Heizung, ausgerechnet', OHNER = 'ohne Heizung, ausgerechnet', FRUEHER = 'aus einem früheren Monat'; // Ausgerechnetes übernimmt nur der Knopf
  var RECHNEN = {
    // Wohngeld Punkt „Gesamtmiete“: alles, was an den Vermieter geht. Die Heizung gehört nur dazu, wenn sie an den Vermieter geht; weiß SoLo das nicht, stehen beide Beträge zur Wahl
    'wohngeld:gesamtmiete': function (k) {
      if (!wohnZiel('wohngeld', k.a)) return []; var a = k.a, m = miete(a), l = []; if (m.alles) return [w1(euro(m.alles), '*')]; if (m.sonst || m.kalt === null || m.neben === null) { var ww = WOHNT.wbs(a) ? cent(a.wbs.warmmiete) : null; return ww ? [w1(euro(ww), 'wbs', MITH)] : []; }
      var ohne = m.kalt + m.neben, an = heizungAn(a); if (m.heiz && an !== 'versorger') l.push(w1(euro(ohne + m.heiz), '*', MITR)); if (m.heiz !== null && (an !== 'vermieter' || !m.heiz)) l.push(w1(euro(ohne), '*', m.heiz ? OHNER : RECH)); return l;
    },
    'wbs:kaltmiete': function (k) { if (!wohnZiel('wbs', k.a)) return []; var m = miete(k.a); return m.kalt ? [w1(euro(m.kalt), '*')] : []; },
    'wbs:warmmiete': function (k) {
      if (!wohnZiel('wbs', k.a)) return []; var a = k.a, m = miete(a), g = wgMiete(a), l = []; if (m.alles) l.push(w1(euro(m.alles), '*')); else if (!m.sonst && m.kalt !== null && m.neben !== null && m.heiz !== null) l.push(w1(euro(m.kalt + m.neben + m.heiz), '*', RECH));
      if (g && ((a.wg.enthalten || {}).heizung || {}).da === 'ja' && ['strom', 'garage', 'service'].every(function (x) { return anteil(a, x) === 0; }) && ((a.wg.enthalten || {}).anDritte || {}).da === 'nein') l.push(w1(euro(g), 'wohngeld')); return l;
    },
    'wbs:mieteBW': function (k) { if (!wohnZiel('wbs', k.a)) return []; var m = miete(k.a), g = wgMiete(k.a), l = []; if (!m.sonst && m.kalt !== null && m.neben !== null) { l.push(w1(euro(m.kalt + m.neben), '*', m.heiz ? OHNER : RECH)); if (m.heiz) l.push(w1(euro(m.kalt + m.neben + m.heiz), '*', MITR)); } else if (m.alles) l.push(w1(euro(m.alles), '*')); else if (g) l.push(w1(euro(g), 'wohngeld')); return l; },
    '*:grundmiete': function (k) { var c = WOHNT.wbs(k.a) ? cent(k.a.wbs.kaltmiete) : null; return c ? [w1(euro(c), 'wbs')] : []; },
    '*:heizkosten': function (k) { var c = anteil(k.a, 'heizung'); return c ? [w1(euro(c), 'wohngeld')] : []; },
    '*:nebenkosten': function (k) { // Warmmiete minus Kaltmiete minus Heizung, alle drei aus Angaben zu dieser Wohnung
      var a = k.a, t = WOHNT.wbs(a), warm = t ? cent(a.wbs.warmmiete) : null, kalt = t ? cent(a.wbs.kaltmiete) : null, h = anteil(a, 'heizung') || (a.pauschal === 'nein' ? cent(a.heizkosten) : null); if (warm === null || kalt === null || !h) return [];
      var g = cent(a.grundmiete), eig = a.pauschal === 'nein' ? cent(a.heizkosten) : null, wg = anteil(a, 'heizung'); if (g !== null ? g !== kalt : wgMiete(a) !== warm) return []; if (eig !== null && wg && eig !== wg) return []; // Beträge aus verschiedenen Mieten nie mischen (Prüfer-Fund 27.12.2026): Ohne eigene Grundmiete müssen Wohngeld und Wohnberechtigungsschein dieselbe Miete nennen
      var r = warm - kalt - h; return r > 0 ? [w1(euro(r), 'wbs', RECH)] : [];
    },
    '*:pauschalmiete': function (k) { var g = wgMiete(k.a), l = [], ww = WOHNT.wbs(k.a) ? cent(k.a.wbs.warmmiete) : null; if (g && ((k.a.wg.enthalten || {}).heizung || {}).da === 'ja') l.push(w1(euro(g), 'wohngeld')); if (ww) l.push(w1(euro(ww), 'wbs')); return l; },
    // Was in der Miete steckt: nur die bekannten Teile, der Rest bleibt offen
    'wohngeld:enthalten': function (k) {
      if (!wohnZiel('wohngeld', k.a)) return []; var a = k.a, m = miete(a), an = heizungAn(a), en = WOHNT.sozialhilfe(a, 'enthalten:garage') ? (a.gs || {}).enthalten || {} : {}, o = {}, aus = '*';
      if (m.heiz && an === 'vermieter') { o.heizung = 'ja'; o.heizungBetrag = euro(m.heiz); } if (an === 'versorger') o.heizung = 'nein'; if (a.warmwasser === 'dezentral' && WOHNT['*'](a)) o.warmwasser = 'nein';
      ['garage', 'strom'].forEach(function (x) { var e = en[x] || {}; if (e.da === 'ja' && cent(e.betrag)) { o[x] = 'ja'; o[x + 'Betrag'] = A().betrag(e.betrag); aus = 'sozialhilfe'; } }); if ((en.garage || {}).da === 'nein') { o.garage = 'nein'; aus = 'sozialhilfe'; }
      if (an) aus = 'sozialhilfe'; return Object.keys(o).length ? [{ wert: [o], aus: aus, dazu: true }] : [];
    },
    'sozialhilfe:enthalten:garage': function (k) { var e = WOHNT.wohngeld(k.a) ? ((k.a.wg || {}).enthalten || {}).garage || {} : {}; return e.da === 'nein' ? [w1([{ da: 'nein' }], 'wohngeld')] : e.da === 'ja' && e.ohne !== true && cent(e.betrag) ? [w1([{ da: 'ja', betrag: A().betrag(e.betrag) }], 'wohngeld')] : []; },
    'sozialhilfe:heizungAn': function (k) { return WOHNT.wohngeld(k.a) && ((k.a.wg.enthalten || {}).heizung || {}).da === 'ja' ? [w1('vermieter', 'wohngeld')] : []; },
    'sozialhilfe:alle:miete': function (k) { var e = WOHNT.wohngeld(k.a) ? ((k.a.wg || {}).enthalten || {}).garage || {} : {}; return e.da === 'ja' ? [{ wert: ['garage'], aus: 'wohngeld', dazu: true }] : []; },
    // ---------- Wohnen ----------
    'wbs:ohneWohnung': function (k) { return ((pp(k.a)[0] || {}).jn || {}).keinWohnsitz === 'ja' ? [w1('ja', '*')] : (k.a.gs || {}).wohnart === 'ohne' ? [w1('ja', 'sozialhilfe')] : []; },
    'sozialhilfe:wohnart': function (k) { return ((pp(k.a)[0] || {}).jn || {}).keinWohnsitz === 'ja' || (k.a.wbs || {}).ohneWohnung === 'ja' ? [w1('ohne', (k.a.wbs || {}).ohneWohnung === 'ja' ? 'wbs' : '*')] : []; },
    'wbs:wohneigentum': function (k) { return eigentum(k); },
    // ---------- Bildung und Teilhabe: Leistungen, die schon bei den Einnahmen stehen ----------
    'bildung:wohngeld': function (k) { return bewilligt(k, 'Wohngeld', 'wohngeld'); }, 'bildung:kiz': function (k) { return bewilligt(k, 'Kinderzuschlag', 'kinderzuschlag').concat((k.a.kiz || {}).laeuft === 'ja' && ((k.p || {}).kiz || {}).status === 'beantragen' ? [w1('bewilligt', 'kinderzuschlag')] : []); },
    'bildung:sgb2': function (k) { return sozial(k, 'sgb2').concat(bewilligt(k, null, 'ggeld')); }, 'bildung:sgb12': function (k) { return sozial(k, 'sgb12').concat(bewilligt(k, 'Sozialhilfe', null)); }, 'bildung:asylblg': function (k) { return ((k.p || {}).jn || {}).asylblg === 'ja' ? [w1('bewilligt', '*')] : bewilligt(k, null, 'asylblg'); },
    'unterhaltsvorschuss:sozial': function (k) { var b = (k.p || {}).but || {}, l = ['sgb2', 'sgb12'].filter(function (x) { return b[x] === 'bewilligt'; }); return !k.p ? [] : l.length ? [w1(l, 'bildung')] : b.sgb2 === 'nein' && b.sgb12 === 'nein' ? [w1(['keine'], 'bildung')] : []; },
    // ---------- Fragen „Wer …?“ für alle zusammen: nur, wenn mindestens eine Person sicher dazugehört ----------
    'wbs:pflege': function (k) { return wer(k, function (p, i) { var g = grad(k, i); return /^[1-5]$/.test(g) ? 'ja' : ''; }); }, 'wbs:schwerbehindert': function (k) { return wer(k, function (p) { var g = p.gs || {}; return g.ausweis === 'ja' || /^([5-9]0|100)$/.test(g.gdb || '') ? 'ja' : ''; }); },
    'sozialhilfe:alle:gesundheit': function (k) {
      var p = k.p || {}, j = p.jn || {}, w = p.wbs || {}, l = [], g = k.i == null ? '' : grad(k, k.i), aus = '*'; if (/^([1-5]|beantragt)$/.test(g) || w.pflege === 'ja' || w.haeuslichPflege === 'ja') { l.push('pflegebeduerftig'); aus = w.pflege === 'ja' || w.haeuslichPflege === 'ja' || w.pflegegrad ? 'wbs' : 'ausweis'; }
      if (j.behinderung === 'ja' || w.schwerbehindert === 'ja') l.push('behindert'); if (w.ausweisSeit) l.push('ausweis'); if (j.schwanger === 'ja') l.push('schwanger'); if (j.ernaehrung === 'ja') l.push('ernaehrung'); if (w.schwerbehindert === 'ja') aus = 'wbs'; return l.length && !personUnklar(k.a, k.i) ? [{ wert: l, aus: aus, dazu: true }] : [];
    },
    'sozialhilfe:merkG': function (k) { return ((k.p || {}).jn || {}).merkzeichenG === 'ja' ? [w1('ja', '*')] : []; }, 'sozialhilfe:behindert': function (k) { return ((k.p || {}).jn || {}).behinderung === 'ja' ? [w1('ja', '*')] : []; }, 'sozialhilfe:schwanger': function (k) { return ((k.p || {}).jn || {}).schwanger === 'ja' ? [w1('ja', '*')] : []; },
    'sozialhilfe:pflegebeduerftig': function (k) { return k.i != null && /^([1-5]|beantragt)$/.test(grad(k, k.i)) ? [w1('ja', 'ausweis')] : []; }, 'sozialhilfe:ernaehrung': function (k) { return ((k.p || {}).jn || {}).ernaehrung === 'ja' ? [w1('ja', '*')] : []; },
    'wohngeld:behinderungPflege': function (k) { return wohnBuendel(k); }, 'wohngeld:betreuungskosten': function (k) { return wohnBuendel(k); }, 'wohngeld:werbungskosten': function (k) { return wohnBuendel(k); },
    'wbs:schwanger': function (k) { return schwanger(k.a).length ? [w1('ja', schwanger(k.a)[0].aus)] : []; }, 'wbs:entbindung': function (k) { return termin(k, 'wbs'); }, 'kinderzuschlag:entbindung': function (k) { return termin(k, 'kinderzuschlag'); },
    'sozialhilfe:entbindung': function (k) { var l = schwanger(k.a); return k.p && (((k.p.jn || {}).schwanger === 'ja' && l.length === 1) || (k.p.gs || {}).schwanger === 'ja') ? termin(k, 'sozialhilfe') : []; },
    'wbs:alleinKind': function (k) { return allein(k.a) ? [w1('ja', '*')] : []; },
    // ---------- Unterhalt, Betreuung, Vermögen ----------
    'wohngeld:unterhaltZahlen': function (k) { var l = gross(k).map(function (p) { return (p.jn || {}).zahltUnterhalt; }); return l.indexOf('ja') >= 0 ? [w1('ja', '*')] : l.length && l.every(function (v) { return v === 'nein'; }) ? [w1('nein', '*')] : []; },
    'wohngeld:gesetzlicheBetreuung': function (k) { var l = gross(k).map(function (p) { return (p.jn || {}).betreuer; }); return l.length && l.every(function (v) { return v === 'nein'; }) ? [w1('nein', '*')] : []; }, // „ja“ kann auch eine Vollmacht sein
    'sozialhilfe:betreuung': function (k) { return ((k.p || {}).jn || {}).betreuer === 'ja' && k.form !== 'H' ? [w1('ja', '*')] : []; }, 'unterhaltsvorschuss:m_vertreter': function (k) { return ((pp(k.a)[0] || {}).jn || {}).betreuer === 'nein' ? [w1('nein', '*')] : []; },
    'wohngeld:vermoegenBY': function (k) { return vermoegen(k); }, 'wbs:vermoegenRP': function (k) { return vermoegen(k); },
    'sozialhilfe:alle:konten': function (k) { return besitz(k, { bargeld: 'bargeld', bausparen: 'bauspar', wertpapiere: 'wertpapier', sparen: 'spar' }); }, 'sozialhilfe:alle:besitz': function (k) { return besitz(k, { auto: 'kfz', eigenheim: 'haus', weitereImmobilie: 'haus', grundstueck: 'grund', altersvorsorge: 'privatvorsorge' }); },
    'asylbewerberleistungen:arbeit': function (k) { var p = k.p || {}, s = (p.jn || {}).selbstJetzt; return p.arbeit === 'ja' || s === 'ja' ? [w1('ja', '*')] : p.arbeit === 'nein' && s === 'nein' ? [w1('nein', '*')] : []; },
    // ---------- Kindergeld: Wer bekommt es für dieses Kind? ----------
    'kindergeld:status': function (k) { var w = kindergeld(k, 'kindergeld'); return w ? ankreuzbar(w, { ich: 'beziehe', andere: 'andere' }) : []; }, 'kinderzuschlag:kgAn': function (k) { var w = kindergeld(k, 'kinderzuschlag'); return w ? ankreuzbar(w, { ich: 'ich', partner: 'partner' }) : []; },
    'unterhaltsvorschuss:kindergeld': function (k) { var w = kindergeld(k, 'unterhaltsvorschuss'); return w ? ankreuzbar(w, { ich: 'ja', partner: 'ja', haushalt: 'ja', andere: 'ja', nein: 'nein' }) : []; }, 'unterhaltsvorschuss:kgAn': function (k) { var w = kindergeld(k, 'unterhaltsvorschuss'); return w ? ankreuzbar(w, { ich: 'mir' }) : []; },
    '*:kindergeld': function (k) { var w = kindergeld(k, '*'); return w ? ankreuzbar(w, { ich: 'ja', partner: 'ja', andere: 'aussen' }) : []; }, 'wohngeld:kindergeld': function (k) { var l = pp(k.a).map(function (p, i) { return i && p.rolle === 'kind' ? kindergeld(Object.assign({}, k, { p: p, i: i }), 'wohngeld') : null; }).filter(function (w) { return w && /^(ich|partner|haushalt|andere)$/.test(w.wert); }); return l.length ? [w1('ja', l[0].aus)] : []; },
    // ---------- Einnahmen: welche Arten es gibt. Beträge nie: Brutto, netto und Zahlbetrag meinen in jedem Vordruck etwas anderes ----------
    '*:einnahmen': function (k) { return arten(k, '*', { kindergeld: 'Kindergeld', kiz: 'Kinderzuschlag', wohngeld: 'Wohngeld', alg: 'Arbeitslosengeld', krankengeld: 'Krankengeld', elterngeld: 'Elterngeld', unterhalt: 'Unterhalt', uvg: 'Unterhaltsvorschuss', rente: 'Renten', vermietung: 'Vermietung', sozialhilfe: 'Sozialhilfe' }); },
    'sozialhilfe:alle:familie': function (k) { return arten(k, 'sozialhilfe', { kindergeld: 'kindergeld', kiz: 'kinderzuschlag', elterngeld: 'elterngeld', unterhalt: 'unterhalt', uvg: 'uvg', mutterschaft: 'mutterschaft' }); }, 'sozialhilfe:alle:amt': function (k) { return arten(k, 'sozialhilfe', { wohngeld: 'wohngeld', ggeld: 'ggeld', alg: 'alg', krankengeld: 'krankenkasse' }); },
    'sozialhilfe:alle:arbeit': function (k) { return arten(k, 'sozialhilfe', { lohn: 'lohn', selbst: 'gewerbe', ehrenamt: 'ehrenamt' }); }, 'sozialhilfe:alle:beruf': function (k) { var q = (k.p || {}).wbs || {}, l = []; if (q.steuern === 'ja') l.push('steuern'); if (/^(pflicht|freiwillig)$/.test(q.kv || '') || q.rv === 'pflicht') l.push('sv'); return l.length ? [{ wert: l, aus: 'wbs', dazu: true }] : []; },
    'wbs:steuern': function (k) { var e = (((k.p || {}).gs || {}).abzug || {}).steuern || {}; return jn(e.da) ? [w1(e.da, 'sozialhilfe')] : []; }, 'sozialhilfe:alle:sonst': function (k) { return arten(k, 'sozialhilfe', { vermietung: 'vermietung' }); },
    'kinderzuschlag:ein': function (k) { return arten(k, 'kinderzuschlag', { lohn: 'lohn', selbst: 'selbst', ggeld: 'grundsicherung', sozialhilfe: 'grundsicherung', alg: 'alg', krankengeld: 'krankengeld', rente: 'rente', elterngeld: 'elterngeld', unterhalt: 'unterhalt', uvg: 'vorschuss', vermietung: 'vermietung', mutterschaft: 'staatlich' }); },
    'arbeitslosengeld:leistungen': function (k) { return arten(k, 'arbeitslosengeld', { krankengeldNur: 'krankengeld', mutterschaft: 'mutterschaft', altersrente: 'altersrente' }); },
    'wohngeld:brutto': function (k) { return bruttoZeilen(k, 'wohngeld'); }, 'wbs:brutto': function (k) { return bruttoZeilen(k, 'wbs'); }
  };
  ['heizung', 'warmwasser', 'strom', 'garage', 'service'].forEach(function (x) { RECHNEN['wohngeld:enthalten:' + x] = RECHNEN['wohngeld:enthalten']; }); // fünf Kürzel, eine Frage

  // ---------- Der andere Elternteil desselben Kindes: Name, Geburtsdatum, Staatsangehörigkeit. Nie die Anschrift und keine Angabe, wenn der Wohnort geheim bleiben soll ----------
  var UV = function () { return typeof UvgAntrag !== 'undefined' ? UvgAntrag : node ? require('./uvg-antrag.js') : null; };
  function elternteilVon(p, a, ohne) {
    var l = [], g = (p.kg || {}).anderer || {}, e = ((a.uvg || {}).eltern || {})[(p.uvg || {}).elternteil] || {}; if (ohne !== 'kindergeld' && /^(angaben|verstorben)$/.test(g.lage) && /^(leiblich|adoptiv)$/.test((p.kg || {}).zuMir)) l.push([g, 'kindergeld']);
    // Offen, ob es noch derselbe Mensch ist, oder die Anträge nennen zwei verschiedene: nichts vorschlagen, sonst entstünde eine gemischte Person (Fund 28.12.2026)
    var U = UV(), id = (p.uvg || {}).elternteil; if (U && id && (U.elternteilOffen(a, id) || (l.length && U.andererMensch(g, e)))) return null;
    if (ohne !== 'unterhaltsvorschuss' && (p.uvg || {}).eigen === 'ja') l.push([e, 'unterhaltsvorschuss']);
    return l.filter(function (x) { return txt(x[0].vor) || txt(x[0].nach); })[0] || null;
  }
  function etFeld(id) { return function (k) { var kind = pp(k.a).filter(function (p) { return (k.x || {}).elternteil && (p.uvg || {}).elternteil === k.x.elternteil; })[0], e = kind && elternteilVon(kind, k.a, 'unterhaltsvorschuss'); return e && txt(e[0][id]) ? [w1(txt(e[0][id]), e[1])] : []; }; }
  ['vor', 'nach', 'geb', 'staat'].forEach(function (id) { RECHNEN['unterhaltsvorschuss:et_' + id] = etFeld(id); });
  RECHNEN['kindergeld:anderer'] = function (k) { var e = k.p && /^(leiblich|adoptiv)$/.test((k.p.kg || {}).zuMir) && elternteilVon(k.p, k.a, 'kindergeld'), o = { lage: 'angaben' }; if (!e || e[0].tot === 'ja') return []; ['vor', 'nach', 'geb', 'staat'].forEach(function (f) { if (txt(e[0][f])) o[f] = txt(e[0][f]); }); return [{ wert: [o], aus: e[1], dazu: true }]; };
  // Anlage UH3 fragt beide Eltern: nur bei einem eigenen Kind der antragstellenden Person ist klar, wer „der andere“ ist
  RECHNEN['anlagen:UH3_e2'] = function (k) { var e = k.p && k.p.beziehung === 'leiblich' && elternteilVon(k.p, k.a, ''), o = {}; if (!e) return []; [['Vor', 'vor'], ['Nach', 'nach'], ['Geb', 'geb']].forEach(function (f) { if (txt(e[0][f[1]])) o[f[0]] = txt(e[0][f[1]]); }); return [{ wert: [o], aus: e[1], dazu: true }]; };
  RECHNEN['anlagen:UH3_e2Stand'] = function (k) { var g = (k.p || {}).kg || {}, v = { angaben: 'bekannt', verstorben: 'verstorben', unbekannt: 'unbekannt' }[(g.anderer || {}).lage]; return v && /^(leiblich|adoptiv)$/.test(g.zuMir) ? [w1(v, 'kindergeld')] : []; };
  RECHNEN['bafoeg:elternteil'] = function (k) { var e = k.p && (k.x || {}).bei === 'e2' && k.p.beziehung === 'leiblich' && elternteilVon(k.p, k.a, ''), o = {}; if (!e) return []; ['vor', 'nach', 'geb', 'staat'].forEach(function (f) { if (txt(e[0][f])) o[f] = txt(e[0][f]); }); return [{ wert: [o], aus: e[1], dazu: true }]; };
  // Vermögen der Person (Asylbewerberleistungen): Beträge aus der Sozialhilfe, dort je Person und Konto-Art gefragt
  RECHNEN['asylbewerberleistungen:vermoegen'] = function (k) { var v = ((k.p || {}).gs || {}).vermoegen || {}, o = {}; [['bargeld', 'bar'], ['giro', 'giro']].forEach(function (x) { var e = v[x[0]] || {}; if (e.da === 'ja' && A().betrag(e.betrag)) o[x[1]] = A().betrag(e.betrag); }); if ((v.kfz || {}).da) o.auto = v.kfz.da; return Object.keys(o).length ? [{ wert: [o], aus: 'sozialhilfe', dazu: true }] : []; };
  RECHNEN['elterngeld:behinderung'] = function (k) { var i = (k.a.eg || {}).kind, p = pp(k.a).filter(function (x, n) { return x.id === i || String(n) === String(i); })[0]; return p && p.rolle === 'kind' && ((p.gs || {}).behindert === 'ja' || (p.wbs || {}).schwerbehindert === 'ja') ? [w1('ja', (p.gs || {}).behindert === 'ja' ? 'sozialhilfe' : 'wbs')] : []; };

  function gross(k) { return pp(k.a).filter(function (p, i) { var x = A().alter(p.geb, k.tag); return !i || (hier(p) && (p.rolle !== 'kind' || (x !== null && x >= 18))); }); }
  function wer(k, ist) { var l = [], aus = 'sozialhilfe'; pp(k.a).forEach(function (p, i) { if (hier(p) && !personUnklar(k.a, i) && ist(p, i) === 'ja') { l.push(String(i)); if (!p.gs) aus = 'ausweis'; } }); return l.length ? [{ wert: l, aus: aus, dazu: true }] : []; }
  function grad(k, i) { var p = pp(k.a)[i] || {}, l = [(p.gs || {}).pflegegrad, (p.wbs || {}).pflege === 'ja' ? p.wbs.pflegegrad : '', (((p.sb || {}).pflege) || {}).stand === 'bewilligt' ? p.sb.pflege.grad : (((p.sb || {}).pflege) || {}).stand === 'laeuft' ? 'beantragt' : ''].filter(Boolean).filter(function (v, n, x) { return x.indexOf(v) === n; }); return personUnklar(k.a, i) || l.length !== 1 ? '' : l[0]; } // zwei verschiedene Angaben: keine nehmen
  function wohnBuendel(k) { var a = k.a, l = pp(a).some(function (p, i) { return hier(p) && (/^[1-5]$/.test(grad(k, i)) || (p.gs || {}).ausweis === 'ja' || (p.wbs || {}).schwerbehindert === 'ja'); }) ? ['behinderungPflege'] : []; if ((a.wbs || {}).betreuungBB === 'ja') l.push('betreuungskosten'); if ((a.wbs || {}).werbungBB === 'ja') l.push('werbungskosten'); return l.length ? [{ wert: l, aus: (a.wbs || {}).stand ? 'wbs' : 'sozialhilfe', dazu: true }] : []; }
  function schwanger(a) { return pp(a).filter(hier).map(function (p) { return (p.gs || {}).schwanger === 'ja' ? { p: p, aus: 'sozialhilfe' } : (p.jn || {}).schwanger === 'ja' ? { p: p, aus: '*' } : null; }).filter(Boolean); }
  // Ein Geburtstermin zählt nur, wenn klar ist, zu wem er gehört: höchstens eine schwangere Person
  function termin(k, ziel) {
    var a = k.a, l = [], s = schwanger(a), dazu = function (v, aus) { v = datum(v); if (v && aus !== ziel) l.push(w1(v, aus)); }; if (s.length > 1) return ziel === 'sozialhilfe' ? [] : [];
    pp(a).forEach(function (p) { if (hier(p) && (p.gs || {}).schwanger === 'ja') dazu(p.gs.entbindung, 'sozialhilfe'); }); if ((a.wbs || {}).schwanger === 'ja') dazu(a.wbs.entbindung, 'wbs'); if ((a.kiz || {}).schwanger === 'ja') dazu(a.kiz.entbindung, 'kinderzuschlag'); return l;
  }
  function allein(a) { return ((pp(a)[0] || {}).jn || {}).alleinerziehend === 'ja' && !pp(a).some(function (p) { return p.rolle === 'partner'; }); }
  function vermoegen(k) { var v = k.a.vermoegen || {}, ids = ['bargeld', 'konto', 'sparen', 'wertpapiere', 'bausparen', 'altersvorsorge', 'versicherung', 'sonstigesVermoegen', 'auto', 'weitereImmobilie', 'grundstueck', 'eigenheim']; if (ids.some(function (x) { return v[x] === 'ja'; })) return [w1('ja', '*')]; if (ids.every(function (x) { return v[x] === 'nein'; })) return [w1('nein', '*')]; return pp(k.a).some(function (p) { var g = (p.gs || {}).vermoegen || {}; return hier(p) && Object.keys(g).some(function (x) { return (g[x] || {}).da === 'ja'; }); }) ? [w1('ja', 'sozialhilfe')] : []; }
  function eigentum(k) { var v = k.a.vermoegen || {}; if (v.eigenheim === 'nein' && v.weitereImmobilie === 'nein') return [w1('nein', '*')]; return pp(k.a).length === 1 && (v.eigenheim === 'ja' || v.weitereImmobilie === 'ja') ? [w1('ja', '*')] : ((((pp(k.a)[0] || {}).gs || {}).vermoegen || {}).haus || {}).da === 'ja' ? [w1('ja', 'sozialhilfe')] : []; } // zu zweit gehört es vielleicht der anderen Person
  // Anlage VM meint alle zusammen: Nur wer allein lebt, ist sicher gemeint
  function besitz(k, o) { var v = k.a.vermoegen || {}, l = []; if (pp(k.a).filter(hier).length !== 1) return []; Object.keys(o).forEach(function (x) { if (v[x] === 'ja' && l.indexOf(o[x]) < 0) l.push(o[x]); }); return l.length ? [{ wert: l, aus: '*', dazu: true }] : []; }
  function hatGeld(p, art) { return (((p.gs || {}).geld || {})[art] || {}).da === 'ja'; }
  function hatEin(p, art) { return Array.isArray(p.einnahmen) && p.einnahmen.indexOf(art) >= 0; }
  // Steht bei einer erwachsenen Person im Haushalt schon „bekomme ich“? Ob das Kind mitzählt, bestätigt die Person
  function bewilligt(k, ein, geld) { var l = gross(k), g = { wohngeld: 'wohngeld', kinderzuschlag: 'kinderzuschlag' }[geld] || geld; if (ein && l.some(function (p) { return hatEin(p, ein); })) return [w1('bewilligt', '*')]; return g && l.some(function (p) { return hatGeld(p, g); }) ? [w1('bewilligt', 'sozialhilfe')] : []; }
  function sozial(k, art) { var l = ((k.p || {}).uvg || {}).sozial; return !Array.isArray(l) || !l.length ? [] : l.indexOf(art) >= 0 ? [w1('bewilligt', 'unterhaltsvorschuss')] : []; }
  // { wert: ich | partner | haushalt | andere | nein, aus }; zwei verschiedene Angaben → null, dann fragt SoLo ohne Vorschlag
  function kindergeld(k, ziel) {
    var p = k.p, l = [], a = k.a, dazu = function (v, aus) { if (v && aus !== ziel) l.push(w1(v, aus)); }; if (!p || !k.i || personUnklar(a, k.i)) return null; var paar = pp(a).some(function (x) { return x.rolle === 'partner'; });
    dazu({ beziehe: 'ich', andere: 'andere' }[(p.kg || {}).status], 'kindergeld'); if (!(a.kiz || {}).steller) dazu({ ich: 'ich', partner: 'partner' }[(p.kiz || {}).kgAn], 'kinderzuschlag'); dazu((p.uvg || {}).kindergeld === 'nein' ? 'nein' : { mir: 'ich', anderer: 'andere', person: 'andere' }[(p.uvg || {}).kgAn], 'unterhaltsvorschuss');
    dazu({ ja: paar ? 'haushalt' : 'ich', aussen: 'andere', nein: 'nein' }[p.kindergeld], '*'); if (ziel === 'kindergeld') l = l.filter(function (x) { return x.wert !== 'haushalt'; });
    return !l.length || l.some(function (x) { return x.wert !== l[0].wert; }) ? null : l[0];
  }
  function ankreuzbar(w, o) { return o[w.wert] ? [w1(o[w.wert], w.aus)] : []; }
  // Arten von Einnahmen einer Person, gesammelt aus allen Anträgen: { Art: Antrag }
  var AUS_AKTE = { Kindergeld: 'kindergeld', Kinderzuschlag: 'kiz', Wohngeld: 'wohngeld', Arbeitslosengeld: 'alg', Krankengeld: 'krankengeld', Elterngeld: 'elterngeld', Unterhalt: 'unterhalt', Unterhaltsvorschuss: 'uvg', Renten: 'rente', Vermietung: 'vermietung', Sozialhilfe: 'sozialhilfe' };
  var AUS_GS = { kindergeld: 'kindergeld', kinderzuschlag: 'kiz', wohngeld: 'wohngeld', elterngeld: 'elterngeld', mutterschaft: 'mutterschaft', unterhalt: 'unterhalt', uvg: 'uvg', emrente: 'rente', altersrente: 'altersrente', witwenrente: 'rente', betriebsrente: 'rente', unfallrente: 'rente', auslandsrente: 'rente', sonstrente: 'rente', privatrente: 'rente', landwirt: 'rente', ggeld: 'ggeld', lohn: 'lohn', gewerbe: 'selbst', vermietung: 'vermietung' };
  var AUS_BRUTTO = { Lohn: 'lohn', 'Ausbildungsvergütung': 'lohn', Rente: 'rente', Arbeitslosengeld: 'alg', Grundsicherungsgeld: 'ggeld', Sozialhilfe: 'sozialhilfe', Krankengeld: 'krankengeld', Elterngeld: 'elterngeld', Mutterschaftsgeld: 'mutterschaft', Unterhalt: 'unterhalt', Unterhaltsvorschuss: 'uvg', 'Selbständige Arbeit': 'selbst', Vermietung: 'vermietung' };
  var AUS_KIZ = { lohn: 'lohn', selbst: 'selbst', alg: 'alg', rente: 'rente', elterngeld: 'elterngeld', unterhalt: 'unterhalt', vorschuss: 'uvg', vermietung: 'vermietung' };
  function gesammelt(k, ziel) {
    var p = k.p || {}, o = {}, dazu = function (art, aus) { if (art && aus !== ziel && !(ziel === 'wbs' && aus === 'wohngeld') && !(ziel === 'wohngeld' && aus === 'wbs') && !o[art]) o[art] = aus; };
    if (Array.isArray(p.einnahmen)) p.einnahmen.forEach(function (x) { dazu(AUS_AKTE[x], '*'); if (x === 'Krankengeld') dazu('krankengeldNur', '*'); }); if (p.arbeit === 'ja') dazu('lohn', '*'); if ((p.jn || {}).selbstJetzt === 'ja') dazu('selbst', '*'); if ((p.jn || {}).ehrenamt === 'ja') dazu('ehrenamt', '*');
    Object.keys(AUS_GS).forEach(function (x) { if (!hatGeld(p, x)) return; dazu(AUS_GS[x], 'sozialhilfe'); if (x === 'altersrente') dazu('rente', 'sozialhilfe'); }); (Array.isArray(p.brutto) ? p.brutto : []).forEach(function (x) { dazu(AUS_BRUTTO[x.art], 'wohngeld'); if (x.art === 'Krankengeld') dazu('krankengeldNur', 'wohngeld'); });
    ((p.kiz || {}).ein || []).forEach(function (x) { dazu(AUS_KIZ[x], 'kinderzuschlag'); }); return o;
  }
  function arten(k, ziel, o) { if (k.i == null || personUnklar(k.a, k.i)) return []; var da = gesammelt(k, ziel), l = [], aus = ''; Object.keys(o).forEach(function (x) { if (da[x] && l.indexOf(o[x]) < 0) { l.push(o[x]); aus = aus || da[x]; } }); return l.length ? [{ wert: l, aus: aus, dazu: true }] : []; }
  // Einnahmen als Zeilen: nur die Art, der Bruttobetrag bleibt offen (Zahlbetrag nie als Brutto)
  function bruttoZeilen(k, ziel) {
    if (k.i == null || personUnklar(k.a, k.i)) return []; var da = gesammelt(k, ziel), o = { lohn: 'Lohn', rente: 'Rente', alg: 'Arbeitslosengeld', krankengeld: 'Krankengeld', elterngeld: 'Elterngeld', mutterschaft: 'Mutterschaftsgeld', unterhalt: 'Unterhalt', uvg: 'Unterhaltsvorschuss', selbst: 'Selbständige Arbeit', vermietung: 'Vermietung' }, l = [], aus = '', alt = false;
    if (ziel === 'wbs') { o.ggeld = 'Grundsicherungsgeld'; o.sozialhilfe = 'Sozialhilfe'; } Object.keys(o).forEach(function (x) { if (da[x]) { var b = checkBrutto(k, o[x]); l.push(b ? { art: o[x], betrag: b, turnus: 'monat' } : { art: o[x] }); if (b && A().quelleMonat(k.a, k.i ? 'ek2' : 'ek1') !== String(k.tag || '').slice(0, 7)) alt = true; aus = aus || (b ? 'check' : da[x]); } }); return l.length ? [Object.assign({ wert: l, aus: aus, dazu: true }, alt ? { teile: FRUEHER } : {})] : []; // Lohn kann sich ändern: ab dem nächsten Monat steht dabei, dass er älter ist (gefragt wird immer: „Stimmt das noch?“)
  }

  // Vorschläge zu einer offenen Frage: [{ wert, aus: Name des Antrags, teile: 'mit Heizung' | '', dazu: true = nur ein Teil der Antwort }], jede verschiedene Antwort einmal. k wie in den Fragen-Tabellen (a, p, i, x, tag, land, form)
  // ---------- Besitz mit Betrag: Jobcenter (Anlage VM, a.besitz und a.autos) und Sozialhilfe (p.gs.vermoegen je Person) ----------
  // Sozialhilfe → [Art beim Jobcenter, Bezeichnung]. Häuser, Lebens- und Sterbeversicherungen teilt das Jobcenter anders ein: nie zuordnen
  var ALSBESITZ = { bargeld: ['bargeld', ''], giro: ['konto', 'Girokonto'], onlinekonto: ['konto', 'Online-Konto'], verwahr: ['konto', 'Konto im Heim'], spar: ['sparen', 'Sparkonto'], sparvertrag: ['sparen', 'Sparvertrag'], bauspar: ['bausparen', 'Bausparvertrag'], wertpapier: ['wertpapiere', 'Wertpapiere'], kfz: ['auto', ''], privatvorsorge: ['altersvorsorge', ''], vermSonst: ['sonstigesVermoegen', ''] };
  var EINZELN = { bargeld: 1, onlinekonto: 1 }; // fragt dort nicht nach der Anzahl
  function inBG(k) { return pp(k.a).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.p.id && A().blatt(x.p, x.i, k.tag) && !personUnklar(k.a, x.i); }); }
  function gsVerm(p, x) { return (((p.gs || {}).vermoegen || {})[x]) || {}; }
  function besitzArten(k) { var l = []; inBG(k).forEach(function (y) { Object.keys(ALSBESITZ).forEach(function (x) { if (gsVerm(y.p, x).da === 'ja' && l.indexOf(ALSBESITZ[x][0]) < 0) l.push(ALSBESITZ[x][0]); }); }); return l.length ? [{ wert: l, aus: 'sozialhilfe', dazu: true }] : []; }
  // Eine Zeile je Konto: Steht dort nur eine Summe für mehrere Konten, gibt es keinen Vorschlag, auch nicht für den Rest (sonst fehlte im Antrag etwas, das wie vollständig aussieht)
  function besitzAus(k, art) {
    var l = [], unklar = false; inBG(k).forEach(function (y) { Object.keys(ALSBESITZ).forEach(function (x) {
      var e = gsVerm(y.p, x); if (ALSBESITZ[x][0] !== art || e.da !== 'ja') return; var b = A().betrag(e.betrag); if (!b || (!EINZELN[x] && txt(e.anzahl) !== '1')) { unklar = true; return; }
      l.push(art === 'auto' ? { wem: txt(txt(y.p.vor) + ' ' + txt(y.p.nach)), wert: b } : ALSBESITZ[x][1] ? { wem: y.p.id, fuer: A().wer(y.p), art: ALSBESITZ[x][1], wert: b } : { wem: y.p.id, fuer: A().wer(y.p), wert: b });
    }); }); if (unklar || !l.length) return [];
    // Wer in der Sozialhilfe dazu noch nichts gesagt hat, fehlt im Vorschlag: dazusagen, sonst sieht die Liste vollständig aus
    var o = w1(l, 'sozialhilfe'); o.fehlt = inBG(k).filter(function (y) { return !Object.keys(ALSBESITZ).some(function (x) { return ALSBESITZ[x][0] === art && /^(ja|nein)$/.test(gsVerm(y.p, x).da || ''); }); }).map(function (y) { return txt(y.p.vor) || txt(y.p.nach); }).filter(Boolean).join(', '); return [o];
  }
  ['konto', 'bargeld', 'sparen', 'auto', 'altersvorsorge', 'versicherung', 'bausparen', 'wertpapiere', 'eigenheim', 'weitereImmobilie', 'grundstueck', 'schenkung10Jahre', 'sonstigesVermoegen', 'selbstImHaushalt'].forEach(function (x) { RECHNEN['*:' + x] = besitzArten; }); // eine Ankreuzfrage für alle Arten
  ['bargeld', 'konto', 'sparen', 'wertpapiere', 'bausparen'].forEach(function (x) { RECHNEN['*:besitz:' + x] = function (k) { return besitzAus(k, x); }; }); RECHNEN['*:autos'] = function (k) { return besitzAus(k, 'auto'); };
  // Umgekehrt je Person: Summe aller Zeilen dieser Person, nur wenn jede vollständig ist und zu genau dieser Art gehört
  function zeilenVon(k, art) {
    var a = k.a, p = k.p; if (!p || !p.id || personUnklar(a, k.i) || (a.vermoegen || {})[art] !== 'ja') return []; if (art !== 'auto') return A().besitzZeilen(a, art, k.tag).filter(function (z) { return z.p === p; });
    var gl = function (v) { return txt(v).toLowerCase(); }; return (a.autos || []).filter(function (z) { return gl(z.wem) === gl(txt(p.vor) + ' ' + txt(p.nach)); }).map(function (z) { return { art: '', wert: A().betrag(z.wert) }; });
  }
  function summe(k, art, x, mitZahl) {
    var l = zeilenVon(k, art), nur = { giro: /giro/i, spar: /sparkonto|sparbuch|tagesgeld/i }[x]; if (!l.length || l.some(function (z) { return !z.wert || z.wert.charAt(0) === '-' || (nur && !nur.test(z.art)); })) return [];
    var o = { da: 'ja', betrag: euro(l.reduce(function (s, z) { return s + cent(z.wert); }, 0)) }; if (mitZahl) o.anzahl = String(l.length); return [w1([o], '*', l.length > 1 ? RECH : '')];
  }
  [['bargeld', 'bargeld'], ['konto', 'giro', 1], ['sparen', 'spar', 1], ['bausparen', 'bauspar', 1], ['wertpapiere', 'wertpapier', 1], ['auto', 'kfz', 1]].forEach(function (x) { RECHNEN['sozialhilfe:verm:' + x[1]] = function (k) { return summe(k, x[0], x[1], !!x[2]); }; });
  // Arten, die bei dieser Person schon mit Namen stehen (auch bei mehreren im Haushalt)
  function besitzVon(k, o, l0) { var l = l0.length ? l0[0].wert.slice() : []; Object.keys(o).forEach(function (art) { if (l.indexOf(o[art]) < 0 && zeilenVon(k, art).some(function (z) { return art !== 'konto' || /giro/i.test(z.art); })) l.push(o[art]); }); return l.length ? [{ wert: l, aus: '*', dazu: true }] : []; }
  var konten0 = RECHNEN['sozialhilfe:alle:konten'], besitz0 = RECHNEN['sozialhilfe:alle:besitz'];
  RECHNEN['sozialhilfe:alle:konten'] = function (k) { return besitzVon(k, { bargeld: 'bargeld', konto: 'giro', sparen: 'spar', bausparen: 'bauspar', wertpapiere: 'wertpapier' }, konten0(k)); }; RECHNEN['sozialhilfe:alle:besitz'] = function (k) { return besitzVon(k, { auto: 'kfz' }, besitz0(k)); };
  // ---------- Weg zur Arbeit und Versicherungen: Jobcenter (Anlage EK), Kinderzuschlag, Sozialhilfe ----------
  function kizAus(k) { var l = ((k.p || {}).kiz || {}).aus; return Array.isArray(l) && k.i != null && !personUnklar(k.a, k.i) ? l : []; }
  function weg(k) { return k.p && k.p.arbeit === 'ja' && (k.p.jn || {}).fahrtkosten === 'ja' ? A().fahrt(k.p) : { wie: [] }; }
  RECHNEN['*:fahrtKm'] = function (k) { return kizAus(k).indexOf('kfz') >= 0 ? [w1(txt(k.p.kiz.km), 'kinderzuschlag')] : []; }; RECHNEN['*:fahrtTage'] = function (k) { return kizAus(k).indexOf('kfz') >= 0 ? [w1(txt(k.p.kiz.tage), 'kinderzuschlag')] : []; };
  RECHNEN['*:fahrtWie'] = function (k) { var l = kizAus(k), o = []; if (l.indexOf('kfz') >= 0) o.push('kfz'); if (l.indexOf('bahn') >= 0) o.push('oeffis'); return o.length ? [w1(o, 'kinderzuschlag')] : []; };
  RECHNEN['kinderzuschlag:km'] = function (k) { var f = weg(k); return f.wie.join() === 'kfz' && f.km ? [w1(f.km, '*')] : []; }; RECHNEN['kinderzuschlag:tage'] = function (k) { var f = weg(k); return f.wie.join() === 'kfz' && f.tage ? [w1(f.tage, '*')] : []; };
  RECHNEN['kinderzuschlag:aus'] = function (k) { var f = weg(k), v = k.p ? A().versichert(k.p) : [], l = []; if (f.wie.indexOf('kfz') >= 0) l.push('kfz'); if (f.wie.indexOf('oeffis') >= 0) l.push('bahn'); if (v.indexOf('kfz') >= 0) l.push('kfzVersicherung'); if (v.indexOf('altersvorsorge') >= 0) l.push('altersvorsorge'); return l.length ? [{ wert: l, aus: '*', dazu: true }] : []; };
  RECHNEN['*:versicherungen'] = function (k) { var l = kizAus(k), o = [], aus = [], ab = ((k.p || {}).gs || {}).abzug || {}; if (l.indexOf('kfzVersicherung') >= 0) o.push('kfz'); if (l.indexOf('altersvorsorge') >= 0) o.push('altersvorsorge'); if (o.length) aus.push({ wert: o, aus: 'kinderzuschlag', dazu: true }); if ((ab.kfz || {}).da === 'ja' && o.indexOf('kfz') < 0) aus.push({ wert: ['kfz'], aus: 'sozialhilfe', dazu: true }); return aus; };
  RECHNEN['sozialhilfe:alle:versicherung'] = function (k) { var v = k.p ? A().versichert(k.p) : [], l = ['kfz', 'altersvorsorge'].filter(function (x) { return v.indexOf(x) >= 0; }); return l.length ? [{ wert: l, aus: '*', dazu: true }] : []; };
  // ---------- Aus dem Check und aus dem eingelesenen Bescheid (David 27.12.2026: einmal eingeben; Richtigkeit vor Bequemlichkeit) ----------
  // Beides gibt src/antragsweg-app.js beim Öffnen mit (quellen) und nimmt es beim Schließen zurück: nie aus einem anderen Vorgang. Immer ein Knopf (nur die Postleitzahl steht sichtbar im leeren Feld), nur wenn kein Antrag etwas weiß.
  // Check: Miete „mit Nebenkosten und Heizung“ und Heizkosten, nur für dieselbe Postleitzahl, zur Miete und ohne Mitbewohner; Brutto nur bei Lohn und Rente der richtigen Person, nie das Netto; Pflegegrad nur, wer allein lebt
  var QUELLE = { da: false, check: null, brief: null, antraege: null }; // da: ein Vorgang ist offen. Sonst sähe „nichts bekannt“ aus wie „nichts eingetragen“
  function quellen(q) { QUELLE = { da: !!q, check: (q || {}).check || null, brief: (q || {}).brief || null, antraege: (q || {}).antraege || null }; }
  function quelle() { return QUELLE; } // auch für src/leistungen-bekannt.js: „Meine Anträge“ und Check
  // Jeder Wert aus Check und Bescheid trägt mit, für wen, welche Wohnung und welchen Monat er galt (a.quelleFuer, src/akte.js quelleMerken). Aufruf bei jedem Zeichnen, vor den Fragen
  function zweite(a) { return pp(a).map(function (p) { return p.rolle; }).indexOf('partner'); }
  // Je Angabe ein eigener Eintrag: Ändert sich eine, gelten die anderen nicht mit als neu. '' = im Check oder als Bescheid nicht da
  function werte(a) {
    var s = QUELLE.check, b = QUELLE.brief, o = {}, z = zweite(a), ek = function (n) { return leer(s['ek' + n + 'Brutto']) ? '' : [s['ek' + n + 'Art'], s['ek' + n + 'Brutto']]; }; if (!QUELLE.da) return o; o.brief = [0, b ? [b.name, b.bg, b.ende] : '']; if (!s) return o;
    o.miete = [0, s.miete]; o.heiz = [0, s.heizkosten]; o.plz = [0, A().plz(s.plz)]; o.pflegegrad = [0, s.pflegegrad]; o.ek1 = [0, ek(1)]; if (s.adults === 2) o.ek2 = [z, ek(2)]; return o;
  }
  function merken(a, tag) { if (!QUELLE.da || !pp(a).length) return; A().quelleMerken(a, werte(a), tag, PS().unklar(a)); }
  // Notschalter für A): false = SoLo bietet keine Beträge und Werte aus Check und Bescheid mehr an. Die Hinweise „Im Check steht …“ (src/akte.js faktenOffen) hängen nicht daran und bleiben immer
  var SCHALTER = { ausCheck: true };
  function gilt(k, n, i) { if (!SCHALTER.ausCheck) return false; var w = werte(k.a)[n]; return !!w && w[0] === i && !personUnklar(k.a, i) && A().quelleGilt(k.a, n, i, w[1]); }
  function checkCent(v) { return typeof v === 'number' ? (v > 0 ? Math.round(v * 100) : null) : cent(v) || null; }
  function checkWohnung(k) {
    var s = QUELLE.check, ich = pp(k.a)[0] || {}; if (!s || !gilt(k, 'miete', 0) || (ich.jn || {}).keinWohnsitz === 'ja' || s.wohnart || (s.hhAndere && s.hhAndere !== 'nein') || !A().plz(s.plz) || A().plz(ich.plz) !== A().plz(s.plz) || (k.a.wohnen && k.a.wohnen !== 'miete')) return null;
    var warm = checkCent(s.miete), heiz = gilt(k, 'heiz', 0) ? checkCent(s.heizkosten) : null; return warm ? { warm: warm, heiz: heiz && heiz < warm ? heiz : null } : null;
  }
  function checkBrutto(k, art) {
    var s = QUELLE.check, p = k.p || {}, n = k.i === 0 ? '1' : p.rolle === 'partner' && s && s.adults === 2 ? '2' : ''; if (!s || !n || !gilt(k, 'ek' + n, k.i) || s['ek' + n + 'Art'] !== { Lohn: 'lohn', Rente: 'rente' }[art]) return ''; var c = checkCent(s['ek' + n + 'Brutto']); return c ? euro(c) : '';
  }
  var AUS_CHECK = {
    // Postleitzahl: steht im leeren Feld und gilt erst mit „Weiter“; nur für dich, nie ohne feste Wohnung oder im Ausland. Wer sie leert, sieht sie nicht wieder
    '*:plz': function (k) { var s = QUELLE.check, ich = pp(k.a)[0] || {}, v = s && !k.i && gilt(k, 'plz', 0) && (ich.jn || {}).keinWohnsitz !== 'ja' && !txt(ich.wohnland) ? A().plz(s.plz) : ''; return v ? [Object.assign(w1(v, 'check'), { feld: true })] : []; },
    'wohngeld:gesamtmiete': function (k) { var w = wohnZiel('wohngeld', k.a) ? checkWohnung(k) : null; if (!w) return []; var an = heizungAn(k.a), l = []; if (an !== 'versorger') l.push(w1(euro(w.warm), 'check', MITH)); if (w.heiz && an !== 'vermieter') l.push(w1(euro(w.warm - w.heiz), 'check', OHNER)); return l; },
    'wbs:warmmiete': function (k) { var w = wohnZiel('wbs', k.a) ? checkWohnung(k) : null; return w ? [w1(euro(w.warm), 'check', MITH)] : []; },
    '*:pauschalmiete': function (k) { var w = checkWohnung(k); return w ? [w1(euro(w.warm), 'check', MITH)] : []; }, '*:heizkosten': function (k) { var w = checkWohnung(k); return w && w.heiz ? [w1(euro(w.heiz), 'check', 'im Monat')] : []; }
  };
  ['ausweis:pflege', 'sozialhilfe:pflegegrad', 'landespflegegeld:pflegegrad', 'wbs:pflegegrad', 'pflegegrad:pflegegrad'].forEach(function (o) {
    AUS_CHECK[o] = function (k) { var s = QUELLE.check, t = o.split(':'); if (!s || k.i !== 0 || pp(k.a).length !== 1 || s.adults !== 1 || s.kids || s.young || !gilt(k, 'pflegegrad', 0) || !/^[1-5]$/.test(String(s.pflegegrad))) return []; var z = FAKTEN.filter(function (f) { return f.id === 'pflegegrad'; })[0].orte.filter(function (y) { return y[0] === t[0] && y[1] === t[1]; })[0], v = z[3] ? z[3](String(s.pflegegrad), k) : String(s.pflegegrad); return leer(v) ? [] : [w1(v, 'check')]; };
  });
  // Im Check steht ein Pflegegrad: Die Karte heißt dort „Pflegegeld und Entlastungsbetrag“, es geht also um die Leistung, nie von selbst um eine Höherstufung
  AUS_CHECK['pflegegrad:art'] = function (k) { return AUS_CHECK['pflegegrad:pflegegrad'](k).length ? [w1('leistung', 'check')] : []; };
  // Bescheid vom Jobcenter: Nummer und Ende. Ob er sicher zu dieser Person gehört, prüft briefJobcenter(); hier zählt nur noch, dass auf der Karte dieselbe Person steht
  function ausBrief(k, antrag, id) { var b = QUELLE.brief; if (!b || antrag !== 'weiterbewilligung' || !gilt(k, 'brief', 0) || !namenGleich(b.name, pp(k.a)[0])) return []; return id === 'bgNr' && b.bg && !txt(k.a.bgNr) ? [Object.assign(w1(b.bg, 'brief'), { knopf: true })] : id === 'ende' && b.ende ? [Object.assign(w1(b.ende, 'brief'), { knopf: true })] : []; }
  function namenGleich(n, p) { var t = function (v) { return txt(v).toLowerCase().split(/[\s,]+/).filter(Boolean).sort().join(' '); }; return !!p && !!txt(p.vor) && !!txt(p.nach) && t(n) === t(p.vor + ' ' + p.nach); }
  // o = gespeicherte Bescheid-Prüfung des Vorgangs (erweiterungen/vorschau.js pruefStand). Nur ein Bewilligungsbescheid, der nicht als fremd oder gemischt gilt, dessen Werte die Person bestätigt hat, mit genau einer Nummer und dem Namen dieser Person; Ende nur, solange es nicht vorbei ist
  function briefJobcenter(o, tag) {
    var t = (o || {}).bs, st = (t || {}).st || {}, f = (t || {}).f || {}, n = (o || {}).n || {}, w = function (id) { return Array.isArray(f[id]) ? f[id] : []; }, bis = /^(\d{4})-(\d{2})-\d{2}$/.exec((((st.bz || {}).zeit) || {}).bis || ''), name = txt(w('bs-name')[0]);
    if (!t || t.art || st.fremd || st.gem || (t.u || []).length || !name || !txt(w('bs-jc')[0]) || Object.keys(f).some(function (id) { return w(id)[2] === 1; })) return null; if (!bis || bis[0] < String(tag)) return null;
    var teile = function (v) { return txt(v).toLowerCase().split(/[\s,]+/).filter(Boolean).sort().join(' '); }; if ((n.eigen || []).some(function (x) { return teile(x) !== teile(name); }) || (((n.nr || {}).bs) || []).length > 1) return null;
    var bg = w('bs-bg'); return { name: name, bg: bg[1] && bg[1].ausBrief ? txt(bg[0]) : '', ende: bis[2] + '.' + bis[1] };
  }
  // „Wie bei dir“: Staatsangehörigkeit, Geburtsland und Krankenkasse der anderen im Haushalt. Nur ein Knopf mit deinem Namen, nie vorausgefüllt: Es kann anders sein
  function wieIch(k, id) { var ich = pp(k.a)[0] || {}, v = txt(ich[id]); return /^(staat|geburtsland|kasse)$/.test(id) && k.i > 0 && k.p && v && txt(ich.vor) && !personUnklar(k.a, 0) && !personUnklar(k.a, k.i) ? [{ wert: v, aus: txt(ich.vor), teile: '', dazu: false, knopf: true, fehlt: '' }] : []; }
  function vorschlaege(k, antrag, id) {
    var l = [], da = {}, ohne = function (v) { return JSON.stringify(v); }; try { l = ausFakten(k, antrag, id).concat(RECHNEN[antrag + ':' + id] ? RECHNEN[antrag + ':' + id](k) : []); if (!l.length && LB()) l = LB().vorschlag(k, antrag, id); if (!l.length) l = AUS_CHECK[antrag + ':' + id] ? AUS_CHECK[antrag + ':' + id](k) : ausBrief(k, antrag, id); if (antrag === 'ausweis' && id === 'pflege') l.forEach(seitDazu); } catch (_) { return []; }
    // Das Datum gehört zu genau diesem Pflegegrad: nur aus demselben Antrag, der Ausweis fragt Monat und Jahr
    function seitDazu(v) { var d = v.aus === 'landespflegegeld' ? A().datum(lies(k, 'landespflegegeld', 'seit', k.i)) : ''; if (d) v.wert = [Object.assign({}, v.wert[0], { ab: d.slice(3) })]; }
    return l.filter(function (v) { if (leer(v.wert)) return false; var s = ohne(v.wert); if (da[s]) return false; return (da[s] = true); }).map(function (v) { return { wert: JSON.parse(JSON.stringify(v.wert)), aus: woher(k, antrag, v.aus, v.id), teile: v.teile || '', dazu: v.dazu === true, knopf: v.knopf === true || (v.aus === 'check' && !v.feld), fehlt: v.fehlt || '' }; });
  }
  // Frage auf dem Bildschirm → Ort hier. T = Fragen-Tabelle, x = Eintrag aus fehlende(), frei = Schlüssel der freiwilligen Frage. Gemeinsame Fragen und alles in der Akte selbst (Jobcenter) heißen '*'
  function fuerFrage(T, x, k, frei) {
    var antrag = T.antrag, id = x.id, G = TAB['*'](), i = k.i; if (frei && /^f:/.test(frei)) id = frei.slice(2); else if (antrag === 'unterhaltsvorschuss' && x.bereich === 'ich') id = 'm_' + id; else if (antrag === 'unterhaltsvorschuss' && x.bereich === 'elternteil') id = 'et_' + id;
    if (antrag === 'unterhaltsvorschuss' && x.bereich === 'ich') i = 0; if (antrag === 'elterngeld' && x.wer) { i = G.index({ a: k.a, x: x, i: null }); if (i < 0) return []; }
    if (!((T.fragen || {})[x.id]) || (/^(weiterbewilligung|anlagen)$/.test(antrag) && (bekannteFragen()['*:' + id]))) { if (antrag === 'weiterbewilligung') { var br = ausBrief(k, antrag, id); if (br.length && !vorschlaege(k, '*', id).length) return vorschlaege(k, antrag, id); } antrag = '*'; } var k2 = Object.assign({}, k, { i: i, p: i == null ? k.p : pp(k.a)[i] }), l = vorschlaege(k2, antrag, id); return l.length || antrag !== '*' ? l : wieIch(k2, id);
  }
  // ---------- „Kommt nicht wieder“ und „Dort steht etwas anderes“ ----------
  // a.vorschlagWeg[Schlüssel] = Prüfzahl des Vorschlags, den die Person geleert oder verworfen hat (nie der Wert). Ändert sich die Angabe im anderen Antrag, gilt er nicht mehr
  function zahl(l) { var s = JSON.stringify((l || []).map(function (y) { return y.wert; })), h = 5381; for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function merkeWeg(a, key, l) { if (l && l.length) (a.vorschlagWeg = a.vorschlagWeg || {})[key] = zahl(l); }
  function istWeg(a, key, l) { return !!(l && l.length) && (a.vorschlagWeg || {})[key] === zahl(l); }
  function gleichWert(x, y) { var c = cent(x), d = cent(y); return c !== null && d !== null ? c === d : txt(x).toLowerCase() === txt(y).toLowerCase(); }
  // Eigene Angabe da, aber in einem anderen Antrag steht (inzwischen) etwas anderes: nur zeigen, nie ändern
  function anders(a, key, hier, l) { l = l.filter(function (y) { return !y.knopf; }); /* Check gegen Antrag: src/akte-check-app.js fragt */ return leer(hier) || Array.isArray(hier) || !l.length || istWeg(a, key, l) || l.some(function (y) { return gleichWert(y.wert, hier); }) ? [] : l; }
  // Alle Mietbeträge eines Antrags mit abweichender Angabe anderswo: [{ id, antrag, name, key, hier, l }]
  var MIETE = { 'wohngeld:gesamtmiete': 'Miete', 'wbs:kaltmiete': 'Miete ohne Nebenkosten', 'wbs:warmmiete': 'Miete mit allen Kosten', 'wbs:mieteBW': 'Miete', '*:grundmiete': 'Grundmiete', '*:nebenkosten': 'Nebenkosten', '*:heizkosten': 'Heizkosten', '*:pauschalmiete': 'Miete mit allen Kosten' };
  function mieteAnders(k, antrag) {
    var orte = [antrag].concat(/^(weiterbewilligung|sozialhilfe|kinderzuschlag)$/.test(antrag) ? ['*'] : []), a = k.a, kk = Object.assign({}, k, { i: null, p: null, x: {} });
    return Object.keys(MIETE).map(function (o) {
      var q = o.split(':'), id = q[1]; if (orte.indexOf(q[0]) < 0) return null; if (q[0] === '*' && (!WOHNT['*'](a) || a.wohnen !== 'miete' || (id === 'pauschalmiete') !== (a.pauschal === 'ja'))) return null; if (q[0] !== '*' && !wohnZiel(q[0], a)) return null;
      var hier = q[0] === '*' ? txt(a[id]) : lies(k, q[0], id, null, {}), key = q[0] + ':' + id + ':', l = anders(a, key, hier, vorschlaege(kk, q[0], id)); return l.length ? { id: id, antrag: q[0], name: MIETE[o], key: key, hier: hier, l: l } : null;
    }).filter(Boolean);
  }
  // Für den Test „keine Tatsache zweimal gefragt“: alle Fragen, die hier einen Ort haben
  function bekannteFragen() { var o = {}; FAKTEN.forEach(function (f) { f.orte.forEach(function (q) { o[q[0] + ':' + q[1]] = f.id; }); }); Object.keys(RECHNEN).forEach(function (x) { if (!o[x]) o[x] = 'rechnen'; }); return o; }
  return { woher: woher, SCHALTER: SCHALTER, quellen: quellen, quelle: quelle, merken: merken, briefJobcenter: briefJobcenter, name: name, merkeWeg: merkeWeg, istWeg: istWeg, anders: anders, mieteAnders: mieteAnders, vorschlaege: vorschlaege, fuerFrage: fuerFrage, FAKTEN: FAKTEN, RECHNEN: RECHNEN, bekannteFragen: bekannteFragen, TAB: TAB };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenBekannt;
