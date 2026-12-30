// Verzeichnis der Anträge für den Fragen-Bildschirm (src/antragsfragen.js): Die Rechenteile src/<x>-antrag.js haben leicht verschiedene Aufrufe, hier bekommen alle dieselbe Form.
// Rechnet und prüft nichts selbst, speichert und zeigt nichts. Zugeordnet wird über das Modul der Fragen-Tabelle (tabelle.modul()), nicht über den Namen.
// e = { a, privat, tag, land, form } (form: nur Sozialhilfe, 'H' oder 'SR', sonst '')
//   fehlende(e)          → Liste wie im Rechenteil
//   formulare(e)         → [{ vordruck: Kürzel für ctx.pdf.vordruck ('' = kein Vordruck, Blatt zum Abschreiben), name, person?, nurFuer?, vielleicht?, f: Eintrag des Rechenteils }]
//   eintraege(e, x)      → Einträge; x = Eintrag aus formulare(e)
//   vonHand(e, x, erg)   → Kürzel; erg = Rückgabe von fuellen oder nichts
//   fuellen(w, bytes, liste, x) → Promise { bytes, zuLang, ohneFeld … }; w = { P: repariertes pdf.js, L: pdf-lib, zeichner, schrift }. Wer aufruft, prüft Lauf und Vorgang (docs/ASYNC-WEGE.md)
//   blatt(e)             → [{ gruppe, name, wert, fehlt?, offen? }] zum Abschreiben; null: Der Rechenteil hat keines, der Bildschirm nimmt die eigenen Angaben
//   schreiben(e)         → fertige Briefe [{ absender: [], empfaenger: [], betreff, bezug, absaetze, anlagen }]
//   brief(e)             → true, wenn der Antrag ein Brief ist (auch solange noch Angaben fehlen)
//   stelle               → „Frag … nach“, wenn der Antrag nicht passt;  ende → { Kürzel: Satz }: Mit dieser Antwort passt der Antrag nicht (nur mit grund). Die Tabelle kann beides selbst nennen
//   beiblatt(e, x, erg)  → Zeilen wie blatt; was im Vordruck keinen Platz hatte
//   onlineText           → eigener Satz auf der Schluss-Seite, wenn der Online-Antrag eine andere Reihenfolge haben kann als das Blatt
//   hinweise(e)          → Sätze, die vor dem Drucken zu lesen sind;  online: Adresse, wenn der Antrag im Netz gestellt wird
var FragenVerzeichnis = (function () {
  'use strict';
  /* global Akte, AkteAnlagen, AlgAntrag, AntragBogen, AsylblgAntrag, AusweisAntrag, BafoegAntrag, ButAntrag, ElterngeldAntrag, Gehoert, Gleich, KindergeldAntrag, KinderzuschlagAntrag, KizKurzAntrag, LeistungenBekannt, PdfAusfuellen, PersonenStand, PflegegradAntrag, RundfunkAntrag, SozialhilfeAntrag, UvgAntrag, WbsAntrag, WbsFelder, WohngeldAntrag */
  var node = typeof module !== 'undefined' && typeof require === 'function';
  var K = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('../akte.js') : null; }, W = function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('../wohngeld-antrag.js') : null; }, B = function () { return typeof AntragBogen !== 'undefined' ? AntragBogen : node ? require('../antrag-bogen.js') : null; };
  var WF = function () { return typeof WbsFelder !== 'undefined' ? WbsFelder : node ? require('../wbs-felder.js') : null; }, PA = function () { return typeof PdfAusfuellen !== 'undefined' ? PdfAusfuellen : node ? require('../pdf-ausfuellen.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };

  function name(fassungen, art, sonst) { var f = (fassungen || []).filter(function (x) { return x.art === art; })[0]; return f ? f.name : sonst || ''; }
  function eintrag(M, f, mehr) { return Object.assign({ vordruck: f.vordruck, name: name(M.FASSUNGEN, f.vordruck), person: f.person, f: f }, f.nurFuer ? { nurFuer: f.nurFuer } : null, mehr); }
  function zeilen(b) { return Array.isArray(b) ? b : (b || {}).zeilen || []; }
  // Die übliche Form; was abweicht, steht im zweiten Teil
  function weg(M, anders) {
    return Object.assign({
      fehlende: function (e) { return M.fehlende(e.a, e.tag); }, formulare: function (e) { return M.formulare(e.a, e.tag).map(function (f) { return eintrag(M, f); }); }, eintraege: function (e, x) { return M.eintraege(e.a, e.privat, e.tag, x.f); }, vonHand: function (e, x, erg) { return M.vonHand(e.a, e.privat, e.tag, x.f, erg); },
      fuellen: function (w, bytes, liste) { return W().fuellen(w.P, bytes, liste, M.FASSUNGEN, w.zeichner); }, blatt: function (e) { return M.datenblatt ? zeilen(M.datenblatt(e.a, e.privat, e.tag)) : null; }, schreiben: function () { return []; }, beiblatt: function () { return []; }, hinweise: function () { return []; }, online: function () { return ''; }, stelle: '', ende: {}
    }, anders);
  }
  var eigenesFuellen = function (M) { return function (w, bytes, liste) { return M.fuellen(w.P, bytes, liste, w.zeichner); }; }, bogen = function (M) { return function (w, bytes, liste) { return B().fuellen(w.P, w.L, W(), bytes, liste, M.FASSUNGEN, w.zeichner); }; };
  // Ein Blatt ohne Vordruck, damit „Das trägst du selbst ein“ auch dort steht
  function ohneVordruck(f) { return { vordruck: '', name: '', person: f && f.person, f: f || {} }; }

  var ALLE = [
    [function () { return typeof KindergeldAntrag !== 'undefined' ? KindergeldAntrag : node ? require('../kindergeld-antrag.js') : null; }, function (M) { return weg(M, { kinderAussen: true, stelle: 'bei der Familienkasse', ende: { status: 'Du hast bei keinem Kind angegeben, dass du für das Kind Kindergeld beantragen möchtest oder kannst.' } }); }],
    [function () { return typeof KinderzuschlagAntrag !== 'undefined' ? KinderzuschlagAntrag : node ? require('../kinderzuschlag-antrag.js') : null; }, function (M) { return weg(M, { kinderAussen: true, stelle: 'bei der Familienkasse', ende: { status: 'Du hast bei keinem Kind angegeben, dass du für das Kind Kinderzuschlag beantragen möchtest oder kannst.', kgAn: 'Den Kinderzuschlag beantragt, wer das Kindergeld bekommt. Das ist bei euch die andere Person.' } }); }],
    [W, function (M) { return weg(M, { stelle: 'bei der Wohngeldstelle', fehlende: function (e) { return M.fehlende(e.a, e.tag, e.land); }, formulare: function (e) { var last = M.wohnArt(e.a) === 'eigentum'; return [{ vordruck: e.land ? (last ? 'WGL-' : 'WG-') + e.land : '', name: last ? 'Antrag auf Wohngeld (Lastenzuschuss)' : 'Antrag auf Wohngeld (Mietzuschuss)', f: {} }]; }, eintraege: function (e) { return M.eintraege(e.a, e.privat, e.tag, e.land); },
      vonHand: function (e, x, erg) { return M.vonHand(e.a, e.privat, e.tag, e.land, erg); }, fuellen: function (w, bytes, liste) { return M.fuellen(w.P, bytes, liste, null, w.zeichner); } }); }],
    [function () { return typeof WbsAntrag !== 'undefined' ? WbsAntrag : node ? require('../wbs-antrag.js') : null; }, function (M) { return weg(M, { stelle: 'beim Wohnungsamt', fehlende: function (e) { return M.fehlende(e.a, e.tag, e.land); }, fuellen: eigenesFuellen(M),
      formulare: function (e) { var l = M.formulare(e.a, e.land); return l.length ? l.map(function (f) { return { vordruck: 'WBS-' + f.vordruck, name: name(WF().FASSUNGEN, f.vordruck), person: f.person, f: f, nurFuer: (WF().FASSUNGEN.filter(function (x) { return x.art === f.vordruck; })[0] || {}).behoerde || '', vielleicht: !!f.vielleicht }; }) : [ohneVordruck()]; },
      vonHand: function (e, x, erg) { return x.vordruck ? M.vonHand(e.a, e.privat, e.tag, x.f, erg) : ['unterschrift']; } }); }],
    [function () { return typeof UvgAntrag !== 'undefined' ? UvgAntrag : node ? require('../uvg-antrag.js') : null; }, function (M) { return weg(M, { stelle: 'beim Jugendamt', ende: { status: 'Du hast bei keinem Kind angegeben, dass du für das Kind Unterhaltsvorschuss beantragen möchtest oder kannst.' }, fuellen: bogen(M), formulare: function (e) { return M.formulare(e.a).map(function (f) { return f.vordruck ? eintrag(M, f, { name: 'Antrag auf Unterhaltsvorschuss' }) : ohneVordruck(f); }); } }); }],
    [function () { return typeof ButAntrag !== 'undefined' ? ButAntrag : node ? require('../but-antrag.js') : null; }, function (M) { return weg(M, { stelle: 'beim Jobcenter oder bei der Stadt oder dem Landkreis', ende: { status: 'Du hast bei keinem Kind angegeben, dass du für das Kind Bildung und Teilhabe beantragen möchtest oder kannst.' }, fuellen: bogen(M), formulare: function (e) { return M.formulare(e.a).map(function (f) { return f.vordruck ? eintrag(M, f, { name: M.FASSUNGEN[0].name }) : ohneVordruck(f); }); } }); }],
    [function () { return typeof AusweisAntrag !== 'undefined' ? AusweisAntrag : node ? require('../ausweis-antrag.js') : null; }, function (M) { return weg(M, { stelle: 'beim Versorgungsamt', fehlende: function (e) { return M.fehlende(e.a, e.tag, e.land); }, formulare: function (e) { return M.formulare(e.a, e.land).map(function (f) { return eintrag(M, f, f.vordruck === 'SB-DB' ? { vordruck: '' } : null); }); },
      eintraege: function (e, x) { return M.eintraege(e.a, e.privat, e.tag, e.land, x.f.person); }, vonHand: function (e, x, erg) { return M.vonHand(e.a, e.privat, e.tag, e.land, x.f.person, erg); }, fuellen: eigenesFuellen(M), blatt: function (e) { return zeilen(M.datenblatt(e.a, e.privat, e.tag, e.land)); } }); }],
    [function () { return typeof PflegegradAntrag !== 'undefined' ? PflegegradAntrag : node ? require('../pflegegrad-antrag.js') : null; }, function (M) { return weg(M, { stelle: 'bei der Pflegekasse', formulare: function (e) { return M.formulare(e.a).map(ohneVordruck); }, vonHand: function (e, x) { return M.vonHand(e.a, x.f.person, e.tag); }, eintraege: function () { return []; }, brief: function () { return true; },
      schreiben: function (e) { return M.formulare(e.a).map(function (f) { return M.brief(e.a, e.tag, f.person); }).filter(Boolean); } }); }],
    [function () { return typeof ElterngeldAntrag !== 'undefined' ? ElterngeldAntrag : node ? require('../elterngeld-antrag.js') : null; }, function (M) { return weg(M, { stelle: 'bei der Elterngeldstelle', ende: { max32: 'Wer mehr als 32 Stunden in der Woche arbeitet, bekommt für diese Zeit in der Regel kein Elterngeld.' }, formulare: function (e) { return M.formulare(e.a, e.land).map(function (f) { return f.vordruck === 'EG-DB' ? ohneVordruck(f) : eintrag(M, f); }); }, fuellen: eigenesFuellen(M) }); }],
    [function () { return typeof RundfunkAntrag !== 'undefined' ? RundfunkAntrag : node ? require('../rundfunk-antrag.js') : null; }, function (M) { return weg(M, { stelle: 'beim Beitragsservice', formulare: function () { return [ohneVordruck()]; }, vonHand: function (e) { return M.vonHand(e.a, e.privat, e.tag); }, eintraege: function () { return []; }, online: function (e) { return M.weg(e.a) === 'online' ? M.ONLINE : ''; }, brief: function (e) { return M.weg(e.a) === 'schreiben'; },
      schreiben: function (e) {
        var s = M.schreiben(e.a, e.privat, e.tag), l = e.a.personen || []; if (!s) return []; var p = l.filter(function (x) { return x.id === (e.a.rf || {}).wer; })[0] || l[0], h = l[0];
        return [{ absender: [txt(p.vor) + ' ' + txt(p.nach), txt(h.str) + ' ' + txt(h.nr), txt(h.plz) + ' ' + txt(h.ort)], empfaenger: s.an.split(', '), betreff: s.betreff, bezug: '', absaetze: s.absaetze, anlagen: [] }]; // Anrede und Gruß stehen schon in absaetze
      } }); }],
    [function () { return typeof BafoegAntrag !== 'undefined' ? BafoegAntrag : node ? require('../bafoeg-antrag.js') : null; }, function (M) { return weg(M, { kinderAussen: true, stelle: 'beim Amt für Ausbildungsförderung oder bei der Agentur für Arbeit', formulare: function (e) { return M.formulare(e.a, e.tag).map(function (f) { return /^BAF/.test(f.vordruck) ? eintrag(M, f) : ohneVordruck(f); }); }, fuellen: eigenesFuellen(M),
      blatt: function (e) { return M.formulare(e.a, e.tag).map(function (f) { return f.person; }).filter(function (i, n, l) { return l.indexOf(i) === n; }).reduce(function (l, i) { return l.concat(M.datenblatt(e.a, e.privat, e.tag, i)); }, []); }, beiblatt: function (e, x, erg) { return /^BAF/.test(x.vordruck) ? M.beiblatt(e.a, e.privat, e.tag, x.f, erg) : []; } }); }],
    [function () { return typeof SozialhilfeAntrag !== 'undefined' ? SozialhilfeAntrag : node ? require('../sozialhilfe-antrag.js') : null; }, function (M) { return weg(M, { stelle: 'beim Sozialamt', fehlende: function (e) { return M.fehlende(e.a, e.tag, e.form || ''); }, eintraege: function (e) { return M.eintraege(e.a, e.privat, e.tag, e.form); }, vonHand: function (e, x, erg) { return M.vonHand(e.a, e.privat, e.tag, x.vordruck ? e.form : '', erg); },
      formulare: function (e) { var f = M.FASSUNGEN.filter(function (x) { return x.art === e.form; })[0]; return [f ? { vordruck: 'SGB12-' + f.art, name: f.name, nurFuer: f.stelle, f: {} } : ohneVordruck()]; }, fuellen: function (w, bytes, liste) { return M.fuellen(w.P, w.L, bytes, liste, w.zeichner); },
      hinweise: function (e) { return M.stelle(e.a, e.tag).map(function (x) { var n = txt(e.a.personen[x.person].vor); return (n && e.a.personen.length > 1 ? n + ': ' : '') + M.STELLE_TEXT[x.grund]; }).filter(function (t, i, l) { return l.indexOf(t) === i; }); } }); }],
    // Arbeitslosengeld und Asylbewerberleistungen: kein einheitlicher Vordruck, nur Blatt
    [function () { return typeof AlgAntrag !== 'undefined' ? AlgAntrag : node ? require('../alg-antrag.js') : null; }, function (M) { return weg(M, { stelle: 'bei der Agentur für Arbeit', formulare: function (e) { return M.formulare(e.a, e.tag).map(ohneVordruck); }, vonHand: function (e) { return M.vonHand(e.a, e.privat, e.tag); }, online: function () { return M.ONLINE; }, onlineText: 'Den Antrag stellst du im Internet. Auf dem Blatt stehen deine Antworten und bis wann du dich melden musst. Der Online-Antrag kann eine andere Reihenfolge haben.' }); }],
    [function () { return typeof AsylblgAntrag !== 'undefined' ? AsylblgAntrag : node ? require('../asylblg-antrag.js') : null; }, function (M) { return weg(M, { stelle: 'beim Sozialamt oder Landratsamt', formulare: function (e) { return M.formulare(e.a).map(ohneVordruck); }, vonHand: function (e) { return M.vonHand(e.a, e.privat, e.tag); } }); }],
    // Jobcenter: Weiterbewilligung (Tabelle „wba“) und Anlagen zum Hauptantrag. Eigene Feldnamen, gefüllt mit src/pdf-ausfuellen.js
    [function () { return typeof AkteAnlagen !== 'undefined' ? AkteAnlagen : node ? require('../akte-anlagen.js') : null; }, function (M, T) {
      var wba = T.antrag === 'weiterbewilligung', alle = function (e) { return wba ? M.formulareWba(e.a, e.tag) : M.formulare(e.a, e.tag).filter(function (f) { return !/^(HA|WEP|KI|KDU|EK|VM)$/.test(f.vordruck); }); }, kann = function (f) { return PA().FASSUNGEN.some(function (x) { return x.vordruck === f.vordruck; }); };
      return weg(M, { fehlende: function (e) { return M.personOffen(e.a).concat(alle(e).reduce(function (l, f) { return l.concat(M.fehlende(e.a, f.vordruck, f.person || 0, e.tag)); }, [])); }, formulare: function (e) { return alle(e).map(function (f) { return { vordruck: kann(f) ? f.vordruck : '', name: f.vordruck === 'WBA' ? 'Weiterbewilligungsantrag' : f.vordruck === '?' ? 'Weitere Anlage: bitte beim Jobcenter fragen' : 'Anlage ' + f.vordruck, person: f.person, vielleicht: !!f.vielleicht, f: f }; }); },
        eintraege: function (e, x) { return M.eintraege(e.a, x.f.vordruck, x.f.person || 0, e.tag); }, vonHand: function (e, x, erg) { return x.vordruck ? M.vonHand(e.a, x.f.vordruck, x.f.person || 0, e.tag, erg) : wba && x.f.vordruck === '?' ? [] : ['ganz:' + (x.f.vordruck || '?')]; }, fuellen: function (w, bytes, liste, x) { return M.fuellen(PA(), w.L, bytes, x.f.vordruck, liste, w.schrift || {}); }, blatt: function () { return null; } });
    }],
    [function () { return typeof KizKurzAntrag !== 'undefined' ? KizKurzAntrag : node ? require('../kizkurz-antrag.js') : null; }, function (M) { return weg(M, { kinderAussen: true, stelle: 'bei der Familienkasse', hinweise: function () { return ['Der Kurzantrag geht nur jedes zweite Mal. Beim nächsten Antrag brauchst du wieder den ganzen Antrag mit Nachweisen.']; } }); }]
  ];
  // Verzeichnis-Eintrag zur Tabelle; null = unbekannter Antrag
  // Ein Kind, das nicht hier lebt (p.lebtWoanders oder Antwort „nein“ auf „Wohnt … bei dir?“ beim Kindergeld), zählt nur in Anträgen mit kinderAussen: true. Für alle anderen heißt seine Rolle
  // während des Aufrufs kindAussen: So bleibt die Reihenfolge der Personen gleich und der Rechenteil sieht es nicht als Haushaltskind
  function woanders(p) { return p.rolle === 'kind' && (p.lebtWoanders === true || (p.kg || {}).beiMir === 'nein'); }
  function alleKinder(N, T) { return !!(T.kinderAussen || (N.kinderAussen && T.kinderAussen === undefined)); }
  function mitDemBlick(a, tun) { var l = (a.personen || []).filter(woanders); l.forEach(function (p) { p.rolle = 'kindAussen'; }); try { return tun(); } finally { l.forEach(function (p) { if (p.rolle === 'kindAussen') p.rolle = 'kind'; }); } }
  function mitBlick(N, T) {
    if (alleKinder(N, T)) return N; var aus = Object.assign({}, N);
    ['fehlende', 'formulare', 'eintraege', 'vonHand', 'blatt', 'schreiben', 'beiblatt', 'hinweise', 'online', 'brief'].forEach(function (f) { if (typeof N[f] !== 'function') return; aus[f] = function (e) { var w = arguments; return mitDemBlick(e.a, function () { return N[f].apply(N, w); }); }; }); return aus;
  }
  // Dieselbe Tabelle, aber jede ihrer Funktionen (lies, setz, wahl, wenn, zeigt, lauf, buendeln …) sieht die Akte wie der Rechenteil. Sonst merkt sich „Stimmt das noch?“ einen anderen Haushalt, als der Rechenteil prüft, und fragt endlos.
  // Je Tabelle genau eine Fassung; dieselbe Frage bleibt dasselbe Objekt (Sammelfragen werden daran erkannt)
  var fassungen = [];
  function tabelle(T) {
    for (var i = 0; i < fassungen.length; i++) if (fassungen[i][0] === T || fassungen[i][1] === T) return fassungen[i][1]; var N = T.weg || finden(T), neu = T; if (N && !alleKinder(N, T)) { var schon = []; neu = huelle(T, schon, true); } fassungen.push([T, neu]); return neu;
  }
  function akteIn(w) { for (var i = 0; i < w.length; i++) { var x = w[i]; if (x && x.a && Array.isArray(x.a.personen)) return x.a; if (x && Array.isArray(x.personen)) return x; } return null; }
  function huelle(o, schon, oben) {
    if (!o || (typeof o !== 'object' && typeof o !== 'function')) return o; for (var i = 0; i < schon.length; i++) if (schon[i][0] === o) return schon[i][1]; var neu;
    if (typeof o === 'function') { neu = function () { var w = arguments, t = this, a = akteIn(w); return a ? mitDemBlick(a, function () { return o.apply(t, w); }) : o.apply(t, w); }; schon.push([o, neu]); return neu; }
    if (Array.isArray(o)) return o; neu = {}; schon.push([o, neu]); Object.keys(o).forEach(function (f) { neu[f] = oben && /^(modul|weg)$/.test(f) ? o[f] : huelle(o[f], schon); }); return neu;
  }
  // ---------- Umzug: einmal beantwortet, gilt für alle Anträge ----------
  // Mehrere Rechenteile merken sich, für welche Anschrift die Angaben zur Wohnung gemacht wurden, und fragen nach einem Umzug nach. Wer „andere Wohnung“ oder „nur anders geschrieben“ einmal beantwortet, soll es nicht noch einmal tun.
  // Weitergegeben wird nur an Anträge, die genau dieselbe alte Anschrift gespeichert haben und selbst gerade danach fragen würden (auch nicht geöffnete).
  function ist(M, w) { var y = null; try { y = w(); } catch (_) { /* Teil nicht geladen */ } return !!y && y === M; }
  var KIZ = ALLE[1][0], WBS = ALLE[3][0], SOZ = ALLE[11][0];
  function umzugsfrage(x) { return x.id === 'umgezogen' || x.id === 'gleich:wohnung'; }
  function wohnungen(a, tag) {
    var l = [], teil = function (w, alt, offen, setz) { try { var M = w(); if (M && offen(M)) l.push({ w: w, alt: alt(M), setz: function (andere) { setz(M, andere); } }); } catch (_) { /* Teil nicht geladen oder ohne diese Angaben */ } };
    var neu = function (M, andere) { M.wohnungNeu(a, andere); };
    teil(W, function () { return a.wg.wohnung; }, function (M) { return !!(a.wg || {}).wohnung && M.wohnungAb(a) && !!M.wohnungJetzt(a); }, neu); teil(WBS, function () { return a.wbs.wohnung; }, function (M) { return !!(a.wbs || {}).wohnung && M.wohnungAb(a) && !!W().akteAnschrift(a); }, neu);
    teil(K, function (M) { return M.wohnortText(M.wohnungBisher(a)); }, function (M) { return M.umzugOffen(a); }, function (M, andere) { M.wohnungNeu(a, andere, tag); }); // Jobcenter: Miete und Wohnung in der Akte selbst
    teil(KIZ, function () { return a.kiz.wohnFuer; }, function (M) { return !!(a.kiz || {}).wohnFuer && M.fehlende(a, tag).some(umzugsfrage); }, neu);
    var r = sozial(a); if (r) teil(SOZ, function () { return r.G.bisher(r.r); }, function () { return r.G.wartet(r.r).length > 0; }, function (M, andere) { r.G.antwort(r.r, andere); }); return l;
  }
  function sozial(a) { try { var M = SOZ(), H = typeof Gehoert !== 'undefined' ? Gehoert : node ? require('../gehoert.js') : null, r = a.gs && M && M.bezuege && H ? M.bezuege(a).filter(function (x) { return x.id === 'gleich:wohnung'; })[0] : null; return r ? { r: r, G: H } : null; } catch (_) { return null; } }
  function umzug(a, T, wert, tag, setz) {
    var M = T.modul && T.modul(), l = wohnungen(a, tag), q = l.filter(function (x) { return ist(M, x.w); })[0], andere = wert === 'ja' || wert === 'andere', gleich = function (x, y) { var GL = typeof Gleich !== 'undefined' ? Gleich : node ? require('../gleich.js') : null; return !!x && !!y && GL.anschrift(x, y); }; setz(); if (andere || wert === 'nein') K().quelleUmzug(a, andere); // auch die Werte aus dem Check gehören zu einer Wohnung [quelle-gilt]
    if (q) l.forEach(function (x) { if (x !== q && gleich(x.alt, q.alt)) x.setz(andere); });
    // Sozialhilfe nutzt die Miete der Akte. Ist dort nicht vermerkt, für welche Wohnung Angaben gelten, bleibt die Miete sichtbar, aber der Stand fällt weg: erst bestätigen, dann eintragen. Quadratmeter, Heizung usw. fragt SoLo neu
    var s = andere && !(ist(M, W) && (a.wg || {}).schonDa === 'nein') ? sozial(a) : null; if (!s) return; var zu = s.r.o.zu || {}, unklar = s.r.felder.filter(function (f) { return s.r.da(f) && !zu[f]; }); unklar.forEach(function (f) { s.r.weg(f); }); if (unklar.length) delete a.gs.stand;
  }
  function finden(T) { var M = T.modul && T.modul(), z = M ? ALLE.filter(function (x) { var y = null; try { y = x[0](); } catch (_) { /* Teil nicht geladen */ } return y === M; })[0] : null; return z ? z[1](M, T) : M && M.fehlende ? weg(M) : null; }
  // Offen, ob noch derselbe Mensch auf einer Karte steht (src/personen-stand.js unklar): Bis zur Antwort füllt kein Antrag etwas, auch nicht zu den anderen Personen. roh: ohne diese Sperre (für die Tests)
  function unklar(a) { var P = typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('../personen-stand.js') : null; return !!P && P.unklar(a).length > 0; }
  function erstFragen(N) { var aus = Object.assign({}, N, { roh: N.roh || N }); ['eintraege', 'blatt', 'schreiben', 'beiblatt'].forEach(function (f) { if (typeof N[f] === 'function') aus[f] = function (e) { return unklar(e.a) ? [] : N[f].apply(N, arguments); }; }); return aus; }
  // Aufräumen eines Antrags vor jedem Lesen (T.lauf). Immer hierüber: Was dabei wegfällt, ist kein Eintrag des Nutzers (src/personen-stand.js, vorWechsel)
  function lauf(T, a, tag, land, privat) { if (!T.lauf) return; (typeof PersonenStand !== 'undefined' ? PersonenStand : require('../personen-stand.js')).mitStand(a, function () { T.lauf(a, tag, land, privat); }); }
  // ---------- Antwort widerspricht einer Angabe, die SoLo schon kennt (src/leistungen-bekannt.js) ----------
  // Die Frage kommt wieder; bis die Person sie klärt, bleibt die Antwort aus Vordruck, Blatt und Brief. Widerspruch, den der Rechenteil selbst meldet, geht vor
  var LB = function () { return typeof LeistungenBekannt !== 'undefined' ? LeistungenBekannt : node ? require('../leistungen-bekannt.js') : null; };
  function streit(N, T, e) { if (!LB() || !T.antrag || !e || !e.a) return []; var t = tabelle(T); try { return LB().streit(T.antrag, e, function (id) { return (t.fragen || {})[id]; }, function (b) { return N.fehlende(Object.assign({}, e, { a: b })); }); } catch (x) { if (LB().streng) throw x; return []; } }
  function mitBekanntem(N, T) {
    var aus = Object.assign({}, N); aus.fehlende = function (e) { var l = N.fehlende(e), s = l.some(function (x) { return x.id === 'keinKind'; }) ? [] : streit(N, T, e); return l.concat(s.filter(function (x) { return !l.some(function (y) { return y.id === x.id && y.person === x.person && y.grund; }); })); };
    ['eintraege', 'blatt', 'schreiben', 'beiblatt', 'vonHand'].forEach(function (f) { if (typeof N[f] !== 'function') return; aus[f] = function (e) { var s = streit(N, T, e); if (!s.length) return N[f].apply(N, arguments); var b = JSON.parse(JSON.stringify(e.a)), t = tabelle(T), w = [].slice.call(arguments); s.forEach(function (x) { var i = x.person == null ? null : x.person, q = t.fragen[x.bekannt.frage]; var kk = { a: b, privat: e.privat || { personen: {} }, tag: e.tag, land: e.land, form: e.form, x: x, i: i, p: i == null ? null : b.personen[i], name: '', namen: function () { return ''; }, eintrag: {} }; if (x.bekannt.geld) LB().geldLeeren(b, i, q, kk); else q.setz(kk, x.bekannt.leer); }); w[0] = Object.assign({}, e, { a: b }); return N[f].apply(N, w); }; });
    return aus;
  }
  return { lauf: lauf, fuer: function (T) { var N = T.weg || finden(T); return N ? erstFragen(mitBekanntem(mitBlick(N, T), T)) : null; }, woanders: woanders, tabelle: tabelle, umzugsfrage: umzugsfrage, umzug: umzug, weg: weg, akte: K };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenVerzeichnis;
