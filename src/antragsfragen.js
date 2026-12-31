// Gemeinsamer Fragen-Bildschirm für alle Anträge (Auftrag David 25.12.2026): zeichnet, was fehlende() des Rechenteils nennt, mit den Texten aus src/fragen/<antrag>.js und src/fragen/gemeinsam.js.
// Eine Seite = ein Thema und höchstens eine Person, höchstens 5 Fragen. Nie raten: Offenes bleibt offen und steht am Ende in „Fehlt noch“. Vor dem Füllen sieht die Person ihre Angaben einmal ganz.
// Aussehen und Bedienung wie src/antragsweg.js (Klassen aw-…). Kein eigener Speicher, kein Netz: alles kommt über ctx:
//   { antraege: [Fragen-Tabelle, …], akte, speichern(akte), privat, speichernPrivat(privat), tag: () => 'jjjj-mm-tt', land: () => 'BY' | '', form(antrag) → 'H' | 'SR' | '' (nur Sozialhilfe), vorgang: () => id,
//     beleg: { kann(art), oeffnen(art, person, ziele, weiter(tun, n)) } (Vom Papier übernehmen: src/belege-seite.js),
//     kopf (true: Zurück-Knopf kommt von der App), schliessen(), vordrucke(namen, weiter) (holt fehlende PDFs, ruft dann weiter()), konto(brauch, weiter) (öffnet die Seite für IBAN, Steuer-ID, Geschlecht: src/antrag-konto.js; danach weiter(privat)), drucken(element, titel),
//     pdf: { pdfjs() → Promise<repariertes pdf.js>, lib() → Promise<pdf-lib>, zeichner() → Promise<Funktion aus src/schriftzug.js | null>, schrift() (nur Jobcenter-Anlagen), vordruck(name) → Promise<Bytes | null>, ausgeben(bytes, name) } }
// Gemerkt in der Akte: akte.gefragt = { antrag: [Kürzel einer beantworteten Frage] } (nur welche Frage, nie die Antwort), damit „Meine Angaben“ jede Antwort wiederfindet.
// akte.fragenEntwurf: Antworten einer Seite, die noch nicht mit „Weiter“ übernommen sind.
//
// Form der Tabellen (alle Vereinbarungen; ausführlich docs/ANTRAGSFRAGEN.md). Vieles darf Wert oder Funktion (k) sein. k = { a, privat, tag, land, form, p, i, x, name, namen(i), eintrag (Zeile einer Liste) }
//   weiss: true oder Text („Gibt es nicht“) → eigener Knopf, setz(k, 'weiss')           max: 1 → ein Satz zusammengehöriger Felder statt Liste          Unterfrage wenn(k), frei: true = darf leer bleiben
//   keine: { text, ist, setz } oder keine/leer: 'Text' → Knopf für die ausdrücklich leere Liste (nur Text: setz(k, []), lies(k) gibt danach [])      vierter Wert in wahl → Zwischenüberschrift
//   buendel: 'haushalt' | 'person' → dasselbe Frage-Objekt bei mehreren Kürzeln, einmal gezeichnet; Nichtangekreuztes heißt „nein“, gilt darum erst mit „Weiter“      verdeckt(k) → Kürzel derselben Person, erst danach fragen
//   stand: zeigt(k), ersteMalStill (still nur, wenn zeigt(k) leer ist), aendern → ['id' oder { id, seite, person }]; aendern auch bei Widerspruch ('haushalt' = Knopf zur Haushaltsseite)      wenn(k) an einer Frage → nur dann unter „ändern“
//   allein: [Werte], die jede andere Antwort ausschließen (sonst: Keine, offen, weiss …)      gruende: { grund: Text }; x.weiter = nur Hinweis; grund sperre und pruefen halten die Seite nicht auf; keinKind beendet die Fragen dieses Antrags
//   Tabelle: buendeln(liste, akte) fasst das Ergebnis von fehlende() zusammen; freiwillig { Kürzel: Frage mit seite, bereich, id } und frei(land) → „Mehr angeben (freiwillig)“
var Antragsfragen = (function () {
  'use strict';
  /* global AntragFertig, FormularePaket, Akte, FragenGemeinsam, FragenVerzeichnis, FragenBekannt, BelegeSeite, OrtGeheim, PersonenStand, LeistungenBekannt */
  var node = typeof module !== 'undefined' && typeof require === 'function';
  var A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; }, G = function () { return typeof FragenGemeinsam !== 'undefined' ? FragenGemeinsam : node ? require('./fragen/gemeinsam.js') : null; }, V = function () { return typeof FragenVerzeichnis !== 'undefined' ? FragenVerzeichnis : node ? require('./fragen/verzeichnis.js') : null; };
  var MAX = 5, WEISS = 'weiss', ALLEIN = /^(keine|keins|keiner|nichts|nein|weiss|weissnicht|unbekannt|offen)$/i; // schließt bei „mehr“ jede andere Antwort aus
  var c = null, box = null, lauf = 0, nr = 0, S = null, verlauf = [], weg = {}, gesehen = {}, geprueft = {}, ergebnis = {}, stelle = {}, zeilenStand = {}, fertigAuf = false, gemerkteAngaben = {}, beendet = {}, privat = null;
  // S = offene Seite: { art: 'haushalt' | 'fragen' | 'stand' | 'angaben' | 'liste' | 'schluss' | 'blatt' | 'antrag', schluessel, liste (Einträge), danach (Seite nach dem Ändern), t (Tabelle) }

  // ---------- Bausteine ----------
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function txt(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function kopie(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function wert(v, k) { return beuge(typeof v === 'function' ? v(k) : v); }
  // Person ohne Vornamen: „von dieser Person“, nicht „von diese Person“; mitten im Satz klein. Für alle Fragen, Hilfen und Antworten an einer Stelle (Fund 28.12.2026), Test [diese-person]
  function beuge(v) {
    if (Array.isArray(v)) return v.some(Array.isArray) ? v.map(function (y) { return Array.isArray(y) ? y.map(function (z, i) { return i && typeof z === 'string' ? beuge(z) : z; }) : y; }) : v;
    if (typeof v !== 'string') return v; v = v.replace(/\b([Vv]on|[Bb]ei|[Mm]it|[Zz]u|[Aa]us) (das Kind|der andere Elternteil)(?![a-zäöüß])/g, function (_, p, n) { return p + (n === 'das Kind' ? ' dem Kind' : ' dem anderen Elternteil'); }).replace(/\bfür der andere Elternteil/g, 'für den anderen Elternteil'); // Test [ohne-namen]
    return v.indexOf('iese Person') < 0 ? v : v.replace(/(^|[ „(])([Vv]on|[Bb]ei|[Mm]it|[Zz]u|[Aa]us|[Nn]ach|hilft|helfen|gehört) [Dd]iese Person(?![a-zäöüß])/g, '$1$2 dieser Person').replace(/([a-zäöüß,]) Diese Person(?![a-zäöüß])/g, '$1 diese Person');
  }
  function leer(v) { return v == null || (Array.isArray(v) ? !v.length || v.every(function (x) { return x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).every(function (f) { return leer(x[f]); }); }) : typeof v === 'object' ? false : !txt(v)); }
  function tag() { return c.tag(); }
  function land() { return c.land ? c.land() || '' : ''; }

  // ---------- Fragen und Kontext ----------
  function vorname(a, i) { return txt(((a.personen || [])[i] || {}).vor); }
  // Rufname; ohne Namen eine Umschreibung, nie „Person 2“
  function rufname(a, i) { return vorname(a, i) || (i ? 'Diese Person' : 'Du'); }
  function umschreibung(a, i) {
    var p = (a.personen || [])[i] || {}; if (!i) return 'Du'; if (vorname(a, i)) return vorname(a, i); if (p.rolle === 'partner') return 'Partnerin oder Partner'; if (p.rolle !== 'kind') return 'Weitere Person';
    var l = a.personen.filter(function (q) { return q.rolle === 'kind'; }); return l.length > 1 ? l.indexOf(p) + 1 + '. Kind' : 'Kind';
  }
  function kontext(a, x) { var i = x.person == null ? null : x.person; return { a: a, privat: privat, tag: tag(), land: land(), i: i, p: i == null ? null : a.personen[i], x: x, form: x.form !== undefined ? x.form : formVon(), name: i == null ? '' : rufname(a, i), namen: function (j) { return rufname(a, j); } }; }
  // Tabellen mit dem Blick des Antrags: Ein Kind, das nicht hier lebt, zählt in den Fragen genauso wenig wie im Rechenteil (src/fragen/verzeichnis.js tabelle())
  function antraege() { return c.antraege.map(V().tabelle); }
  function tabellen() { return (c.tabellen || []).map(V().tabelle); }
  function formVon() { return c.form ? antraege().map(function (T) { return c.form(T.antrag) || ''; }).filter(Boolean)[0] || '' : ''; } // welcher Vordruck der Sozialhilfe; '' = Blatt zum Abschreiben
  function hatSeite(T, s) { return Object.prototype.hasOwnProperty.call(T.seiten || {}, s); }
  // Eigene Tabelle, dann gemeinsam, dann die Tabelle, zu der die Seite gehört (Wohnberechtigungsschein fragt Kindergeld-Fragen)
  function frage(T, x) {
    var q = (T.fragen || {})[x.id] || (hatSeite(G(), x.seite) || !x.seite ? G().fragen[x.id] : null); if (q) return q;
    var t = antraege().concat(tabellen()).filter(function (y) { return hatSeite(y, x.seite) && (y.fragen || {})[x.id]; })[0]; return t ? t.fragen[x.id] : G().fragen[x.id] || null;
  }
  function ziel(a, x) { return hatSeite(G(), x.seite) ? G().index({ a: a, x: x, i: x.person == null ? null : x.person }) : x.person == null ? null : x.person; }
  function anschrift(x) { return /^(str|nr|plz|ort|anschrift|tel|wohnland)$/.test(x.id) && x.seite === 'person'; } // eigene Seite, auch wenn der Rechenteil sie zu „person“ zählt
  // Kennung einer Seite und einer Frage. Auf den gemeinsamen Seiten zählt nur, um welche Person es geht: Mehrere Anträge fragen dort dasselbe
  function seitenKey(e) {
    if (e.q && e.q.buendel === 'haushalt') return hatSeite(G(), e.x.seite) ? e.x.seite + '/' : [e.T.antrag, e.x.seite, ''].join('/') + '//////'; // eine Frage für alle Personen
    var x = e.x, z = anschrift(x) && e.ziel >= 0 ? 0 : e.ziel; if (x.id === 'stand' && (e.q || {}).art === 'stand') return e.T.antrag + '/' + x.seite + '/' + (z == null ? '' : z) + '/stand';
    if (anschrift(x)) return 'person/' + z + '/wohnt'; return hatSeite(G(), x.seite) ? x.seite + '/' + (z == null ? '' : z) : [e.T.antrag, x.seite, z == null ? '' : z, x.wer || '', x.bereich || '', x.elternteil || '', x.bei || '', x.teil || '', x.nr == null ? '' : x.nr].join('/');
  }
  // buendel: Ein Frage-Objekt beantwortet mehrere Kürzel auf einmal ('haushalt' = für alle, 'person' = für diese Person) → eine Kennung, also nur einmal gezeichnet
  var objekte = [];
  function eintrag(T, x, q) {
    var e = { T: T, x: x, q: q || frage(T, x), ziel: ziel(c.akte, x) }, b = e.q && e.q.buendel ? objekte.indexOf(e.q) : -1; if (e.q && e.q.buendel === 'haushalt') e.ziel = null; if (e.q && e.q.buendel && b < 0) b = objekte.push(e.q) - 1;
    if (kindWahl(e)) { var q0 = e.q; e.q = Object.assign({}, q0, { wahl: function (k) { return (wert(q0.wahl, k) || []).filter(function (o) { return !absage(T, x, o[0]); }); } }); }
    e.seite = seitenKey(e); e.key = e.seite + '#' + (b >= 0 ? 'b' + b : x.id) + (x.wen == null ? '' : ':' + x.wen); return e;
  }
  // „Für welches Kind?“ (status ohne Person): Kinder, die der Rechenteil gleich wieder ablehnt, gar nicht erst anbieten – sonst jagen sich zwei Fragen endlos (Fund 25.12.2026, Kinderzuschlag mit Enkelkind)
  function kindWahl(e) { return e.x.id === 'status' && e.x.person == null && !!e.q && e.q.art === 'wahl'; }
  function probe(tun) { var alt = privat; privat = kopie(privat); try { return tun(kopie(c.akte)); } catch (_) { return null; } finally { privat = alt; } } // auf einer Kopie ausprobieren
  function streit(T, a, id, i) { return liesFehlende(T, a).filter(function (z) { return z.id === id && String(z.person) === String(i) && /^(widerspruch|sperre)$/.test(z.grund || ''); })[0] || null; }
  function absage(T, x, i) { return probe(function (a) { frage(T, x).setz(kontext(a, x), String(i)); var y = streit(T, a, x.id, i); return y ? grundtext({ T: T, x: y }, a) || 'Das passt nicht zu deinen anderen Angaben.' : ''; }) || ''; }
  // Welche anderen Antworten können bei einem Widerspruch falsch sein (aendern)? Nur die, ohne die er verschwindet; findet sich keine, alle genannten
  function mitschuld(e, a) {
    var k = kontext(a, e.x), l = [], aus = { haushalt: false, l: l }; if (kindWahl(e) || e.x.weiter) return aus;
    (wert(e.q.aendern, k) || []).forEach(function (id) {
      if (id === 'haushalt') { aus.haushalt = true; return; }
      try { var y = eintrag(e.T, typeof id === 'object' ? Object.assign({}, id) : Object.assign({}, e.x, { id: id, grund: undefined, seite: G().fragen[id] && !(e.T.fragen || {})[id] ? (id === 'familienstand' || id === 'beziehung' ? 'familie' : 'person') : e.x.seite })); y.fuer = [e.T]; if (y.q && y.q.lies && (!y.q.wenn || y.q.wenn(kontext(a, y.x))) && beantwortet(y, kontext(a, y.x))) l.push(y); } catch (_) { /* passt hier nicht */ }
    });
    if (e.x.grund !== 'widerspruch') return aus;
    var schuld = l.filter(function (y) { return probe(function () { var b = kopie(a); y.q.setz(kontext(b, y.x), /^(mehr|liste)$/.test(y.q.art) ? [] : /^(jn|wahl|person)$/.test(y.q.art) ? undefined : ''); return !streit(e.T, b, e.x.id, e.x.person); }); });
    if (schuld.length) { schuld.forEach(function (y) { y.streit = e.key; }); aus.l = schuld; } return aus;
  }
  // Knopf für die ausdrücklich leere Liste: { text, ist(k), setz(k, an) } oder nur der Text (dann heißt setz(k, []) „keine“)
  function keineVon(q) {
    var t = q.keine || q.leer; if (!t || q.art !== 'liste') return null; if (typeof t === 'object') return t;
    return { text: t, ist: function (k) { var v = q.lies(k); return Array.isArray(v) && !v.length && k.offen !== true; }, setz: function (k, an) { if (an) q.setz(k, []); } };
  }
  function beantwortet(e, k) { var ke = keineVon(e.q); return !leer(e.q.lies(k)) || !!(ke && ke.ist(k)); }
  // Angefangene Zeile einer Liste („Weiterer Zeitraum“, nur der Monat gewählt): Manche Fragen können sie nicht speichern und ließen sie still weg (Fund 28.12.2026, Elterngeld; Test [liste-angefangen]).
  // Nummern der Zeilen, von denen nach dem Speichern nichts übrig bliebe. Ganz leere Zeilen zählen nicht, auch nicht „Nein“ allein: Das speichern manche Fragen als leere Liste
  function angefangen(e, zeilen) {
    if (!e.q || e.q.art !== 'liste' || !Array.isArray(zeilen)) return []; var luecke = function (z) { var kk = Object.assign({}, kontext(c.akte, e.x), { eintrag: z }); return Object.keys(e.q.felder).some(function (f) { var u = e.q.felder[f]; return (!u.wenn || u.wenn(kk)) && !wert(u.frei, kk) && leer(u.lies ? u.lies(kk) : z[f]); }); }, nichts = function (z) { return Object.keys(z).every(function (f) { return leer(z[f]) || (Array.isArray(z[f]) && !z[f].length); }); };
    return zeilen.map(function (z, i) { return i; }).filter(function (i) { return !nichts(zeilen[i]) && luecke(zeilen[i]) && probe(function (a) { e.q.setz(kontext(a, e.x), [kopie(zeilen[i])]); var v = e.q.lies(kontext(a, e.x)); return !(Array.isArray(v) && v.some(function (y) { return !leer1(y) && Object.keys(zeilen[i]).every(function (f) { return leer(zeilen[i][f]) || !leer((y || {})[f]); }); })); }) === true; }); // auch wenn nur ein Teil der Zeile erhalten bliebe (Ausweis: „Kennst du die Anschrift?“ ohne Namen der Praxis)
  }
  // Solche Zeilen warten als Entwurf und halten die Frage offen, auch wenn der Rechenteil mit dem Rest zufrieden ist
  function entwurfOffen(T) {
    var d = Object.assign({}, c.akte.fragenEntwurf), l = []; if (S && S.vorher) Object.keys(S.neu || {}).forEach(function (n) { d[n] = S.neu[n].d; }); Object.keys(d).forEach(function (n) { // offene Seite: was gerade dasteht
      if (n.indexOf(T.antrag + '{') !== 0 || !Array.isArray(d[n].wert)) return; try {
        var x = JSON.parse(n.slice(T.antrag.length)), weg = false; ['person', 'stamm'].forEach(function (f) { if (typeof x[f] !== 'string') return; x[f] = (c.akte.personen || []).map(function (p) { return p.id; }).indexOf(x[f]); if (x[f] < 0) weg = true; });
        delete x.frei; var e = weg ? null : eintrag(T, x); if (e && e.q && (!e.q.wenn || e.q.wenn(kontext(c.akte, x))) && angefangen(e, d[n].wert).length) l.push(Object.assign(x, { angefangen: true }));
      } catch (_) { /* Entwurf passt nicht mehr */ }
    }); return l;
  }
  function hinweis(e) { return !!e.x.weiter; }
  function hinweisKey(e) { return e.key + '!' + (e.x.grund || '') + JSON.stringify(e.x.monate || ''); }
  function ruht(e) { return e.x.grund === 'pruefen' || istEnde(e); } // hält die Seite nicht auf: Die Person kann es hier nicht ändern
  function umgebung(T, a, pr) { return { a: a || c.akte, privat: pr === undefined ? privat : pr, tag: tag(), land: land(), form: c.form ? c.form(T.antrag) || '' : '' }; }
  function liesFehlende(T, a) {
    var e = umgebung(T, a); V().lauf(T, e.a, e.tag, e.land, e.privat); var l = V().fuer(T).fehlende(e); if (T.buendeln) l = T.buendeln(l, e.a); // viele gleichartige Ja-Nein-Fragen als Liste zum Ankreuzen
    if (c.form) l.forEach(function (x) { x.form = e.form; }); return l;
  }

  // Alles Offene aller gewählten Anträge in Bildschirm-Reihenfolge, jede gemeinsame Frage einmal
  function offen(nur) {
    var l = [], da = {};
    (nur ? [nur] : antraege().filter(function (T) { return !beendet[T.antrag]; })).forEach(function (T) {
      var liste = FP().familie(liesFehlende(T), c.akte);
      var ohne = liste.filter(function (x) { return x.id === 'keinKind'; }); if (ohne.length) liste = ohne; else liste = liste.concat(entwurfOffen(T)); // kein Antrag möglich: erklären, nichts weiter fragen
      var zu = {}; liste.forEach(function (x) { var q = frage(T, x); if (q && typeof q.verdeckt === 'function') (q.verdeckt(kontext(c.akte, x)) || []).forEach(function (id) { zu[id + '/' + x.person] = true; }); }); // erst nach diesem Bündel an der Reihe
      liste.forEach(function (x) {
        if (zu[x.id + '/' + x.person]) return;
        var y = x, e = eintrag(T, y), alt = da[e.key]; if (alt) { if (y.grund && !alt.x.grund) alt.x = y; if (!y.weiter) delete alt.x.weiter; if (alt.fuer.indexOf(T) < 0) alt.fuer.push(T); return; } e.x = Object.assign({}, y); e.fuer = [T]; da[e.key] = e; l.push(e);
      });
    });
    if (l.some(function (e) { return e.x.id === 'anschrift' && anschrift(e.x); })) l = l.filter(function (e) { return !(anschrift(e.x) && !/^(anschrift|tel|wohnland)$/.test(e.x.id)); }); // eine Frage nach der ganzen Anschrift genügt
    var gleiche = {}; l = l.filter(function (e) { if (!e.q || !e.q.buendel) return true; var k = kontext(c.akte, e.x), t = e.seite + txt(wert(e.q.text, k)) + JSON.stringify(wert(e.q.wahl, k)); if (gleiche[t]) return false; return (gleiche[t] = true); });
    // Offen, ob noch derselbe Mensch auf einer Karte steht: erst diese Frage, für alle Anträge; vorher nichts anderes fragen, zeigen oder auf die Karte schreiben
    var pf = l.filter(personFrage); if (pf.length) l = pf.filter(function (e) { return e.x.id !== 'person' || !pf.some(function (y) { return y.x.id === 'personGewechselt' && y.x.person === e.x.person; }); });
    var platz = {}, n = 0; Object.keys(G().seiten).forEach(function (s) { platz['*' + s] = n++; }); antraege().forEach(function (T) { Object.keys(T.seiten || {}).forEach(function (s) { if (!hatSeite(G(), s)) platz[T.antrag + '*' + s] = n++; }); });
    var rang = function (e) { var p = platz['*' + e.x.seite]; if (p === undefined) p = platz[e.T.antrag + '*' + e.x.seite]; return p === undefined ? 9999 : p; }, folge = Object.keys(G().fragen);
    l.forEach(function (e, i) { e.rang = rang(e); e.nr = hatSeite(G(), e.x.seite) && folge.indexOf(e.x.id) >= 0 ? folge.indexOf(e.x.id) - 1000 : e.q && e.q.zuerst ? i - 500 : i; if (/\/stand$/.test(e.seite)) e.rang = Math.min.apply(null, l.filter(function (y) { return y.T === e.T && !hatSeite(G(), y.x.seite); }).map(rang)) - 0.5; }); // veraltet: erst diese eine Frage
    return l.sort(function (a, b) { return a.rang - b.rang || (a.ziel == null ? -1 : a.ziel) - (b.ziel == null ? -1 : b.ziel) || a.nr - b.nr; });
  }
  function still(e) { var k = kontext(c.akte, e.x); return !!wert(e.q.ersteMalStill, k) && !(e.q.zeigt && (e.q.zeigt(k) || []).length); }
  // „Stimmt das noch?“ beim ersten Mal still bestätigen, wenn noch gar nichts gespeichert ist; Angaben aus einem anderen Antrag und Veraltetes zeigt SoLo immer
  function vorbereiten() {
    for (var n = 0; n < 12; n++) {
      var l = offen().filter(function (e) { return e.q && e.q.art === 'stand' && !e.x.grund && !hinweis(e) && still(e); }); if (!l.length) return;
      l.forEach(function (e) { e.q.setz(kontext(c.akte, e.x), true); });
    }
  }
  function personFrage(e) { return (e.x.id === 'personGewechselt' || e.x.grund === 'personenwechsel') && !!e.q; }
  function personOffen() { return PS().unklar(c.akte).length > 0; }
  function gueltigOffen(nur) { return offen(nur).filter(function (e) { return !hinweis(e); }); }
  function zuFragen() { return offen().filter(function (e) { return hinweis(e) ? !gesehen[hinweisKey(e)] : personFrage(e) || (!weg[e.key] && (!!e.q || kindFehlt(e))); }); }
  // Kein Kind da: Haushaltsseite, außer die Tabelle hat eine eigene Kinder-Liste (Kindergeld: auch Kinder, die nicht hier leben)
  function kindFehlt(e) { return e.x.id === 'kind' && e.x.seite === 'haushalt' && ((e.T.fragen || {}).kind || {}).art !== 'liste'; }

  // ---------- Speichern ----------
  // Antworten einer Fragen-Seite gelten erst mit „Weiter“. Bis dahin steht in der gespeicherten Akte der Stand vor der Seite und daneben ein Entwurf (akte.fragenEntwurf),
  // damit beim Schließen der App nichts verloren geht und nichts Ungeprüftes als Antwort zählt. Der Rechenteil arbeitet auf der Seite schon mit den neuen Antworten (Folgefragen, Widersprüche)
  function sichern() {
    ergebnis = {}; lauf++; if (!c.speichern) return; if (!S || !S.vorher) { c.speichern(c.akte); return; }
    var a = JSON.parse(S.vorher), d = a.fragenEntwurf = a.fragenEntwurf || {}; entwurfMerken(d); c.speichern(a);
  }
  // Bündel („Was ist in deiner Miete schon enthalten?“): offen ist mal die eine, mal die andere Teilfrage. Der Entwurf hängt an der ersten, sonst wäre nach „Zurück“ nur ein alter Teil da (Fund 28.12.2026)
  function entwurfKey(e) { var o = fuerAkte(e); if (e.q && e.q.buendel && e.T.fragen) o.id = Object.keys(e.T.fragen).filter(function (id) { return e.T.fragen[id] === e.q; })[0] || o.id; return e.T.antrag + JSON.stringify(o); }
  // Fragen „Für wen?“ haben als Wert die Nummer der Person. Im Entwurf steht stattdessen ihre Kennung („@p3“), sonst wäre nach dem Entfernen einer Person die falsche angekreuzt
  function istPersonenwahl(q, k) {
    if (!/^(wahl|mehr|person)$/.test(q.art)) return false; var l = (wert(q.wahl, k) || []).filter(function (x) { return /^\d+$/.test(String(x[0])); }), pp = k.a.personen || [];
    return l.length > 0 && l.every(function (x) { var i = +x[0]; return i < pp.length && (!i || x[1] === rufname(k.a, i) || x[1] === vorname(k.a, i) || /ohne Namen|^Diese Person$|^Ja$/.test(x[1])); });
  }
  function alsKennung(e, d) { var k = kontext(c.akte, e.x), ids = function (v) { return /^\d+$/.test(String(v)) ? '@' + ((c.akte.personen[+v] || {}).id || '?') : v; }; if (d.wert === undefined || !istPersonenwahl(e.q, k)) return d; return { wert: Array.isArray(d.wert) ? d.wert.map(ids) : ids(d.wert) }; }
  function ausKennung(d) {
    var weg = false, nr1 = function (v) { if (!/^@/.test(String(v))) return v; var i = (c.akte.personen || []).map(function (p) { return p.id; }).indexOf(String(v).slice(1)); if (i < 0) weg = true; return String(i); };
    if (d.wert === undefined) return d; if (Array.isArray(d.wert) && !/@/.test(d.wert.join())) return d; var v = Array.isArray(d.wert) ? d.wert.map(nr1).filter(function (x) { return x !== '-1'; }) : nr1(d.wert); return weg && !(Array.isArray(v) && v.length) ? null : { wert: v };
  }
  function notieren(e, v) { var k = kontext(c.akte, e.x), ke = keineVon(e.q); if (S && S.vorher) S.neu[entwurfKey(e)] = { e: e, d: alsKennung(e, v === null ? { keine: !!(ke && ke.ist(k)) } : { wert: v }) }; }
  function eintragen(e, d) { d = ausKennung(d); if (!d) return; var k = kontext(c.akte, e.x), ke = keineVon(e.q); if (d.wert === undefined) { if (ke) ke.setz(k, !!d.keine); } else antworten(e, k, kopie(d.wert)); }
  // „Hat sich deine Wohnung geändert?“ gilt gleich für alle Anträge
  function antworten(e, k, v) { A().wohnungErste(k.a, function () { if (V().umzugsfrage(e.x)) V().umzug(k.a, e.T, v, k.tag, function () { e.q.setz(k, v); }); else e.q.setz(k, v); }); }
  // Folgefragen gleich unter das Angetippte: Vergleich dessen, was vor und nach der Antwort offen ist (auch von anderen Seiten, gleiche Person).
  // Schaltet eine Antwort viel frei („Ja, beantragen“), ist das ein neues Thema und kommt auf eigene Seiten
  var MAX_FOLGE = 4, MAX_SEITE = 10; // mit Folgefragen; was nicht mehr passt, kommt auf die nächste Seite
  function folgenSuchen(e, tun) {
    if (!S || !S.vorher || !/^(jn|wahl|mehr|person)$/.test(e.q.art)) { tun(); return; } var vor = {}; offen().forEach(function (y) { vor[y.key] = true; }); var alt = werte(e); tun();
    var neu = offen().filter(function (y) { return !vor[y.key] && !!y.q && y.q.art !== 'stand' && !kindFehlt(y) && !hinweis(y) && y.ziel === e.ziel && y.T === e.T && bedienbar(y.q, kontext(c.akte, y.x)); }), jetzt = werte(e), dazu = jetzt.filter(function (v) { return alt.indexOf(v) < 0; });
    neu = neu.filter(function (y) { return !S.liste.some(function (z) { return z.key === y.key || (y.x.grund && z.ziel === y.ziel && z.T === y.T && frageWort(z) === frageWort(y)); }); }); /* Widerspruch zu genau dieser Frage: nach „Weiter“ auf eigener Seite mit dem Grund, nie dieselbe Frage zweimal untereinander (Test [laien-formulare]) */ if (!neu.length || neu.length > MAX_FOLGE * Math.max(1, dazu.length) || S.liste.filter(function (z) { return gilt(S, z); }).length + neu.length > MAX_SEITE) return;
    neu.forEach(function (y) { var ende = y.x.id.split(':').pop(); y.unter = { key: e.key, wert: jetzt.indexOf(ende) >= 0 ? ende : dazu.length ? dazu[dazu.length - 1] : jetzt[jetzt.length - 1] }; S.bekannt.push(y.key); S.liste.push(y); });
    neu.forEach(entwurfLaden);
  }
  function frageWort(e) { return e.q ? txt(wert(e.q.text, kontext(c.akte, e.x))) : e.key; }
  function werte(e) { var v = e.q.lies(kontext(c.akte, e.x)); return leer(v) ? [] : (Array.isArray(v) ? v : [v]).map(String); }
  // Folgefrage nur zeigen, solange die auslösende Antwort noch gewählt ist
  function gilt(s, e) { if (!e.unter) return true; var o = s.liste.filter(function (y) { return y.key === e.unter.key; })[0]; return !!o && gilt(s, o) && werte(o).indexOf(e.unter.wert) >= 0; }
  function entwurfLaden(e) { var n = entwurfKey(e), d = (c.akte.fragenEntwurf || {})[n]; if (!d || !e.q || !e.q.setz || S.neu[n] || e.x.id === 'personGewechselt') return; try { S.neu[n] = { e: e, d: d }; folgenSuchen(e, function () { eintragen(e, d); }); } catch (_) { /* Entwurf passt nicht mehr */ } }
  function ersetze(o, neu) { Object.keys(o).forEach(function (f) { delete o[f]; }); Object.assign(o, neu); }
  // Seite öffnen; Seite mit „Weiter“ übernehmen; Seite ohne „Weiter“ verlassen
  function beginnen(s) { if (s.art !== 'fragen') return; s.vorher = JSON.stringify(c.akte); s.neu = {}; s.liste.slice().forEach(entwurfLaden); }
  // Ohne Speichern zurück auf den Stand, der auch gespeichert ist (Blatt zu, Vorgang gewechselt)
  // Ein „Ja, andere Person“ ohne „Weiter“ wird nicht gemerkt: Beim nächsten Öffnen steht die Frage wieder da und gilt für den Namen, der dann dasteht
  function entwurfMerken(d) { Object.keys(S.neu).forEach(function (n) { if (S.neu[n].e.x.id !== 'personGewechselt') d[n] = S.neu[n].d; }); }
  function ruhen() { if (!c || !S || !S.vorher) return; var a = JSON.parse(S.vorher), d = a.fragenEntwurf = a.fragenEntwurf || {}; entwurfMerken(d); if (!Object.keys(d).length) delete a.fragenEntwurf; ersetze(c.akte, a); S.vorher = null; S.neu = {}; }
  function uebernehmen(s) { var d = c.akte.fragenEntwurf || {}; Object.keys(s.neu || {}).forEach(function (n) { delete d[n]; merken(s.neu[n].e); }); if (!Object.keys(d).length) delete c.akte.fragenEntwurf; s.vorher = null; s.neu = {}; sichern(); }
  // Ausdrücklich Beantwortetes bleibt, Listen zum Ankreuzen nicht: Dort hieße das Nichtangekreuzte „nein“. Sie warten als Entwurf
  function verlassen(s) {
    if (!s || !s.vorher) return; if (!Object.keys(s.neu).length) { var d0 = JSON.parse(s.vorher); s.vorher = null; ersetze(c.akte, d0); return; } var l = s.neu, a = JSON.parse(s.vorher), d = a.fragenEntwurf = a.fragenEntwurf || {}; ersetze(c.akte, a); s.vorher = null; s.neu = {};
    Object.keys(l).forEach(function (n) { var e = l[n].e; if (e.x.id === 'personGewechselt') { delete d[n]; return; } /* „andere Person“ gilt erst mit „Weiter“ */ if (e.q.buendel || e.q.art === 'mehr' || angefangen(e, l[n].d.wert).length) { d[n] = l[n].d; return; } delete d[n]; try { eintragen(e, l[n].d); merken(e); } catch (_) { d[n] = l[n].d; } }); if (!Object.keys(d).length) delete c.akte.fragenEntwurf; sichern();
  }
  // „Andere Wohnung?“, „Andere Krankenkasse?“ räumen auf und lassen sich nicht zurücklesen. Umentscheiden heißt deshalb: Stand vor der Seite, alle anderen Antworten der Seite noch einmal, dann die neue
  function einmalig(e) { return e.x.id === 'umgezogen' || e.x.id === 'personGewechselt' || /^gleich:/.test(e.x.id); }
  function neuAufsetzen(e) { var l = S.neu, k = entwurfKey(e); ersetze(c.akte, JSON.parse(S.vorher)); Object.keys(l).forEach(function (n) { if (n !== k) try { eintragen(l[n].e, l[n].d); } catch (_) { /* passt nicht mehr */ } }); }
  // Eine Antwort kreuzt auch in einer Liste auf derselben Seite etwas an („Gehen Beiträge ab?“ → Sozialversicherung): Der wartende Entwurf der Liste geht mit, sonst nähme er die Antwort nach „Zurück“ wieder weg
  function listenStand(e) {
    var l = !S || !S.vorher ? [] : Object.keys(S.neu).filter(function (n) { return n !== entwurfKey(e) && S.neu[n].e.q.art === 'mehr' && S.neu[n].d.wert !== undefined; }), lies = function (n) { var y = S.neu[n].e; return y.q.lies(kontext(c.akte, y.x)); }, vor = l.map(function (n) { return JSON.stringify(lies(n)); });
    return function () { l.forEach(function (n, i) { var w = S.neu[n] && lies(n); if (Array.isArray(w) && JSON.stringify(w) !== vor[i]) S.neu[n].d = alsKennung(S.neu[n].e, { wert: kopie(w) }); }); };
  }
  function setzen(e, v) {
    var vor = JSON.stringify(privat); if (einmalig(e) && S && S.vorher && S.neu[entwurfKey(e)]) neuAufsetzen(e); var mit = listenStand(e); folgenSuchen(e, function () { antworten(e, kontext(c.akte, e.x), v); }); mit(); if (S && S.vorher) notieren(e, v); else merken(e); sichern(); if (JSON.stringify(privat) !== vor && c.speichernPrivat) c.speichernPrivat(kopie(privat));
  }
  // Kürzel einer Frage für die Akte (nie die Antwort); Personen über ihre Kennung, nicht über die Reihenfolge
  function fuerAkte(e) {
    var o = {}, id = function (i) { return ((c.akte.personen || [])[i] || {}).id || ''; }; Object.keys(e.x).forEach(function (f) { if (!/^(angefangen|grund|weiter|monate|name|kind|wen|ausweg|form|ids)$/.test(f)) o[f] = f === 'person' || f === 'stamm' ? id(e.x[f]) : e.x[f]; }); if (e.frei) o.frei = e.frei; return o;
  }
  function merken(e) {
    var o = fuerAkte(e);
    var g = c.akte.gefragt = c.akte.gefragt || {}, l = g[e.T.antrag] = g[e.T.antrag] || [], s = JSON.stringify(o); if (!l.some(function (y) { return JSON.stringify(y) === s; })) l.push(o);
  }
  function gemerkt(T) {
    var ids = (c.akte.personen || []).map(function (p) { return p.id; });
    return (((c.akte.gefragt || {})[T.antrag]) || []).map(function (o) { var x = Object.assign({}, o), gut = true; ['person', 'stamm'].forEach(function (f) { if (x[f] === undefined) return; x[f] = ids.indexOf(x[f]); if (x[f] < 0) gut = false; }); return gut ? x : null; }).filter(Boolean);
  }

  // ---------- Meine Angaben: alle beantworteten Fragen, die für den Antrag gelten ----------
  // Ob eine Antwort gilt, weiß nur der Rechenteil: Auf einer Kopie wird sie geleert; nennt fehlende() sie dann, gehört sie dazu
  function angaben(T) {
    var a0 = c.akte, aus = [], da = {}, text = JSON.stringify(a0), gleich = gemerkteAngaben[T.antrag]; if (gleich && gleich.text === text) return gleich.liste;
    var vorher = {}, alt = privat; privat = kopie(privat);
    var kennung = function (x) { return JSON.stringify([x.id, x.person == null ? '' : x.person, x.stamm == null ? '' : x.stamm, x.wer || '', x.bereich || '', x.elternteil || '', x.bei || '', x.teil || '', x.nr == null ? '' : x.nr]); };
    // Steht die Angabe im Vordruck, Blatt oder Brief, obwohl der Rechenteil sie nicht verlangt? Dann ändert sich das Ergebnis, wenn sie fehlt oder anders lautet
    var druck0 = null, steht = function (x, q) {
      if (druck0 === null) druck0 = druck(T, JSON.parse(text)); if (!druck0) return false; var v = null, probe = function (tun) { var a = JSON.parse(text); try { tun(a, kontext(a, x)); return druck(T, a) !== druck0; } catch (_) { return false; } };
      return probe(function (a, k) { v = q.lies(k); q.setz(k, Array.isArray(v) ? [] : ''); }) || (/^(jn|wahl)$/.test(q.art) && probe(function (a, k) { var o = q.art === 'jn' ? ['ja', 'nein'] : (wert(q.wahl, k) || []).map(function (w) { return w[0]; }); q.setz(k, o.filter(function (w) { return String(w) !== String(v); })[0]); }));
    };
    try {
      liesFehlende(T, JSON.parse(text)).forEach(function (x) { vorher[kennung(x)] = true; });
      var proben = gemerkt(T), pers = [null].concat((a0.personen || []).map(function (p, i) { return i; }));
      Object.keys(G().fragen).concat(Object.keys(T.fragen || {})).filter(function (id, i, l) { return l.indexOf(id) === i; }).forEach(function (id) { pers.forEach(function (i) { proben.push(i == null ? { id: id } : { id: id, person: i }); }); });
      // Frage gilt für den ganzen Haushalt: einmal zeigen, nicht noch einmal je Person. Dasselbe Kürzel kann aber auch je Person etwas anderes meinen (Mehrbedarf des Kindes, Geburtstage der Kinder beim Elterngeld).
      // Deshalb zählt nur, ob das Leeren mit und ohne Person genau dieselbe Stelle der Akte ändert
      var ganz = {}, geleert = function (q, x) { try { var a = JSON.parse(text), k = kontext(a, x); q.setz(k, Array.isArray(q.lies(k)) ? [] : ''); if (typeof q.keine === 'object' && keineVon(q)) keineVon(q).setz(k, false); return JSON.stringify(a); } catch (_) { return ''; } }, vorherText = JSON.stringify(JSON.parse(text));
      var schonGanz = function (x, q) { var g = ganz[x.id]; if (!g || x.person == null) return false; var ohne = geleert(q, g), mit = geleert(q, x); return !!ohne && ohne === mit && ohne !== vorherText; };
      // Eine Frage ohne Person kann eine bestimmte Person meinen (Elterngeld „geb“ = das Kind, um das es geht). Auf den gemeinsamen Seiten stünde sie sonst bei „du“ und verdrängte dort die eigene Angabe
      var gehoert = function (q, x) { var ohne = geleert(q, x); if (!ohne || ohne === vorherText) return null; var l = (a0.personen || []).map(function (p, i) { return i; }).filter(function (i) { return geleert(q, Object.assign({}, x, { person: i })) === ohne; }); return l.length === 1 ? l[0] : null; };
      var lese = JSON.parse(text); // Kopie nur zum Nachsehen; geändert wird je Probe eine eigene
      proben.forEach(function (x0) {
        try {
          if (x0.frei) { var fq = freieFrage(T, x0.frei, x0.id), fe = fq && eintrag(T, Object.assign({}, x0), fq); if (fe && !da[fe.key] && !leer(fq.lies(kontext(c.akte, fe.x)))) { fe.frei = x0.frei; da[fe.key] = true; aus.push(fe); } return; }
          var a = lese, x = Object.assign({}, x0), q = (T.fragen || {})[x.id] || frage(T, x); if (!q || q.art === 'stand' || q.nurNeu || x.id === 'personGewechselt' || (x.id === 'kind' && q.art === 'liste') || !q.lies || !q.setz || (q.buendel === 'haushalt' && x.person != null) || schonGanz(x, q)) return;
          if (x.person == null && x.stamm == null && !x.wer && !x.bereich && G().fragen[x.id] === q && !HAUS.test(x.id)) return;
          var k = kontext(a, x), ke = keineVon(q); if (q.wenn && !q.wenn(k)) return; if (!beantwortet({ q: q }, k)) return; if (vorher[kennung(x)]) { if (x.person == null) ganz[x.id] = Object.assign({}, x); return; } a = JSON.parse(text); k = kontext(a, x); var tief = !!q.buendel, ids = tief ? Object.keys(T.fragen).filter(function (id) { return T.fragen[id] === q; }) : [x.id === 'anschrift' ? 'str' : x.id], neu = null;
          var suche = function () { return liesFehlende(T, a).filter(function (y) { return !y.weiter && !vorher[kennung(y)] && (kennung(y) === kennung(x) || (tief && (ids.indexOf(y.id) >= 0 || !!T.buendeln) && (q.buendel === 'haushalt' || y.person === x.person)) || (T.buendeln && q.art === 'mehr' && y.person === x.person)); })[0]; };
          if (!tief) { q.setz(k, ke && ke !== q.keine ? [{}] : Array.isArray(q.lies(k)) ? [] : ''); if (ke && typeof q.keine === 'object') ke.setz(k, false); neu = suche(); } if (!neu) { a = JSON.parse(text); ids.forEach(function (id) { loesche(a, id.split(':').pop()); }); neu = suche(); } if (!neu && steht(x, q)) neu = Object.assign({ seite: seiteVon(T, x.id) }, x); if (!neu) return; if (neu.person == null && hatSeite(G(), neu.seite)) { var j = gehoert(q, x); if (j != null) neu = Object.assign({}, neu, { person: j }); }
          var sauber = Object.assign({}, neu, { id: neu.id === x.id || tief ? neu.id : x.id }); delete sauber.grund; var e = eintrag(T, sauber, q); if (da[e.key]) return; da[e.key] = true; if (x.person == null) ganz[x.id] = Object.assign({}, x); e.fuer = [T]; aus.push(e);
        } catch (_) { /* Frage passt nicht zu dieser Person */ }
      });
      // Versichertennummer der Pflegekasse: beim Pflegegrad gefragt, steht aber auch im Ausweis-Antrag
      tabellen().forEach(function (P) {
        var q = P.antrag === 'pflegegrad' && T.antrag !== 'pflegegrad' ? P.fragen.vnr : null; if (!q) return;
        (a0.personen || []).forEach(function (p, i) { try { var x = { id: 'vnr', seite: Object.keys(P.seiten).filter(function (z) { return !hatSeite(G(), z) && !hatSeite(T, z); })[0], person: i }, e; if (!txt((p.pg || {}).vnr) || !x.seite || !steht(x, q)) return; e = eintrag(T, x, q); if (da[e.key]) return; da[e.key] = true; e.fuer = [T]; aus.push(e); } catch (_) { /* nicht im Antrag */ } });
      });
      // Offenes, das schon einen (ungültigen oder widersprüchlichen) Wert hat, ebenfalls zeigen
      gueltigOffen(T).forEach(function (e) { try { if (e.q && e.q.art !== 'stand' && e.q.lies && !da[e.key] && !leer(e.q.lies(kontext(c.akte, e.x)))) { da[e.key] = true; aus.push(e); } } catch (_) { /* nichts zu zeigen */ } });
    } finally { privat = alt; }
    if (T.ruht) aus = aus.filter(function (e) { return !T.ruht(kontext(a0, e.x)); });
    var gleiche = {}; aus = aus.filter(function (e) { if (!e.q.buendel) return true; var k = kontext(a0, e.x), t = e.seite + txt(wert(e.q.text, k)) + JSON.stringify(wert(e.q.wahl, k)); if (gleiche[t]) return false; return (gleiche[t] = true); });
    // „Nein“ weglassen, wenn eine gezeigte Sammelfrage derselben Person genau diese Frage abdeckt; einzeln gegebene „Nein“ bleiben sichtbar
    var einzeln = {}; gemerkt(T).forEach(function (x) { einzeln[kennung(x)] = true; });
    var sammel = aus.filter(function (e) { return e.q.art === 'mehr'; }).map(function (e) { return { ziel: e.ziel, werte: (wert(e.q.wahl, kontext(a0, e.x)) || []).map(function (w) { return String(w[0]); }) }; });
    if (T.buendeln && sammel.length) aus = aus.filter(function (e) { var k = kontext(a0, e.x), id = e.x.id.split(':').pop(); return e.q.art === 'mehr' || klartext(e.q, k, e.q.lies(k)) !== 'Nein' || einzeln[kennung(e.x)] || !sammel.some(function (b) { return b.ziel === e.ziel && b.werte.indexOf(id) >= 0; }); });
    var ord = Object.keys(G().seiten).concat(Object.keys(T.seiten || {})); var folge = Object.keys(G().fragen); aus = aus.map(function (e, i) { e.nr = hatSeite(G(), e.x.seite) && folge.indexOf(e.x.id) >= 0 ? folge.indexOf(e.x.id) - 1000 : i; return e; }).sort(function (x, y) { return ord.indexOf(x.x.seite) - ord.indexOf(y.x.seite) || (x.ziel == null ? -1 : x.ziel) - (y.ziel == null ? -1 : y.ziel) || x.nr - y.nr; }); gemerkteAngaben[T.antrag] = { text: text, liste: aus }; return aus;
  }
  var HAUS = /^(wohnen|personenWohnung|pauschal|grundmiete|nebenkosten|heizkosten|pauschalmiete|sonstigeKosten|sonstigerBetrag|warmwasser)$/; // gemeinsame Fragen ohne Person
  function druck(T, a) { var N = V().fuer(T), e = umgebung(T, a); try { var l = N.formulare(e); return JSON.stringify([l.map(function (x) { return [x.vordruck, x.person, x.vordruck ? N.eintraege(e, x) : 0]; }), N.schreiben(e), N.blatt(e)]); } catch (_) { return ''; } }
  function seiteVon(T, id) { return /^(vor|nach|geb|geburtsort|geburtsland|staat|geburtsname|str|nr|plz|ort|tel|anschrift|wohnland)$/.test(id) ? 'person' : /^(familienstand|getrenntSeit|familienstandSeit|beziehung|geschwisterArt)$/.test(id) ? 'familie' : { kasse: 'kasse', erwerb: 'arbeit', brutto: 'brutto', wohnen: 'wohnen', personenWohnung: 'wohnen', warmwasser: 'heizung' }[id] || (HAUS.test(id) ? 'miete' : Object.keys(T.seiten || {}).filter(function (z) { return !hatSeite(G(), z); })[0] || 'person'); }
  // Auf der Kopie überall löschen: für Sammelfragen, die sich nicht auf „offen“ zurückstellen lassen
  function loesche(o, id) { if (!o || typeof o !== 'object') return; if (!Array.isArray(o)) delete o[id]; Object.keys(o).forEach(function (f) { loesche(o[f], id); }); }
  function beschriftung(q, k, v) { var w = (wert(q.wahl, k) || []).filter(function (y) { return String(y[0]) === String(v); })[0]; var i = (k.a.personen || []).map(function (p) { return p.id; }).indexOf(v); if (w) return w[1] !== 'Diese Person' ? w[1] : i > 0 ? umschreibung(k.a, i) : +v > 0 && (k.a.personen || [])[+v] ? umschreibung(k.a, +v) : w[1]; return i >= 0 ? umschreibung(k.a, i) : txt(v); }
  function klartext(q, k, v) {
    if (q.lies && q.setz && q.art === 'liste' && keineVon(q) && keineVon(q).ist(k)) return keineVon(q).text; if (v === WEISS) { var ws = wert(q.weiss, k); return typeof ws === 'string' ? ws : 'Weiß ich nicht'; } if (q.art === 'jn') return v === 'ja' ? 'Ja' : v === 'nein' ? 'Nein' : txt(v); if (q.art === 'wahl' || q.art === 'person') return beschriftung(q, k, v);
    if (q.art === 'mehr') return (v || []).map(function (y) { return beschriftung(q, k, y); }).join(', '); if (q.art === 'betrag') return (A().betrag(v) || txt(v)) + ' Euro';
    if (q.art === 'liste') return (v || []).map(function (z) { var kk = Object.assign({}, k, { eintrag: z }); return Object.keys(q.felder).filter(function (f) { return !leer(z[f]) && (!q.felder[f].wenn || q.felder[f].wenn(kk)); }).map(function (f) { var t = klartext(q.felder[f], kk, z[f]), n = q.max === 1 ? txt(wert(q.felder[f].text, kk)) : ''; if (q.felder[f].art === 'jn') return txt(wert(q.felder[f].text, kk)) + ' ' + t; return n && !/\?$/.test(n) ? n + ': ' + t : t; }).join(', '); }).filter(Boolean).join('; ');
    return txt(v);
  }
  // Übersicht eines Antrags: zuerst, wer zum Haushalt gehört, dann alle Angaben. Was hier steht, gilt nach „Ja, das stimmt so“ als gesehen
  function uebersicht(T) {
    var a = c.akte, leute = (a.personen || []).slice(1).map(function (p, i) { return [umschreibung(a, i + 1), ({ partner: 'Partnerin oder Partner', kind: 'Kind' }[p.rolle] || 'Andere Person') + (V().woanders(p) ? ', lebt nicht bei dir' : '')]; });
    return (leute.length ? [{ key: 'leute', titel: 'Wer zu dir gehört', liste: [], zeilen: leute }] : []).concat(gruppen(angaben(T)).map(function (g) { g.zeilen = g.liste.map(function (e) { var k = kontext(a, e.x); return [txt(wert(e.q.text, k)), klartext(e.q, k, e.q.lies(k))]; }); return g; }));
  }
  // Ankreuzfrage: was nicht angekreuzt ist (vor „Weiter“ standen alle Punkte da), für das Lese-Blatt. Bei „Weiß ich nicht“ oder „Nichts davon“ sagt die Antwort schon alles
  function nichtAngekreuzt(e) {
    var q = e.q, k = kontext(c.akte, e.x), v = q.art === 'mehr' ? q.lies(k) : null; if (!Array.isArray(v) || v.some(function (y) { return y === WEISS || istAllein(q, y); })) return []; v = v.map(String);
    var l = (wert(q.wahl, k) || []).filter(function (y) { return y[0] !== WEISS && !istAllein(q, y[0]) && v.indexOf(String(y[0])) < 0; }), art = function (text, nie) { var t = l.filter(function (y) { return !!(q.nie && q.nie(k, y[0])) === nie; }).map(function (y) { return beschriftung(q, k, y[0]); }); return t.length ? text + t.join(', ') : ''; };
    return [art('Nicht angekreuzt: ', false), art('Noch offen: ', true)].filter(Boolean); // q.nie: Für diese Person hat noch niemand geantwortet („Für wen …?“, später dazugekommen)
  }
  // Gruppen gleicher Seite: [{ key, titel, liste }]
  function gruppen(l) { var aus = [], da = {}; l.forEach(function (e) { var g = da[e.seite]; if (!g) { g = da[e.seite] = { key: e.seite, titel: titel(e), liste: [] }; aus.push(g); } g.liste.push(e); }); return aus; }
  function stand(g) { return g.key + JSON.stringify(g.zeilen || '') + JSON.stringify(g.liste.map(function (e) { var k = kontext(c.akte, e.x); return [e.x.id, e.q.lies(k), !!(keineVon(e.q) && keineVon(e.q).ist(k))]; })); }

  // ---------- Überschrift ----------
  function titel(e, ohneName) {
    if (anschrift(e.x)) return e.ziel < 0 ? 'Der andere Elternteil: Anschrift' : c.akte.personen.length > 1 ? 'Wo wohnt ihr?' : 'Wo wohnst du?';
    var T = e.T, s = hatSeite(G(), e.x.seite) && !(e.x.seite === 'haushalt' && hatSeite(T, 'haushalt')) ? G().seiten[e.x.seite] : (T.seiten || {})[e.x.seite] || tabellen().concat(antraege()).map(function (y) { return (y.seiten || {})[e.x.seite]; }).filter(Boolean)[0] || {};
    var i = anschrift(e.x) && e.ziel >= 0 ? 0 : e.ziel, x = i == null || i < 0 ? e.x : Object.assign({}, e.x, hatSeite(G(), e.x.seite) ? { person: i, stamm: undefined } : {}), t = txt(wert(s.titel, kontext(c.akte, x))) || T.name;
    if (i == null) return t; if (ohneName) return t; if (i < 0) return 'Der andere Elternteil: ' + t; var n = i ? umschreibung(c.akte, i) : ''; return i && t.indexOf(n) < 0 && c.akte.personen.length > 1 ? n + ': ' + t : t;
  }

  // ---------- Antwortfelder ----------
  function hilfetext(w, q, k, ids) { var h = txt(wert(q.hilfe, k)); if (!h) return; var p = el('p', 'aw-klein', h); p.id = 'af' + (++nr); ids.push(p.id); w.appendChild(p); }
  function unmoeglich(v) { var m = /^\s*(\d{1,2})\.(\d{1,2})\.(\d{4})\s*$/.exec(String(v || '')), d = m && new Date(+m[3], m[2] - 1, +m[1]); return !!m && (d.getMonth() !== m[2] - 1 || d.getDate() !== +m[1]); }
  function fehlerplatz(w, ids) { var p = el('p', 'aw-klein aw-falsch'); p.id = 'af' + (++nr); p.setAttribute('data-af-fehler', ''); ids.push(p.id); w.appendChild(p); }
  // v: gespeicherter Wert, setz(neu, Ziel des Fokus beim Neuzeichnen oder false), pfad: eindeutige Kennung für Fokus und Tests
  // Mehr als sieben Möglichkeiten: erst die häufigsten (q.oft = [Werte], sonst die ersten fünf), der Rest über „Weitere anzeigen“. Nach der Wahl bleibt nur die Antwort mit „Ändern“ stehen.
  // Beim Ankreuzen gilt Nichtangekreuztes als „nein“: Vor „Weiter“ zeigt SoLo deshalb immer erst alle Punkte (weiter()). langStand[pfad]: 'auf' = alles zeigen, 'waehlen' = neu wählen
  var LANGE = 7, OFT = 5, langStand = {};
  function istLang(q, k, l) { return /^(wahl|mehr)$/.test(q.art) && l.filter(function (x) { return x[0] !== WEISS; }).length > LANGE && !istPersonenwahl(q, k); }
  function istAllein(q, id) { return q.allein ? q.allein.indexOf(id) >= 0 : ALLEIN.test(id); }
  function haeufig(q, l) {
    var oft = (q.oft || []).map(String), da = l.filter(function (x) { return oft.indexOf(String(x[0])) >= 0; }).sort(function (x, y) { return oft.indexOf(String(x[0])) - oft.indexOf(String(y[0])); }); if (da.length < 3) da = l.filter(function (x) { return x[0] !== WEISS && !(q.art === 'mehr' && istAllein(q, x[0])); }).slice(0, OFT); return da;
  }
  function feldBauen(q, k, v, setz, pfad, frei, folge) {
    var art = q.art, ids = [], text = txt(wert(q.text, k)), w, r;
    if (/^(jn|wahl|person|mehr)$/.test(art)) {
      w = el('fieldset', 'aw-wahl'); w.setAttribute('data-af', pfad); w.appendChild(el('legend', '', text)); hilfetext(w, q, k, ids);
      var l = art === 'jn' ? [['ja', 'Ja'], ['nein', 'Nein']] : (wert(q.wahl, k) || []).slice(); var ws = wert(q.weiss, k); if (ws) l.push([WEISS, ws === true ? 'Weiß ich nicht' : ws]);
      var hat = function (x) { return art === 'mehr' ? Array.isArray(v) && v.map(String).indexOf(String(x)) >= 0 || v === x : v === x || (v != null && v !== '' && String(v) === String(x)); };
      var lang = istLang(q, k, l), alles = l, zu = lang && art === 'wahl' && !langStand[pfad] && l.some(function (x) { return hat(x[0]); }), knopfMehr = null;
      if (zu) l = l.filter(function (x) { return hat(x[0]); });
      else if (lang) {
        var vorn = haeufig(q, l), hinten = l.filter(function (x) { return vorn.indexOf(x) < 0 && x[0] !== WEISS; }), ende = l.filter(function (x) { return x[0] === WEISS; }), auf = hinten.length < 2 || langStand[pfad] === 'auf' || hinten.some(function (x) { return hat(x[0]); });
        if (!auf) { l = vorn.map(function (x) { return x.slice(0, 3); }).concat(ende); knopfMehr = hinten; w.setAttribute('data-af-verborgen', art); } else if (!l.some(function (x) { return x[3]; })) l = vorn.concat(hinten, ende);
      }
      r = el('div', 'aw-reihe' + (alles.some(function (x) { return x[2] || x[3] || String(x[1]).length > 28; }) ? ' aw-spalte' : ''));
      var aendernKnopf = function (id) { var ak = knopf('aw-link', 'Ändern', function () { langStand[pfad] = 'waehlen'; zeichnen('#' + pfad + ':' + id); }); ak.setAttribute('aria-label', 'Ändern: ' + text); ak.setAttribute('data-af-id', pfad + ':aendern'); return ak; };
      var teil = '', unter = []; l.forEach(function (x) {
        if (x[3] && x[3] !== teil) { teil = x[3]; r.appendChild(el('p', 'aw-teil', teil)); } // vierter Wert: Zwischenüberschrift
        var b = knopf('aw-chip', null, function () {
          var hier = '#' + pfad + ':' + x[0]; if (art !== 'mehr' || x[0] === WEISS) { if (art === 'wahl') delete langStand[pfad]; setz(x[0], hier); return; }
          var war = Array.isArray(v) ? v : [], allein = istAllein(q, x[0]); // Reihenfolge wie in der Liste
          setz(hat(x[0]) ? war.filter(function (y) { return String(y) !== String(x[0]); }) : allein ? [x[0]] : alles.map(function (y) { return y[0]; }).filter(function (y) { return y === x[0] || (hat(y) && !istAllein(q, y)); }), hier);
        });
        b.appendChild(el('span', '', x[1])); if (x[2]) { b.appendChild(document.createTextNode(' ')); b.appendChild(el('small', '', x[2])); } b.setAttribute('aria-pressed', String(!!hat(x[0]))); b.setAttribute('data-af-id', pfad + ':' + x[0]); r.appendChild(b); if (zu) r.appendChild(aendernKnopf(x[0]));
        var f = folge && folge(String(x[0])); if (f) { if (r.classList.contains('aw-spalte')) r.appendChild(f); else unter.push(f); }
      });
      if (knopfMehr) { var mk = knopf('aw-link aw-weitere', 'Weitere anzeigen (' + knopfMehr.length + ')', function () { langStand[pfad] = 'auf'; zeichnen('#' + pfad + ':' + knopfMehr[0][0]); }); mk.setAttribute('aria-expanded', 'false'); mk.setAttribute('data-af-id', pfad + ':weitere'); r.appendChild(mk); }
      w.appendChild(r); unter.forEach(function (f) { w.appendChild(f); }); fehlerplatz(w, ids); w.setAttribute('aria-describedby', ids.join(' ')); return w;
    }
    if (art === 'liste') return listeBauen(q, k, v, setz, pfad);
    w = el('div', 'aw-feld' + (art === 'lang' ? '' : ' aw-halb') + (q.kurz === true || art === 'zahl' || art === 'datum' || art === 'monat' ? ' aw-schmal' : '')); w.setAttribute('data-af', pfad);
    var lab = el('label', '', text + (frei ? ' (freiwillig)' : '')), n = el(art === 'lang' ? 'textarea' : 'input'); n.id = 'af' + (++nr); lab.htmlFor = n.id; if (art === 'lang') n.rows = 4; else n.type = 'text'; n.setAttribute('autocomplete', 'off'); n.setAttribute('data-af-id', pfad);
    if (art === 'datum') n.placeholder = 'TT.MM.JJJJ'; if (art === 'monat') n.placeholder = 'MM.JJJJ'; if (art === 'betrag') n.setAttribute('inputmode', 'decimal'); if (art === 'zahl' || q.ziffern) n.setAttribute('inputmode', 'numeric');
    n.value = v === WEISS && q.weiss ? '' : v == null ? '' : v; w.appendChild(lab); hilfetext(w, q, k, ids);
    if (art === 'betrag') { var z = el('div', 'aw-euro'); z.appendChild(n); z.appendChild(el('span', '', '€')); w.appendChild(z); } else w.appendChild(n);
    var weiss = null; n.addEventListener('input', function () { setz(n.value, false); w.classList.remove('fehlt'); n.removeAttribute('aria-invalid'); w.querySelector('[data-af-fehler]').textContent = ''; if (weiss) weiss.setAttribute('aria-pressed', 'false'); });
    if (art === 'datum') n.addEventListener('change', function () { if (!unmoeglich(n.value)) return; w.classList.add('fehlt'); n.setAttribute('aria-invalid', 'true'); w.querySelector('[data-af-fehler]').textContent = 'Bitte prüfe diese Antwort.'; }); // 31.02.: gleich beim Verlassen des Feldes, nicht erst viel später im Antrag
    fehlerplatz(w, ids); var wt = wert(q.weiss, k); if (wt) { weiss = knopf('aw-chip', wt === true ? 'Weiß ich nicht' : wt, function () { setz(v === WEISS ? '' : WEISS, '#' + pfad + ':' + WEISS); }); weiss.setAttribute('aria-pressed', String(v === WEISS)); weiss.setAttribute('data-af-id', pfad + ':' + WEISS); r = el('div', 'aw-reihe'); r.appendChild(weiss); w.appendChild(r); }
    n.setAttribute('aria-describedby', ids.join(' ')); return w;
  }
  // Zeilen: Der Stand auf dem Bildschirm bleibt, bis die Seite verlassen wird (leere neue Zeilen stehen noch nicht in der Akte)
  function listeBauen(q, k, v, setz, pfad) {
    var w = el('fieldset', 'aw-wahl aw-zeilen'), ids = [], eine = q.max === 1, ke = keineVon(q); w.setAttribute('data-af', pfad); w.appendChild(el('legend', '', txt(wert(q.text, k)))); hilfetext(w, q, k, ids);
    var keine = !!ke && ke.ist(k) && !(zeilenStand[pfad] || []).length, l = zeilenStand[pfad] || (zeilenStand[pfad] = (Array.isArray(v) && v.length ? kopie(v) : keine ? [] : [{}]));
    var gefuellt = function () { return kopie(eine ? l : l.filter(function (z) { return !leer1(z); })); }; // leere neue Zeilen kommen nie in die Akte
    l.forEach(function (z, i) {
      var b = el('div', 'aw-karte'); b.setAttribute('data-af-zeile', pfad + '.' + i); if (!eine && l.length > 1) b.appendChild(el('h3', '', i + 1 + '. Eintrag'));
      var warten = false; Object.keys(q.felder).forEach(function (f) {
        if (warten) return; var u = q.felder[f], kk = Object.assign({}, k, { eintrag: z }); if (u.wenn && !u.wenn(kk)) return; if (k.folge && eine && u.art === 'jn' && z[f] === 'ja') return; // in der Sammelfrage schon angekreuzt
        var fw = feldBauen(u, kk, u.lies ? u.lies(kk) : z[f], function (neu, ganz) { if (u.setz) u.setz(kk, neu); else z[f] = neu; setz(gefuellt(), ganz); }, pfad + '.' + i + '.' + f, !!wert(u.frei, kk)); if (wert(u.frei, kk)) fw.setAttribute('data-af-frei', ''); if (u.kurz === true) fw.classList.add('kurz'); b.appendChild(fw);
        if (u.art === 'wahl' && leer(u.lies ? u.lies(kk) : z[f]) && istLang(u, kk, wert(u.wahl, kk) || [])) warten = true; // lange Liste: erst wählen, dann erscheinen Betrag und Zeitraum
      });
      if (!eine && (l.length > 1 || ke || !leer1(z))) b.appendChild(knopf('aw-link', 'Entfernen', function () { l.splice(i, 1); langStand = {}; setz(gefuellt(), 'h'); })); w.appendChild(b);
    });
    var r = el('div', 'aw-reihe'), dazu; if (!eine && l.length < (q.max || 20)) { dazu = knopf('aw-plus', '+ ' + (l.length ? q.neu || 'Weiterer Eintrag' : 'Hinzufügen'), function () { l.push({}); setz(null, pfad + '.' + (l.length - 1)); }); dazu.setAttribute('data-af-id', pfad + ':neu'); r.appendChild(dazu); }
    if (ke && l.every(leer1)) { var kn = knopf('aw-chip', ke.text, function () { zeilenStand[pfad] = keine ? [{}] : []; ke.setz(k, !keine); setz(null, '#' + pfad + ':keine'); }); kn.setAttribute('aria-pressed', String(!!keine)); kn.setAttribute('data-af-id', pfad + ':keine'); r.appendChild(kn); }
    if (r.firstChild) w.appendChild(r); fehlerplatz(w, ids); w.setAttribute('aria-describedby', ids.join(' ')); return w;
  }
  function leer1(z) { return Object.keys(z).every(function (f) { return leer(z[f]); }); }
  function LeistungenBekannt0() { return typeof LeistungenBekannt !== 'undefined' ? LeistungenBekannt : require('./leistungen-bekannt.js'); }
  function grundtext(e, a) { if (e.x.bekannt) return e.x.bekannt.text; var g = e.x.grund, t = g ? (e.T.gruende || {})[g] : ''; if (t === undefined || t === '') t = G().gruende[g]; return txt(wert(t, kontext(a || c.akte, e.x))); }
  function pfadVon(e) { return e.key; }
  // Sperren und Auswahlen ohne Auswahl sind nur Text
  function bedienbar(q, k) { return !!q && !!q.art && !!q.lies && !!q.setz && !(/^(wahl|person|mehr)$/.test(q.art) && !(wert(q.wahl, k) || []).length); }
  // Zeigt lies() etwas, das noch nicht gespeichert ist (Vorschlag aus anderen Angaben)? Sichtbar Geschriebenes übernimmt „Weiter“; Ja/Nein und Auswahl muss die Person selbst antippen, sie stehen darum nicht als gewählt da
  function vorschlag(e) { try { var a = kopie(c.akte), vor = JSON.stringify(a), v = e.q.lies(kontext(a, e.x)), alt = privat, anders; if (leer(v)) return false; privat = kopie(privat); try { e.q.setz(kontext(a, e.x), kopie(v)); anders = JSON.stringify(a) !== vor; } finally { privat = alt; } return anders; } catch (_) { return false; } }
  var AUSWAHL = /^(jn|wahl|mehr|person)$/;
  // „Schon angegeben“ (src/fragen-bekannt.js): dieselbe Tatsache steht schon in einem anderen Antrag. Nur bei leeren, offenen Fragen; wer das Feld leert oder etwas anderes antwortet, sieht den Vorschlag nicht wieder.
  // Ein Wert zum Schreiben steht im Feld und gilt mit „Weiter“; Auswahl, Listen und mehrere Möglichkeiten übernimmt nur ein eigener Knopf
  var FB = function () { return typeof FragenBekannt !== 'undefined' ? FragenBekannt : node ? require('./fragen-bekannt.js') : null; };
  function schonDa(e) {
    if (!S || !S.vorher || !FB() || !e.q || e.x.grund || hinweis(e) && !e.frei || einmalig(e) || e.q.art === 'stand') return []; var k = kontext(c.akte, e.x), l, w, da = beantwortet(e, k), teils = e.q.art === 'mehr' && !!S.neu[entwurfKey(e)] && da; if (!teils && (da || S.neu[entwurfKey(e)])) return [];
    l = FB().fuerFrage(e.T, e.x, k, e.frei); if (FB().istWeg(c.akte, entwurfKey(e), l)) return []; if (!l.length || !AUSWAHL.test(e.q.art)) return l;
    if (teils) { var hat = [].concat(e.q.lies(k) || []).map(String); l = l.map(function (y) { return Object.assign({}, y, { wert: [].concat(y.wert).filter(function (z) { return hat.indexOf(String(z)) < 0; }) }); }); } // Angekreuztes bleibt, das Fehlende wird weiter genannt (auch nach „Nichts davon“)
    w = e.q.art === 'jn' ? ['ja', 'nein'] : (wert(e.q.wahl, k) || []).map(function (y) { return String(y[0]); });
    return l.map(function (y) { return e.q.art === 'mehr' ? Object.assign({}, y, { wert: [].concat(y.wert).filter(function (z) { return w.indexOf(String(z)) >= 0; }) }) : y; }).filter(function (y) { return e.q.art === 'mehr' ? y.wert.length : w.indexOf(String(y.wert)) >= 0; });
  }
  // Geleert oder verworfen: Derselbe Vorschlag kommt auch auf der nächsten Seite und nach dem Öffnen nicht wieder
  function vorschlagWeg(e) { if (!FB() || !e.q || e.q.art === 'mehr') return; var a = kopie(c.akte), k, l; try { e.q.setz(kontext(a, e.x), e.q.art === 'liste' ? [] : ''); } catch (_) { /* nur zum Lesen */ } k = kontext(c.akte, e.x); l = FB().fuerFrage(e.T, e.x, k, e.frei); if (!l.length) return; FB().merkeWeg(c.akte, entwurfKey(e), l); if (S && S.vorher) { var o = JSON.parse(S.vorher); FB().merkeWeg(o, entwurfKey(e), l); S.vorher = JSON.stringify(o); } }
  function schreibbar(e, l) { return l.length === 1 && !l[0].teile && !l[0].dazu && !l[0].knopf && !e.frei && /^(text|zahl|datum|monat|betrag)$/.test(e.q.art); }
  function schonDaBauen(w, e, k, l) {
    var von = l.map(function (y) { return y.aus; }).filter(function (y, i, z) { return z.indexOf(y) === i; }), b = el('div', 'aw-bekannt'), r = el('div', 'aw-reihe'); b.setAttribute('data-af-bekannt', e.x.id); b.appendChild(el('p', 'aw-klein', 'Schon angegeben bei „' + von.join(', ') + '“. Stimmt das noch?')); l.forEach(function (y) { if (y.fehlt) b.appendChild(el('p', 'aw-klein', 'Nicht vollständig: Angaben von ' + y.fehlt + ' fehlen noch.')); });
    if (!schreibbar(e, l)) l.forEach(function (y) {
      r.appendChild(knopf('aw-chip', 'Übernehmen: ' + klartext(e.q, k, y.wert) + (y.teile ? ' (' + y.teile + ')' : ''), function () { var v = kopie(y.wert), pf = pfadVon(e), da = zeilenStand[pf]; if (e.q.art === 'mehr') v = [].concat(e.q.lies(kontext(c.akte, e.x)) || []).filter(function (z) { return (e.q.allein || []).indexOf(z) < 0 && v.indexOf(z) < 0; }).concat(v); if (e.q.art === 'liste') { if (e.q.max === 1 && da && da[0]) v = [Object.assign({}, v[0], da[0])]; zeilenStand[pf] = kopie(v); } setzen(e, v); zeichnen('#' + pf); }));
    }); if (r.firstChild) b.appendChild(r); w.insertBefore(b, w.lastChild);
  }
  function ohneAuswahl(q, l) { return l.map(function (z) { var o = {}; Object.keys(z).forEach(function (f) { if (!q.felder[f] || !AUSWAHL.test(q.felder[f].art)) o[f] = z[f]; }); return o; }); }
  function sichtbaresSpeichern(da) {
    da.forEach(function (e) { if (!S.auf[e.key] || !bedienbar(e.q, kontext(c.akte, e.x))) return; var l = schonDa(e); if (l.length && schreibbar(e, l)) setzen(e, kopie(l[0].wert)); });
    da.forEach(function (e) { if (!S.auf[e.key] || e.x.grund || e.frei || hinweis(e) || !bedienbar(e.q, kontext(c.akte, e.x)) || AUSWAHL.test(e.q.art) || S.neu[entwurfKey(e)] || !vorschlag(e)) return; var l = zeilenStand[pfadVon(e)]; setzen(e, e.q.art === 'liste' && l ? kopie(l) : kopie(e.q.lies(kontext(c.akte, e.x)))); });
  }
  function frageBauen(e, istOffen, folge) {
    var schon = einmalig(e) && S && S.vorher ? S.neu[entwurfKey(e)] : null, k = kontext(schon ? JSON.parse(S.vorher) : c.akte, e.x); k.offen = !!istOffen; var q = e.q, w, g = grundtext(e), kasten = e.x.grund && g ? el('p', 'aw-warum', g) : null;
    if (!bedienbar(q, k) || e.x.id === 'keinKind') { w = el('div', 'aw-karte aw-offen'); w.setAttribute('data-af', pfadVon(e)); if (q) w.appendChild(el('p', '', txt(wert(q.text, k)))); if (g) w.appendChild(el('p', '', g)); if (q && txt(wert(q.hilfe, k))) w.appendChild(el('p', 'aw-klein', txt(wert(q.hilfe, k)))); return w; }
    var mit = !!e.streit && !!S.auf && !!S.auf[e.streit] && !!S.auf[e.streit].x.grund; if (kasten && S.liste.some(function (y) { return y.streit === e.key; })) kasten.textContent += ' Prüfe auch die umrandete Antwort dazu.'; w = el('div', 'aw-frage' + (kasten || mit ? ' aw-streit' : '')); if (kasten) w.appendChild(kasten);
    var bk = istOffen || e.frei ? schonDa(e) : [], v0 = q.lies(k); if (bk.length && schreibbar(e, bk)) v0 = bk[0].wert; if (istOffen && !e.x.grund && !zeilenStand[pfadVon(e)] && (AUSWAHL.test(q.art) || q.art === 'liste') && vorschlag(e)) v0 = q.art === 'liste' ? ohneAuswahl(q, v0) : undefined; if (schon) v0 = schon.d.wert; var ew = q.art === 'liste' && S && S.neu && S.neu[entwurfKey(e)]; if (ew && angefangen(e, ew.d.wert).length) v0 = ew.d.wert; k.folge = !!e.unter;
    if (/^(text|zahl|datum|monat|betrag)$/.test(q.art)) w.classList.add('aw-halb'); w.appendChild(feldBauen(q, k, v0, function (v, ganz) { if (v !== null) { if (leer(v)) vorschlagWeg(e); setzen(e, v); } else { notieren(e, null); sichern(); } if (ganz) zeichnen(ganz); }, pfadVon(e), !!e.frei, folge)); if (bk.length) schonDaBauen(w, e, k, bk);
    if (q.art === 'liste' && e.x.grund === 'widerspruch' && !e.x.bekannt && keineVon(q)) w.appendChild(knopf('aw-chip', 'Die Beträge stimmen', function () { setzen(e, kopie(q.lies(kontext(c.akte, e.x)))); zeichnen('h'); })); // Gegenstück zum Knopf „keine“
    // Widerspricht einer Angabe aus einem anderen Antrag (src/leistungen-bekannt.js): ändern oder bestätigen. Steht beides in diesem Antrag, hilft nur ändern
    if (istOffen && e.x.bekannt && !e.x.bekannt.fest) w.appendChild(knopf('aw-chip', 'Meine Antwort hier stimmt', function () { LeistungenBekannt0().bestaetigt(c.akte, e.x.bekannt); sichern(); zeichnen('h'); }));
    return w;
  }

  // ---------- Wege zwischen den Seiten ----------
  // Eingebettet im Arbeitsplatz am PC (ctx.eingebettet, src/arbeitsplatz.js): Dort steht die Übersicht daneben. Nach „Weiter“ oder „Später“ übernimmt der Arbeitsplatz, Kopf und Themenspalte entfallen.
  // Speichern, Entwurf, Bestätigungen und Sperren laufen über dieselben Wege
  function gehe(s) {
    if (s.art === 'zurueck') { verlassen(S); lauf++; S = null; verlauf = []; if (box) box.textContent = ''; c.eingebettet(); return; } if (c.eingebettet) { verlassen(S); S = null; verlauf = []; }
    verlassen(S); if (S) verlauf.push(S); lauf++; zeilenStand = {}; langStand = {}; S = geschuetzt(s); S.wer = kennungen(); beginnen(S); zeichnen('h'); }
  function kennungen() { return (c.akte.personen || []).map(function (p) { return p.id; }).join() + ','; }
  // Schluss, Blatt und Übersicht nur, wenn der Haushalt bestätigt, der Antrag möglich und jede Angabe einmal gezeigt ist – egal, auf welchem Weg man dorthin kommt
  function geschuetzt(s) {
    if (!/^(haushalt|zurueck)$/.test(s.art) && !(s.liste || []).some(personFrage) && personOffen() && !haushaltOffen()) { var pf = ersteOffene(); if (pf) return pf; }
    if (!/^(schluss|blatt|antrag)$/.test(s.art)) return s; vorbereiten(); if (haushaltOffen()) return { art: 'haushalt' }; var e = offen(s.t).filter(istEnde)[0]; if (e) return { art: 'ende', t: s.t, e: e };
    return ungeprueft(s.t).length ? { art: 'angaben', t: s.t, pruefen: true, danach: s.art !== 'schluss' ? { art: 'schluss', t: s.t } : s } : s;
  }
  // Person dazu oder weg: Nummern der Seiten im Verlauf stimmen nicht mehr. Entwürfe einer entfernten Person verschwinden mit ihr
  function haushaltNeu(id, partner) {
    weg = {}; gesehen = {}; geprueft = {}; ergebnis = {}; verlauf = []; gemerkteAngaben = {}; stelle = {}; var d = c.akte.fragenEntwurf, a = c.akte;
    if (id && d) { Object.keys(d).forEach(function (n) { if (n.indexOf('"' + id + '"') >= 0) delete d[n]; else if (JSON.stringify(d[n]).indexOf('"@' + id + '"') >= 0) { if (!Array.isArray(d[n].wert)) delete d[n]; else { d[n].wert = d[n].wert.filter(function (v) { return v !== '@' + id; }); if (!d[n].wert.length) delete d[n]; } } }); if (!Object.keys(d).length) delete a.fragenEntwurf; }
    if (id && a.gefragt) Object.keys(a.gefragt).forEach(function (n) { a.gefragt[n] = a.gefragt[n].filter(function (x) { return x.person !== id && x.stamm !== id; }); });
    // Partnerin oder Partner dazu oder weg: Der Familienstand bleibt stehen, muss aber einmal bestätigt werden
    if (partner && txt((a.personen[0] || {}).familienstand)) a.familienstandPruefen = true;
  }
  // Mehr als fünf Fragen: gleichmäßig teilen (6 → 3 und 3)
  function schritt(n) { return Math.ceil(n / Math.ceil(n / MAX)); }
  // Straße, Hausnummer, Postleitzahl und Ort einzeln (ein Antrag) und dieselben in „Wo wohnt ihr?“ (ein anderer): nie zweimal auf einer Seite, sonst bleibt beim Ändern unten die alte Anschrift stehen (Laientest 31.12.2026, Test [anschrift-einmal])
  // getippt: Frage, die die Person angetippt hat; ist es ein einzelnes Feld, bleibt es und die ganze Anschrift fällt weg
  function ohneDoppelte(l, getippt) { var einzeln = function (e) { return e.x.seite === 'person' && /^(str|nr|plz|ort)$/.test(e.x.id); }; if (getippt && einzeln(getippt)) return l.filter(function (e) { return !(e.x.id === 'anschrift' && anschrift(e.x) && (e.x.person || 0) === (getippt.x.person || 0)); }); var ganz = l.filter(function (e) { return e.x.id === 'anschrift' && anschrift(e.x); }).map(function (e) { return e.x.person || 0; }); return !ganz.length ? l : l.filter(function (e) { return !(einzeln(e) && ganz.indexOf(e.x.person || 0) >= 0); }); }
  function fragenSeite(l0, danach) {
    l0 = ohneDoppelte(l0);
    var e = l0[0], l = l0.filter(function (y) { return y.seite === e.seite; }), n = schritt(l.length); if (kindFehlt(e)) return { art: 'haushalt', kind: true, t: e.T };
    return { art: e.q && e.q.art === 'stand' ? 'stand' : 'fragen', schluessel: e.seite, seiten: [e.seite], liste: l.slice(0, n), rest: l.slice(n).concat(l0.filter(function (y) { return y.seite !== e.seite; })), bekannt: l.map(function (y) { return y.key; }), danach: danach };
  }
  // Kurze Themen derselben Person kommen zusammen auf einen Bildschirm, jedes mit eigener Überschrift: höchstens fünf Fragen und etwa eine Handylänge
  var LANG = 8;
  function laenge(e) { var q = e.q || {}, w = /^(wahl|mehr|person)$/.test(q.art) ? (wert(q.wahl, kontext(c.akte, e.x)) || []).length : 0; return q.art === 'liste' ? (q.max === 1 ? 1 + Object.keys(q.felder).length : LANG + 1) : q.art === 'lang' ? 2 : 1 + w / 4; }
  function allein(g) { var e = g[0]; return kindFehlt(e) || !e.q || e.q.art === 'stand' || g.some(function (y) { return hinweis(y) || !!y.x.grund; }); }
  function packen(l) {
    var g = [], da = {}, aus = []; l.forEach(function (e) { if (!da[e.seite]) g.push(da[e.seite] = []); da[e.seite].push(e); });
    while (g.length) {
      var p = g.shift(), n = p.length, w = p.reduce(function (x, e) { return x + laenge(e); }, 0), e0 = p[0], rest = []; if (allein(p) || n > MAX) { aus.push(p); continue; }
      g.forEach(function (x) { var e = x[0], y = x.reduce(function (z, f) { return z + laenge(f); }, 0); if (!allein(x) && !x.every(function (y) { return (y.q || {}).spaet; }) && e.ziel === e0.ziel && (e.T === e0.T || (hatSeite(G(), e.x.seite) && hatSeite(G(), e0.x.seite))) && n + x.length <= MAX && w + y <= LANG) { p = p.concat(x); n += x.length; w += y; } else rest.push(x); }); g = rest; aus.push(p);
    }
    return aus;
  }
  function packSeite(p, danach) { var s = fragenSeite(p.filter(function (e) { return e.seite === p[0].seite; }), danach), mehr = p.filter(function (e) { return e.seite !== p[0].seite; }); if (s.art !== 'fragen' || !mehr.length) return s; s.liste = p; s.bekannt = p.map(function (e) { return e.key; }); s.rest = []; mehr.forEach(function (e) { if (s.seiten.indexOf(e.seite) < 0) s.seiten.push(e.seite); }); return s; }
  function ersteOffene() { var l = packen(zuFragen()); return l.length ? packSeite(l[0]) : null; }
  function haushaltOffen() { return !A().bestaetigt(c.akte, 'haushalt', tag()) || A().haushaltWeniger(c.akte).length > 0; }
  // Kein Anspruch, soweit SoLo das sehen kann: Sperren, „keinKind“ und die in der Tabelle (ende) oder im Verzeichnis genannten Fälle. Dann eine ruhige Seite statt immer derselben Frage
  function endeText(T, x) { var t = Object.assign({}, V().fuer(T).ende, T.ende)[x.id]; return t && x.grund && (x.person == null || x.id !== 'status') ? txt(wert(t, kontext(c.akte, x))) : ''; }
  function istEnde(e) { return !hinweis(e) && (e.x.id === 'keinKind' || e.x.grund === 'sperre' || !!endeText(e.T, e.x)); }
  function endeSeite() { var e = null; antraege().forEach(function (T) { if (!e && !beendet[T.antrag]) e = offen(T).filter(istEnde)[0] || null; }); return e ? { art: 'ende', t: e.T, e: e } : null; }
  function endeZeigen(s) {
    kopf(); var e = s.e, T = s.t, k = kontext(c.akte, e.x), q = e.q || {}, t = endeText(T, e.x) || txt(wert(q.hilfe, k)) || (e.x.id === 'keinKind' ? txt(wert(q.text, k)) : '') || grundtext(e), an = T.stelle || V().fuer(T).stelle, b = ueberschrift('Dieser Antrag passt im Moment nicht', T.name), g = el('div', 'aw-karte'); g.setAttribute('data-af-teil', 'grund'); g.appendChild(el('p', '', t));
    // Kein Kind passt: je Kind der Grund und der Weg zu der Antwort, die ihn auslöst
    var auswahl = kindWahl(e) ? wert(frage(T, e.x).wahl, k) || [] : [], nein = auswahl.map(function (o) { return { i: +o[0], name: o[1], t: absage(T, e.x, o[0]) }; }).filter(function (o) { return o.t; }), frei = auswahl.length - nein.length;
    nein.forEach(function (o) {
      g.appendChild(el('p', '', o.name + ': ' + o.t)); g.appendChild(knopf('aw-chip', 'Angaben zu ' + o.name + ' ändern', function () { var x = { id: 'status', seite: e.x.seite, person: o.i }, y = eintrag(T, x), l = probe(function (a) { y.q.setz(kontext(a, x), 'beantragen'); return mitschuld(Object.assign({}, y, { x: Object.assign({ grund: 'widerspruch' }, x) }), a).l; }) || []; y.fuer = [T]; l.forEach(function (z) { delete z.streit; }); var se = fragenSeite([y]); se.liste = [y].concat(l).slice(0, MAX); gehe(se); }));
    });
    g.appendChild(el('p', 'aw-klein', 'Bist du unsicher? Frag ' + (an || 'bei der zuständigen Stelle') + ' nach. Deine Angaben bleiben gespeichert.')); b.appendChild(g);
    var andere = antraege().length > 1, wahl = c.andererAntrag || c.schliessen, aendern = function () { gehe(e.x.id === 'keinKind' || !e.q ? { art: 'haushalt' } : fragenSeite([e])); };
    unten([andere ? knopf('aw-weiter', 'Mit den anderen Anträgen weiter', function () { beendet[T.antrag] = true; gehe(naechste()); }) : wahl ? knopf('aw-weiter', 'Anderen Antrag wählen', function () { wahl(); }) : null, nein.length && !frei ? (andere || wahl ? null : knopf('aw-weiter', 'Wer bei dir lebt, ändern', function () { gehe({ art: 'haushalt' }); })) : knopf(andere || wahl ? 'aw-chip aw-zwei' : 'aw-weiter', e.x.id === 'keinKind' || !e.q ? 'Wer bei dir lebt, ändern' : 'Etwas ändern', aendern)], true);
  }
  // Nächste Seite: Haushalt → offene Fragen → „Stimmt alles?“ je Antrag → Schluss
  function naechste(danach) {
    if (c.eingebettet) return { art: 'zurueck' };
    vorbereiten(); if (haushaltOffen()) return { art: 'haushalt' }; var s = endeSeite() || ersteOffene(); if (s) return s; if (danach) return danach;
    var T = antraege().filter(function (t) { return !beendet[t.antrag] && ungeprueft(t).length; })[0]; return T ? { art: 'angaben', t: T, pruefen: true } : schlussSeite();
  }
  function ungeprueft(T) { return uebersicht(T).filter(function (g) { return !geprueft[stand(g)]; }); }
  function schlussSeite() { return antraege().length > 1 ? { art: 'liste' } : { art: 'schluss', t: antraege()[0] }; }
  // Rückfrage („andere Person?“), die sich erledigt hat: keine leere Seite nur mit „Verstanden, weiter“
  function nichtsDrauf(s) { if (s.art !== 'fragen') return false; vorbereiten(); return !sichtbare(s).length; }
  function zurueck() {
    if (!c || !box) return false; verlassen(S); var s = verlauf.pop(), jetzt = kennungen(); while (s && s.wer && jetzt.indexOf(s.wer) !== 0) s = verlauf.pop(); if (!s) return false;
    lauf++; zeilenStand = {}; langStand = {}; S = geschuetzt(s); if (S.wer === undefined) S.wer = jetzt; beginnen(S);
    try { if (nichtsDrauf(S)) { if (zurueck()) return true; if (c.kopf || c.schliessen) return false; /* davor war nichts: wie „Zurück“ auf der ersten Seite */ gehe(naechste()); return true; } zeichnen('h'); } catch (_) { verlauf = []; S = null; gehe(naechste()); } return true; // Seite passt nicht mehr: nie ein leerer Bildschirm
  }

  // ---------- Zeichnen ----------
  function kopf(rechts) {
    if (c.eingebettet) return;
    var k = el('div', 'aw-kopf'), z = knopf('aw-zurueck', '← Zurück', function () { if (!zurueck() && c.schliessen) c.schliessen(); }); z.hidden = !!c.kopf || (!verlauf.length && !c.schliessen); k.appendChild(z); if (rechts) rechts(k); if (!z.hidden || rechts) box.appendChild(k);
  }
  function ueberschrift(t, unter) { var h = el('h2', '', t); h.tabIndex = -1; box.appendChild(h); if (unter) box.appendChild(el('p', 'aw-klein', unter)); var b = el('div', 'aw-inhalt'); box.appendChild(b); return b; }
  function meldung(rolle) { var m = el('p', 'aw-meldung'); m.setAttribute('role', rolle || 'alert'); box.appendChild(m); return m; }
  function unten(knoepfe, ende) { var u = el('div', 'aw-unten' + (ende ? ' ende' : '')); knoepfe.forEach(function (b) { if (b) u.appendChild(b); }); box.appendChild(u); return u; }
  function fortschritt(k) {
    // Bis der Haushalt bestätigt ist und die ersten Weichen gestellt sind, kennt SoLo die Zahl der Seiten nicht: nur der Balken
    var n = packen(zuFragen()).length, da = verlauf.filter(function (s) { return s.art === 'fragen' || s.art === 'stand'; }).length, f = el('div', 'aw-balken'), v = el('span'), t = haushaltOffen() || da < 2 ? '' : n > 1 ? 'Noch etwa ' + n + ' Seiten' : 'Fast geschafft', p = haushaltOffen() ? 0 : Math.round(100 * da / Math.max(1, da + n));
    f.setAttribute('role', 'img'); f.setAttribute('aria-label', t || 'Fortschritt: ' + p + ' Prozent'); v.style.width = p + '%'; f.appendChild(v); k.appendChild(f); if (t) k.appendChild(el('span', 'aw-klein', t));
  }
  var ZEIGEN = { haushalt: haushaltZeigen, fragen: fragenZeigen, stand: standZeigen, angaben: angabenZeigen, liste: listeZeigen, schluss: schlussZeigen, blatt: blattZeigen, antrag: antragZeigen, ende: endeZeigen };
  function zeichnen(fokus) {
    if (c && c.akte) { A().menschMerken(c.akte); if (FB()) FB().merken(c.akte, tag()); } // steht auf einer Karte jetzt sicher jemand anderes? Wozu gehören die Werte aus Check und Bescheid?
    var id = fokus && fokus.charAt(0) === '#' ? fokus.slice(1) : null; box.textContent = ''; box.className = 'aw af'; ZEIGEN[S.art](S); themen(S);
    var alle = function (a, v) { return [].slice.call(box.querySelectorAll('[' + a + ']')).filter(function (x) { return x.getAttribute(a) === v; })[0]; };
    var z = fokus === 'h' ? box.querySelector('h2') : id ? alle('data-af-id', id) : fokus ? (alle('data-af-zeile', fokus) || box).querySelector('input,textarea,button') : null;
    if (z) { try { z.focus({ preventScroll: !!id || fokus === 'h' }); } catch (e) { z.focus(); } } if (fokus === 'h') { try { if (c.kopf) window.scrollTo(0, 0); else box.scrollIntoView({ block: 'start' }); } catch (e) { /* alte WebView */ } }
  }

  // Am PC (ab 1000 px, src/antragsfragen.css): links nur die offenen Themen, rechts die Seite. Am Handy bleibt die Spalte ausgeblendet
  // Beantwortete Themen: [[Fragen einer Seite], …]. Nur über das, was hier beantwortet wurde (gefragt); die volle Übersicht (angaben()) wäre bei jedem Antippen zu langsam
  function fertigeThemen(offeneSeiten) {
    var g = [], da = {}; antraege().forEach(function (T) { if (beendet[T.antrag]) return; gemerkt(T).forEach(function (x) {
      if (x.frei) return; try { var e = eintrag(T, x), k = kontext(c.akte, x); if (!e.q || e.q.art === 'stand' || e.q.nurNeu || einmalig(e) || offeneSeiten[e.seite] || (e.q.wenn && !e.q.wenn(k)) || !bedienbar(e.q, k) || !beantwortet(e, k)) return; if (!da[e.seite]) g.push(da[e.seite] = []); if (!da[e.seite].some(function (y) { return y.key === e.key; })) { e.fuer = [T]; da[e.seite].push(e); } } catch (_) { /* gilt nicht mehr */ }
    }); }); return g;
  }
  function themen(s) {
    if (c.eingebettet) return; var hh = haushaltOffen(), l = hh ? [] : offen().filter(function (e) { return hinweis(e) ? !gesehen[hinweisKey(e)] : !!e.q; }), rechts = el('div', 'aw-rechts'), links = el('nav', 'aw-themen'), wer = {}, da = {}; while (box.firstChild) rechts.appendChild(box.firstChild);
    (s.liste || []).forEach(function (e) { if (!e.unter && !l.some(function (y) { return y.seite === e.seite; })) l.push(e); }); links.setAttribute('aria-label', 'Themen'); links.appendChild(el('p', 'aw-fett', antraege().length === 1 ? antraege()[0].name : 'Deine Anträge'));
    if (s.art === 'haushalt') { var ha = el('ul'), hl = el('li'), hk = knopf('aw-thema', 'Wer bei dir lebt', function () {}); hk.setAttribute('aria-current', 'true'); hl.appendChild(hk); ha.appendChild(hl); links.appendChild(ha); } if (l.length) links.appendChild(el('p', 'aw-klein', 'Noch offen'));
    var offenDa = {}; l.forEach(function (e) { if (!kindFehlt(e)) offenDa[e.seite] = true; }); var fertig0 = hh ? [] : fertigeThemen(offenDa), alleThemen = l.concat(fertig0.map(function (x) { return x[0]; })); // offen und fertig zusammen: kein Name doppelt
    l.forEach(function (e) {
      if (da[e.seite] || kindFehlt(e)) return; da[e.seite] = true; var i = e.ziel == null ? 'alle' : String(e.ziel), g = wer[i]; if (!g) { g = wer[i] = el('div'); g.appendChild(el('p', 'aw-klein', e.ziel == null ? (antraege().length > 1 ? 'Allgemein' : e.T.name) : e.ziel < 0 ? 'Der andere Elternteil' : umschreibung(c.akte, e.ziel))); g.appendChild(el('ul')); links.appendChild(g); }
      var li = el('li'), b = knopf('aw-thema', e.ziel > 0 && alleThemen.some(function (y) { return y.ziel == null && titel(y, true) === titel(e, true); }) ? titel(e) + themaName(e, alleThemen).slice(titel(e, true).length) /* „Leo: Der Antrag“ neben dem allgemeinen „Der Antrag“ */ : themaName(e, alleThemen), function () { if ((s.seiten || [s.schluessel]).indexOf(e.seite) >= 0) return; zumThema(s, e.seite); });
      if ((s.seiten || [s.schluessel]).indexOf(e.seite) >= 0) b.setAttribute('aria-current', 'true'); li.appendChild(b); g.lastChild.appendChild(li);
    });
    var fe = fertig0, dz = el('details', 'aw-fertig'); dz.open = fertigAuf; dz.addEventListener('toggle', function () { fertigAuf = dz.open; }); dz.hidden = s.art === 'haushalt' && !fe.length; dz.appendChild(el('summary', '', 'Fertig: ' + (fe.length + (s.art === 'haushalt' ? 0 : 1)))); var fl = el('ul'); dz.appendChild(fl);
    var eins = function (t, tun) { var li = el('li'); li.appendChild(knopf('aw-thema', t, function () { verlassen(s); tun(); })); fl.appendChild(li); }; if (s.art !== 'haushalt') eins('Wer bei dir lebt', function () { gehe({ art: 'haushalt' }); }); fe.forEach(function (x) { var e = x[0]; eins(titel(e) + themaName(e, alleThemen).slice(titel(e, true).length), function () { var z = fragenSeite(x); z.nochmal = true; gehe(z); }); }); links.appendChild(dz); var pr = el('p', 'aw-pruefen' + (/^(schluss|blatt)$/.test(s.art) ? ' jetzt' : ''), 'Prüfen und fertig machen'); if (/^(schluss|blatt)$/.test(s.art)) pr.setAttribute('aria-current', 'step'); links.appendChild(pr);
    box.classList.add('aw-zwei-spalten'); box.appendChild(links); box.appendChild(rechts);
  }

  // Zwei Themen mit demselben Namen wären nicht zu unterscheiden (Fund 28.12.2026): Die Rückfrage zu früheren Angaben heißt „…: Stimmt das noch?“, die Frage für alle Personen „…: Alle“. Test [themen-namen]
  function themaName(e, l) {
    var t = titel(e, true), gleich = l.filter(function (y) { return y.seite !== e.seite && titel(y, true) === t && (y.ziel == null || y.ziel === 0 || y.ziel === e.ziel); }); if (!gleich.length) return t;
    return /\/stand$/.test(e.seite) || (e.q || {}).art === 'stand' ? t + ': Stimmt das noch?' : e.ziel == null && gleich.some(function (y) { return y.ziel != null; }) ? t + ': Alle' : t;
  }
  // Thema angetippt, bevor „Weiter“ gedrückt ist: hinführen, Angefangenes wartet als Entwurf. Gibt es das Thema erst, wenn die Antworten hier übernommen sind (Listen zum Ankreuzen, „Für mich“),
  // dann wie „Weiter“ und danach dorthin; fehlt etwas, bleibt die Seite mit dem Hinweis stehen (Fund 28.12.2026, Test [thema-tippen])
  function zumThema(s, seite) {
    verlassen(s); if (s.art !== 'fragen' || offen().some(function (y) { return y.seite === seite; })) { themaOeffnen(seite); return; }
    beginnen(s); zielThema = seite; weiter(s, box.querySelector('.aw-meldung')); zielThema = '';
    // Bleibt dieselbe Seite stehen (eine Folgefrage ist dazugekommen), steht da, warum
    var m = box.querySelector('.aw-meldung'); if (S && S.art === 'fragen' && S.schluessel === s.schluessel && m && !m.textContent) m.textContent = 'Eine Angabe fehlt noch oder passt nicht. Weißt du sie gerade nicht, tippe auf „Später“.';
  }
  function themaOeffnen(seite) { var z = offen().filter(function (y) { return y.seite === seite; }); if (!z.length) { gehe(naechste()); return; } z.forEach(function (y) { delete weg[y.key]; }); gehe(fragenSeite(z)); }
  var zielThema = '';
  // Haushalt: alles Weitere hängt daran, wer dazugehört. Dieselbe Bestätigung wie im Antragsweg (Akte.bestaetige)
  function haushaltZeigen(s) {
    // Dieser Antrag braucht ein Kind im Haushalt, das eingetragene lebt aber woanders: sagen, woran es liegt, und die Antwort hier ändern lassen (Sackgasse, Fund 25.12.2026)
    var fern = s.kind && !c.akte.personen.some(function (p) { return p.rolle === 'kind' && !V().woanders(p); }) ? c.akte.personen.filter(V().woanders) : [];
    kopf(fortschritt); var b = ueberschrift('Wer lebt bei dir?', fern.length ? 'Dieser Antrag geht nur für ein Kind, das bei dir lebt. Bei ' + fern.map(function (p) { return txt(p.vor) || 'deinem Kind'; }).join(' und ') + ' steht: lebt nicht bei dir.' : s.kind ? txt(s.t && s.t.kindFrage) || 'Für diesen Antrag muss mindestens ein Kind dastehen.' : 'Trage alle ein, die mit dir zusammenwohnen. SoLo fragt danach nur, was für sie gilt.'), a = c.akte, ROLLE = { partner: 'Partnerin oder Partner', kind: 'Kind', andere: 'Andere Person' };
    var dazu = function (x) { a.personen.push({ rolle: x, jn: {} }); A().kennungen(a); A().haushaltGeaendert(a); haushaltNeu('', x === 'partner'); sichern(); zeichnen('h'); var f = box.querySelectorAll('[data-af-id^="haushalt."]'); f[f.length - 3].focus(); };
    A().haushaltWeniger(a).forEach(function (x) { var k = el('div', 'aw-karte aw-check'), r = el('div', 'aw-reihe'); k.setAttribute('data-aw-weniger', x.was); k.appendChild(el('p', '', x.text)); r.appendChild(knopf('aw-chip', x.dazu, function () { dazu(x.rolle); })); r.appendChild(knopf('aw-chip', 'Ja, stimmt so', function () { A().haushaltStimmt(a, x); sichern(); zeichnen('h'); })); k.appendChild(r); b.appendChild(k); });
    a.personen.forEach(function (p, i) {
      var k = el('div', 'aw-karte'); k.appendChild(el('h3', '', i ? ROLLE[p.rolle] || ROLLE.andere : 'Du')); if (V().woanders(p)) { k.appendChild(el('p', 'aw-klein', 'Lebt nicht bei dir')); if (fern.length) k.appendChild(knopf('aw-chip', (txt(p.vor) || 'Das Kind') + ' lebt doch bei mir', function () { delete p.lebtWoanders; if ((p.kg || {}).beiMir === 'nein') p.kg.beiMir = 'ja'; A().haushaltGeaendert(a); haushaltNeu(''); sichern(); zeichnen('h'); })); } belegKnopf(k, 'ausweis', i); ['vor', 'nach', 'geb'].forEach(function (f) { var x = { id: f, seite: 'person', person: i }, q = G().fragen[f]; k.appendChild(feldBauen(q, kontext(a, x), p[f], function (v) { p[f] = v; sichern(); }, 'haushalt.' + i + '.' + f)); });
      if (i) k.appendChild(knopf('aw-link', 'Entfernen', function () { if (this.textContent === 'Entfernen') { this.textContent = 'Wirklich entfernen? Alle Angaben zu dieser Person werden gelöscht.'; return; } a.personen.splice(i, 1); A().besitzWeg(a, p); if (privat && privat.personen && privat.personen[p.id]) { delete privat.personen[p.id]; if (c.speichernPrivat) c.speichernPrivat(kopie(privat)); } A().haushaltGeaendert(a); haushaltNeu(p.id, p.rolle === 'partner'); sichern(); zeichnen('h'); })); b.appendChild(k);
    });
    var r = el('div', 'aw-reihe'); Object.keys(ROLLE).forEach(function (x) { if (x === 'partner' && a.personen.some(function (p) { return p.rolle === 'partner'; })) return; r.appendChild(knopf('aw-plus', '+ ' + ROLLE[x], function () { dazu(x); })); });
    if (antraege().some(function (T) { return T.kinderAussen || (T.kinderAussen === undefined && V().fuer(T).kinderAussen); })) r.appendChild(knopf('aw-plus', '+ Kind, das nicht bei dir lebt', function () { a.personen.push({ rolle: 'kind', jn: {}, lebtWoanders: true }); A().kennungen(a); haushaltNeu(''); sichern(); zeichnen('h'); var f = box.querySelectorAll('[data-af-id^="haushalt."]'); f[f.length - 3].focus(); })); b.appendChild(r);
    var m = meldung(), wenig = function () { var h = box.querySelector('[data-aw-weniger] button'); if (!h) return false; h.closest('.aw-check').classList.add('fehlt'); m.textContent = 'Beantworte zuerst die Frage zum Check.'; h.focus(); return true; }; unten([knopf('aw-weiter', a.personen.length > 1 ? 'Weiter, das sind alle' : 'Weiter, ich wohne allein', function () {
      if (wenig()) return;
      if (fern.length) { m.textContent = 'So geht es nicht weiter: Kein Kind lebt bei dir. Stimmt das nicht, tippe auf „lebt doch bei mir“. Stimmt es, tippe auf „Später“ oder nimm einen anderen Antrag.'; return; }
      if (s.kind && !a.personen.some(function (p) { return p.rolle === 'kind'; })) { m.textContent = 'Es steht noch kein Kind da. Tippe auf „+ Kind“ oder auf „Später“.'; return; } A().bestaetige(a, 'haushalt', tag()); sichern(); gehe(naechste()); }),
    s.kind ? knopf('aw-link', 'Später', function () { if (wenig()) return; gueltigOffen().filter(kindFehlt).forEach(function (e) { weg[e.key] = true; }); A().bestaetige(a, 'haushalt', tag()); sichern(); gehe(naechste()); }) : null]);
  }

  // Vom Papier übernehmen: Welche Fragen beantwortet welches Papier? Die Person bestätigt auf der Beleg-Seite jeden Wert; danach steht er hier in der Frage und gilt wie jede Antwort erst mit „Weiter“ bzw. in „Stimmt alles?“
  var BELEG = { vor: 'ausweis', nach: 'ausweis', geb: 'ausweis', staat: 'ausweis', kasse: 'karte', vnr: 'karte', brutto: 'lohn', wohnen: 'miete', pauschal: 'miete', grundmiete: 'miete', nebenkosten: 'miete', heizkosten: 'miete', flaeche: 'miete' };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var BS = function () { return typeof BelegeSeite !== 'undefined' ? BelegeSeite : node ? require('./belege-seite.js') : null; };
  function belegArt(e) { var a = BELEG[e.x.id]; if (!a || !e.q || hinweis(e) || (e.ziel != null && e.ziel < 0)) return ''; if (a === 'miete' && c.akte.wohnen && c.akte.wohnen !== 'miete') return ''; return a; }
  function belegZiele(art, i) {
    var l = BS().ziele({ akte: c.akte, privat: function () { return privat; }, setzPrivat: function (p, f, v) { privat = privat || {}; privat.personen = privat.personen || {}; if (A().passung((privat.personen[p.id] || {}).fuer, p) !== 'gleich') delete privat.personen[p.id]; var o = privat.personen[p.id] = privat.personen[p.id] || {}; o[f] = v; o.fuer = A().wer(p); if (c.speichernPrivat) c.speichernPrivat(kopie(privat)); } }, art, i);
    // Angaben, die nur einzelne Anträge kennen: nur, wenn die Frage hier wirklich dran ist oder gerade dasteht
    var da = offen().concat((S && S.liste) || []).filter(function (e) { return e.q && e.q.lies && !hinweis(e) && (e.ziel == null || e.ziel === i); }), frag = function (id, ohne) { return da.filter(function (e) { return e.x.id === id && e.T.antrag !== ohne; })[0]; };
    if (art === 'lohn') { l = l.filter(function (z) { return z.id !== 'ag'; }); var br = frag('brutto'); if (br) { var z0 = BS().zielBrutto(c.akte.personen[i]), s0 = z0.setz; z0.setz = function (v, wie) { s0(v, wie); merken(br); }; l.unshift(z0); } }
    (art === 'miete' ? [['flaeche'], ['einzug', 'wohngeld']] : art === 'karte' ? [['vnr']] : []).forEach(function (x) { // Einzug beim Wohngeld heißt: Tag, der noch kommt
      var e = frag(x[0], x[1]); if (e) l.push({ id: x[0], lies: function () { var v = e.q.lies(kontext(c.akte, e.x)); return v === WEISS ? '' : v; }, setz: function (v) { e.q.setz(kontext(c.akte, e.x), v); merken(e); } }); }); return l;
  }
  function belegKnopf(b, art, i) {
    if (!c.beleg || !c.beleg.kann(art)) return; var s = S, k = knopf('aw-chip aw-foto', BS().knopfText(art), function () {
      verlassen(s); // Antworten dieser Seite erst sichern: Danach sind Akte und Personen dieselben Objekte, in die übernommen wird
      c.beleg.oeffnen(art, i, belegZiele, function (tun, n) { if (!c || S !== s) return; if (tun) { tun(); sichern(); } beginnen(s); lauf++; zeichnen('h'); if (tun) { var m = box.querySelector('.aw-meldung'); if (m) m.textContent = n ? (n === 1 ? 'Eine Angabe' : n + ' Angaben') + ' vom Papier übernommen.' : 'Es wurde nichts übernommen.'; } });
    }); k.setAttribute('data-aw-beleg', art + ':' + (i || 0)); b.appendChild(k);
  }

  // Eine Seite Fragen. Folgefragen derselben Seite erscheinen gleich darunter, solange nicht mehr als fünf dastehen
  function sichtbare(s) {
    var l = offen(), auf = s.auf = {}; l.forEach(function (e) { auf[e.key] = e; });
    // „Ist das eine andere Person?“ ist entschieden und verschwindet mit „Weiter“. Was danach auf derselben Seite gefragt wurde, steht nach „Zurück“ für sich, sonst fehlte es oder die Seite war leer (Liefer-Test 28.12.2026)
    s.liste.forEach(function (e) { var o = e.unter && s.liste.filter(function (y) { return y.key === e.unter.key; })[0]; if (o && o.x.id === 'personGewechselt' && !auf[o.key] && !(s.neu && s.neu[entwurfKey(o)])) delete e.unter; });
    // Ankreuzliste: Solange die Antwort auf dieser Seite noch gilt, bleiben ihre Punkte stehen. Kommt durch einen Haken eine neue Frage dazu, folgt sie nach „Weiter“ (Laientest 30.12.2026: alle anderen Punkte waren weg und hießen „nein“, Test [liste-bleibt])
    s.liste = s.liste.map(function (e) { var n = auf[e.key]; if (!n) return e; var x = n.x; if (e.x.ids && x.ids && s.neu && s.neu[entwurfKey(e)]) x = Object.assign({}, x, { ids: e.x.ids }); return Object.assign(e, { x: x, fuer: n.fuer }); }); s.liste.forEach(function (e) { if (!auf[e.key] && e.x.grund) { e.x = Object.assign({}, e.x); delete e.x.grund; } });
    // Widerspruch: zeigen, welche anderen Antworten falsch sein können (aendern), falls schon beantwortet
    s.liste.slice().forEach(function (e) { if (e.x.id === 'keinKind') s.haushalt = true; if (!auf[e.key] || !e.x.grund || !e.q || e.q.art === 'stand') return; var m = mitschuld(e, c.akte); if (m.haushalt) s.haushalt = true; m.l.forEach(function (y) { var schon = s.liste.filter(function (z) { return z.key === y.key; })[0]; if (schon) schon.streit = y.streit; else if (s.liste.length < MAX) s.liste.push(y); }); });
    var da = s.liste.filter(function (e) { if (!gilt(s, e)) return false; if (auf[e.key] || e.frei || (einmalig(e) && s.neu && s.neu[entwurfKey(e)])) return true; if (!e.q || !e.q.lies || hinweis(e) || (e.T.ruht && e.T.ruht(kontext(c.akte, e.x)))) return false; return beantwortet(e, kontext(c.akte, e.x)); });
    l.forEach(function (e) { if (s.seiten.indexOf(e.seite) < 0 || !e.q || e.q.art === 'stand' /* „Stimmt das noch?“ hat eine eigene Seite, hier stünde ein Textfeld mit „false“ */ || s.bekannt.indexOf(e.key) >= 0 || da.filter(function (y) { return !y.unter; }).length >= MAX) return; s.bekannt.push(e.key); s.liste.push(e); entwurfLaden(e); da.push(e); });
    // Mehr als fünf eigene Fragen (z. B. durch Nachgerücktes und Widersprüche): zuletzt Dazugekommenes wartet, Beantwortetes zuerst
    var zuviel = da.filter(function (y) { return !y.unter; }).length - MAX; for (var i = da.length - 1; i >= 0 && zuviel > 0; i--) if (!da[i].unter && !auf[da[i].key]) { da.splice(i, 1); zuviel--; } for (i = da.length - 1; i >= 0 && zuviel > 0; i--) if (!da[i].unter) { da.splice(i, 1); zuviel--; }
    return da;
  }
  function sammeltitel(e) { return e.ziel == null || e.ziel < 0 ? e.T.name + ': Weitere Fragen' : e.ziel === 0 ? 'Fragen zu dir' : 'Fragen zu ' + (vorname(c.akte, e.ziel) || umschreibung(c.akte, e.ziel)); }
  function fragenZeigen(s) {
    vorbereiten(); var da = sichtbare(s); kopf(fortschritt); var e0 = da[0] || s.liste[0], viele = s.seiten.length > 1, fuer = s.liste.reduce(function (l, e) { return l.concat(e.fuer || [e.T]); }, []).map(function (t) { return t.name; }).filter(function (n, i, l) { return l.indexOf(n) === i; });
    var hilfe = function (e) { var x = hatSeite(G(), e.x.seite) ? {} : (e.T.seiten || {})[e.x.seite] || {}; return txt(wert(x.hilfe, kontext(c.akte, e.x))); }, b = ueberschrift(viele ? sammeltitel(e0) : titel(e0), viele ? '' : hilfe(e0)); if (antraege().length > 1) b.appendChild(el('p', 'aw-klein aw-fuer', 'Gebraucht für: ' + fuer.join(', ')));
    var bel = {}; da.forEach(function (e) { var a = belegArt(e), i = e.ziel || 0; if (!a || bel[a + i]) return; bel[a + i] = true; belegKnopf(b, a, i); });
    var unter = function (e) { return function (w) { var l = da.filter(function (y) { return y.unter && y.unter.key === e.key && y.unter.wert === w; }); if (!l.length) return null; var d = el('div', 'aw-folge'); l.forEach(function (y) { d.appendChild(frageBauen(y, !!s.auf[y.key], unter(y))); }); return d; }; };
    var karte = null, thema = ''; da.filter(function (e) { return !e.unter; }).forEach(function (e) {
      var f = frageBauen(e, !!s.auf[e.key], unter(e)); if (viele && e.seite !== thema) karte = null; if (f.classList.contains('aw-karte')) { b.appendChild(f); karte = null; return; }
      if (!karte) { karte = el('div', 'aw-karte aw-fragen'); b.appendChild(karte); if (viele && e.seite !== thema && s.seiten.indexOf(e.seite) >= 0) { karte.appendChild(el('h3', '', titel(e, true))); if (hilfe(e)) karte.appendChild(el('p', 'aw-klein', hilfe(e))); } thema = e.seite; } if (e.q.kurz === true) f.classList.add('kurz'); karte.appendChild(f);
    });
    if (s.haushalt) b.appendChild(knopf('aw-chip', 'Wer bei dir lebt, ändern', function () { verlassen(s); gehe({ art: 'haushalt' }); }));
    if (!s.mehr) { s.mehr = []; if (!da.some(function (e) { return e.frei || ruht(e) || personFrage(e); })) (e0.fuer || [e0.T]).forEach(function (t) { if (!t.freiwillig && !t.frei) return; try { var ee = umgebung(t); s.mehr = s.mehr.concat(freiwillige(t, V().fuer(t).formulare(ee), ee).filter(function (y) { return s.seiten.indexOf(y.seite) >= 0; })); } catch (_) { /* erst nach den Pflichtangaben */ } }); s.mehr.forEach(entwurfLaden); }
    if (s.mehr.length) { var me = el('details', 'aw-karte aw-mehr'); me.open = !!s.offenMehr; me.addEventListener('toggle', function () { s.offenMehr = me.open; }); me.appendChild(el('summary', '', 'Mehr angeben (freiwillig)')); s.mehr.forEach(function (e) { me.appendChild(frageBauen(e, false)); }); b.appendChild(me); }
    var m = meldung(), nurLesen = da.every(function (e) { return !e.frei && (hinweis(e) || ruht(e)); });
    unten([knopf('aw-weiter', nurLesen && !s.danach ? 'Verstanden, weiter' : 'Weiter', function () { weiter(s, m); }), nurLesen || s.danach || s.liste.some(personFrage) ? null : knopf('aw-link', 'Später', function () { spaeter(s); })], da.length > 3 || !!box.querySelector('.aw-spalte .aw-chip:nth-of-type(6)'));
  }
  // „Weiß ich nicht“, der Rechenteil will es trotzdem: hält nicht auf, steht am Ende in „Fehlt noch“
  function weissOffen(e) { var k = kontext(c.akte, e.x); return !!wert(e.q.weiss, k) && e.q.lies(k) === WEISS; }
  function weiter(s, m) {
    vorbereiten(); sichtbaresSpeichern(sichtbare(s)); var vor = s.liste.length, da = sichtbare(s), l = {}; offen().forEach(function (e) { l[e.key] = e; }); if (s.liste.length > vor) { zeichnen('h'); return; }
    var nachgerueckt = function (e) { var n = l[e.key]; return !!(n && !n.x.grund && e.x.ids && n.x.ids && s.neu && s.neu[entwurfKey(e)]) && !n.x.ids.some(function (i) { return e.x.ids.indexOf(i) >= 0; }); }; // nur neue Punkte offen: kommen auf der nächsten Seite
    var fehlt = da.filter(function (e) { return !e.frei && l[e.key] && !nachgerueckt(e) && !hinweis(l[e.key]) && !ruht(l[e.key]) && bedienbar(e.q, kontext(c.akte, e.x)) && !weissOffen(e) && l[e.key].x.grund !== 'haushaltNeu'; });
    var halb = {}; da.forEach(function (e) { var z = angefangen(e, zeilenStand[pfadVon(e)]); if (!z.length) return; halb[e.key] = z; if (fehlt.indexOf(e) < 0) fehlt.push(e); }); // angefangene Zeile: nie still weglassen, auch nicht bei einer freiwilligen Frage
    // Ankreuzliste mit verborgenen Punkten: erst zeigen, sonst hieße Ungesehenes „nein“
    var verborgen = [].slice.call(box.querySelectorAll('[data-af-verborgen="mehr"]')).map(function (x) { return x.getAttribute('data-af'); }).filter(function (pf) { return da.some(function (e) { return (pf === pfadVon(e) || pf.indexOf(pfadVon(e) + '.') === 0) && (l[e.key] || s.neu[entwurfKey(e)]); }); });
    if (verborgen.length) { var erster = [].slice.call(box.querySelectorAll('[data-af-id]')).filter(function (x) { return x.getAttribute('data-af-id') === verborgen[0] + ':weitere'; })[0]; verborgen.slice(1).forEach(function (pf) { langStand[pf] = 'auf'; }); erster.click(); m = box.querySelector('.aw-meldung'); m.textContent = 'Es gibt noch weitere Punkte. Kreuze an, was stimmt. Tippe dann auf „Weiter“.'; return; }
    if (fehlt.length) {
      zeichnen('h'); m = box.querySelector('.aw-meldung'); var erste = null;
      fehlt.forEach(function (e) {
        var w = [].slice.call(box.querySelectorAll('[data-af]')).filter(function (x) { return x.getAttribute('data-af') === pfadVon(e); })[0]; if (!w) return; var v = e.q.lies(kontext(c.akte, e.x)), t = l[e.key] && l[e.key].x.grund ? 'Bitte prüfe diese Antwort.' : leer(v) ? (/^(jn|wahl|person)$/.test(e.q.art) ? 'Bitte wähle eine Antwort.' : 'Hier fehlt noch etwas.') : { datum: 'Bitte so eintragen: Tag.Monat.Jahr, zum Beispiel 04.05.1990.', monat: 'Bitte so eintragen: Monat.Jahr, zum Beispiel 09.2027.', betrag: 'Bitte nur den Betrag eintragen, zum Beispiel 450 oder 450,50.', zahl: 'Bitte prüfe diese Zahl.', liste: 'Hier fehlt noch etwas, oder eine Angabe ist nicht richtig geschrieben.' }[e.q.art] || 'Bitte prüfe diese Angabe.';
        // Liste: rot wird nur, was wirklich fehlt, nie ein freiwilliges oder schon beantwortetes Feld (Fund 27.12.2026: Beim anderen Elternteil war alles rot, auch „(freiwillig)“; Test [liste-fehlt])
        var nurDiese = halb[e.key] && (!l[e.key] || l[e.key].x.angefangen) ? halb[e.key].map(function (i) { return pfadVon(e) + '.' + i + '.'; }) : null, luecken = e.q.art !== 'liste' ? [] : [].slice.call(w.querySelectorAll('[data-af]')).filter(function (x) { if (nurDiese && !nurDiese.some(function (p) { return x.getAttribute('data-af').indexOf(p) === 0; })) return false; var fr = x.closest('[data-af-frei]'); if (fr && (fr !== w || !nurDiese)) return false; var i = x.querySelector('input,textarea'); return x.tagName === 'FIELDSET' ? !!x.querySelector('.aw-chip') && !x.querySelector('[aria-pressed="true"]') : !!i && !txt(i.value); });
        if (luecken.length) luecken.forEach(function (x) { x.classList.add('fehlt'); var i = x.querySelector('input,textarea'); if (i) i.setAttribute('aria-invalid', 'true'); var fp = x.querySelector('[data-af-fehler]'); if (fp && halb[e.key]) fp.textContent = x.tagName === 'FIELDSET' ? 'Bitte wähle eine Antwort.' : 'Hier fehlt noch etwas.'; });
        else w.classList.add('fehlt'); if (!luecken.length) [].slice.call(w.querySelectorAll('input,textarea')).filter(function (n) { return !n.closest('.aw-folge') || w.closest('.aw-folge') === n.closest('.aw-folge'); }).forEach(function (n) { if (e.q.art !== 'liste' || !txt(n.value)) { n.setAttribute('aria-invalid', 'true'); } }); var p = [].slice.call(w.querySelectorAll('[data-af-fehler]')).filter(function (x) { return x.closest('[data-af]') === w; }).pop(); if (p) p.textContent = t; erste = erste || (luecken[0] || w).querySelector('[aria-invalid]') || (luecken[0] || w).querySelector('input,textarea,button');
      });
      if (s.liste.some(personFrage)) { m.textContent = 'Auf dieser Karte steht jetzt ein anderer Vorname. Sag uns kurz, was stimmt. Bis dahin füllen wir nichts aus.'; return; }
      m.textContent = (fehlt.length === 1 ? 'Eine Angabe fehlt noch oder passt nicht.' : fehlt.length + ' Angaben fehlen noch oder passen nicht.') + ' Weißt du sie gerade nicht, tippe auf „Später“.'; if (!box.querySelector('.aw-unten .aw-link')) box.querySelector('.aw-unten').appendChild(knopf('aw-link', 'Später', function () { spaeter(s); }));
      if (erste) { try { erste.focus(); } catch (_) { /* nicht sichtbar */ } } return;
    }
    da.forEach(function (e) { if (e.frei) return; if (l[e.key] && hinweis(l[e.key])) gesehen[hinweisKey(l[e.key])] = true; else if (l[e.key] && (ruht(l[e.key]) || weissOffen(e) || !bedienbar(e.q, kontext(c.akte, e.x)))) weg[e.key] = true; else delete weg[e.key]; }); if (da.some(function (e) { return l[e.key] && l[e.key].x.grund === 'haushaltNeu'; })) delete c.akte.familienstandPruefen; uebernehmen(s); fertig(s);
  }
  function spaeter(s) { verlassen(s); var l = {}; offen().forEach(function (e) { l[e.key] = e; }); s.liste.forEach(function (e) { if (!l[e.key]) return; if (hinweis(l[e.key])) gesehen[hinweisKey(l[e.key])] = true; else weg[e.key] = true; }); fertig(s); }
  function fertig(s) { if (zielThema) { var zt = zielThema; zielThema = ''; themaOeffnen(zt); return; } if (s.rest && s.rest.length && (s.danach || s.nochmal)) { var r = fragenSeite(s.rest, s.danach); r.nochmal = s.nochmal; gehe(r); return; } gehe(s.danach && s.danach.art === 'stand' ? s.danach : naechste(s.danach)); }

  // „Stimmt das noch?“
  function tabelle(z) { var d = el('dl', 'aw-werte'); z.forEach(function (x) { var w = el('div'); w.appendChild(el('dt', '', x[0])); w.appendChild(el('dd', '', x[1])); d.appendChild(w); }); return d; }
  function standZeigen(s) {
    kopf(fortschritt); var e = s.liste[0], k = kontext(c.akte, e.x), q = e.q, b = ueberschrift(txt(wert(q.text, k)) || 'Stimmt das noch?', txt(wert(q.hilfe, k)) || grundtext(e)), z = q.zeigt ? q.zeigt(k) || [] : [], kt = el('div', 'aw-karte'); kt.appendChild(z.length ? tabelle(z) : el('p', '', 'Es ist noch nichts gespeichert.')); b.appendChild(kt); meldung();
    var ids = (wert(q.aendern, k) || []).map(function (y) { return eintrag(e.T, typeof y === 'object' ? Object.assign({}, y) : Object.assign({}, e.x, { id: y, grund: undefined })); }).filter(function (y) { y.fuer = [e.T]; try { return y.q && y.q.lies && (!y.q.wenn || y.q.wenn(kontext(c.akte, y.x))); } catch (_) { return false; } });
    ids = ids.filter(function (y, i) { return ids.map(function (z) { return z.key; }).indexOf(y.key) === i; });
    unten([knopf('aw-weiter', s.geaendert ? 'Ja, so stimmt alles' : 'Ja, stimmt noch', function () { q.setz(k, true); merken(e); sichern(); delete weg[e.key]; gehe(naechste()); }), ids.length ? knopf('aw-chip aw-zwei', 'Etwas ändern', function () { s.geaendert = true; gehe(fragenSeite(ids, s)); }) : null, knopf('aw-link', 'Später', function () { weg[e.key] = true; gehe(naechste()); })], z.length > 4);
  }

  // Meine Angaben eines Antrags; pruefen: vor dem Füllen einmal ansehen (Fehlerart „Angenommenes ungesehen im Antrag“)
  function angabenZeigen(s) {
    var alle = uebersicht(s.t), l = s.pruefen ? alle.filter(function (g) { return !geprueft[stand(g)]; }) : alle; if (!l.length) l = alle; /* schon bestätigt und zurückgegangen: alles noch einmal zeigen, nie „Hier steht noch nichts“ (Test [laien-formulare]) */ kopf();
    var b = ueberschrift(s.pruefen ? 'Stimmt alles?' : 'Meine Angaben', s.t.name + (s.pruefen ? '. Schau einmal drüber. SoLo trägt genau das ein, was hier steht.' : ''));
    if (!l.length) b.appendChild(el('p', '', 'Hier steht noch nichts.'));
    l.forEach(function (g) {
      var k = el('div', 'aw-karte'); k.setAttribute('data-af-gruppe', g.key); k.appendChild(el('h3', '', g.titel)); k.appendChild(tabelle(g.zeilen));
      var a = knopf('aw-link', 'Ändern', function () { gehe(g.liste.length ? fragenSeite(g.liste, s) : { art: 'haushalt' }); }); a.setAttribute('aria-label', 'Ändern: ' + g.titel); k.appendChild(a); b.appendChild(k);
    });
    if (!s.pruefen && !(l[0] && l[0].key === 'leute')) b.appendChild(knopf('aw-link', 'Wer bei dir lebt, ändern', function () { gehe({ art: 'haushalt' }); }));
    unten([knopf('aw-weiter', s.pruefen ? 'Ja, das stimmt so' : 'Fertig', function () { l.forEach(function (g) { geprueft[stand(g)] = true; }); gehe(naechste(s.danach)); })], l.length > 1);
  }

  // Mehrere Anträge: Übersicht
  function listeZeigen() {
    kopf(); var b = ueberschrift('Deine Anträge'); antraege().forEach(function (T) { var aus = !!beendet[T.antrag], k = el('div', 'aw-karte'), n = aus ? 0 : gueltigOffen(T).length; k.appendChild(el('h3', '', T.name)); k.appendChild(el('p', 'aw-klein', aus ? 'Passt im Moment nicht' : n ? (n === 1 ? 'Eine Angabe fehlt noch' : n + ' Angaben fehlen noch') : 'Alle Fragen beantwortet')); var x = knopf('aw-chip', 'Öffnen', function () { if (aus) { delete beendet[T.antrag]; gehe(endeSeite() || naechste()); } else gehe({ art: 'schluss', t: T }); }); x.setAttribute('aria-label', T.name + ' öffnen'); k.appendChild(x); b.appendChild(k); });
  }

  // ---------- Schluss-Seite ----------
  function sperrt(e) { return /^(widerspruch|veraltet|sperre|haushaltNeu)$/.test(e.x.grund || '') || (e.q || {}).art === 'stand'; } // damit entstünde ein falscher oder leerer Antrag; bloß Fehlendes bleibt im Formular leer
  function handText(T, x, h, liste, M) {
    var v = h.indexOf(':') < 0 ? '' : h.slice(0, h.indexOf(':') + 1), rest = h.slice(v.length), l = v === 'zuLang:' || v === 'feld:' ? (liste || []).filter(function (y) { return (y.k || y.feld) === rest; })[0] : null, k = Object.assign(kontext(c.akte, { person: x.person == null ? undefined : x.person }), { wert: l && l.wert ? '„' + String(l.wert).slice(0, 60) + '“' : '' });
    var t = (T.hand || {})[h] || (v && (T.hand || {})[v]) || G().hand[h] || (v && G().hand[v]) || (v === 'hinweis:' ? (M.HINWEISE || M.HINWEIS || {})[rest] : ''); return txt(typeof t === 'function' ? t(rest, k) : t) || 'Eine weitere Angabe. Sieh dir das Formular dazu genau an.';
  }
  function sorte(h) { return /^(hinweis|pruefen):|^druckPruefen$/.test(h) ? 'lesen' : /^(beilage|nachweis|anlage):/.test(h) ? 'beilegen' : 'hand'; }
  // „Das trägst du selbst ein“ in zwei Gruppen: Pflicht zuerst, dann nur Bedingtes oder Freiwilliges. Im Zweifel Pflicht (nichts Nötiges verstecken); Unterschriften immer Pflicht
  var BEDINGT = /^(?:(?:punkt|abschnitt)[^:]*: )?(?:freiwillig|nur (?:bei|wenn|ohne|für|falls)|soll(?:en)? |falls )|nur (?:ausfüllen|eintragen|nötig), wenn |nur wenn |, (?:wenn|falls|sofern) (?:er|es|sie|du|das) /i;
  function bedingt(t) { return BEDINGT.test(t) && !/unterschr/i.test(t); }
  function formularName(T, x) { var et = FP().elternteil(c.akte, x); return (x.name || 'Blatt zum Abschreiben') + (et ? ': ' + et : '') + (x.person == null || !c.akte.personen[x.person] || c.akte.personen.length < 2 ? '' : ' für ' + (x.person ? umschreibung(c.akte, x.person) : vorname(c.akte, 0) || 'dich')); }
  // Freiwilliges, das SoLo auch eintragen könnte: was vonHand() als offen nennt und wozu es eine Frage gibt → [Eintrag]
  function freieFrage(T, art, id) { return art === 'g' ? G().fragen[id] : art === 't' ? (T.fragen || {})[id] : (T.freiwillig || {})[art.slice(2)]; }
  function freiwillige(T, l0, e) {
    var l = l0.length ? l0 : [], aus = [], da = {}, N = V().fuer(T), dazu = function (x, art) { try { var q = freieFrage(T, art, x.id), y; if (!q || !q.lies || !q.setz) return; Object.keys(x).forEach(function (f) { if (x[f] == null || x[f] === '') delete x[f]; }); y = eintrag(T, x, q); y.frei = art; y.fuer = [T]; if ((q.wenn && !q.wenn(kontext(c.akte, x))) || da[y.key] || !leer(q.lies(kontext(c.akte, x)))) return; da[y.key] = true; aus.push(y); } catch (_) { /* passt hier nicht */ } };
    l.forEach(function (x) {
      var i = x.person || 0, p = c.akte.personen[i] || {};
      N.vonHand(e, x).forEach(function (h) {
        var m = /^(offen|frei):(.+)$/.exec(h), q = m && m[1] === 'offen' ? (T.freiwillig || {})[m[2]] : null;
        if (h === 'telefon' || (m && m[2] === 'tel')) dazu({ id: 'tel', seite: 'person', person: 0, weiter: true }, 'g'); else if (h === 'geburtsname') dazu({ id: 'geburtsname', seite: 'person', person: i, weiter: true }, 'g');
        else if (q) dazu({ id: q.id || m[2], seite: q.seite, bereich: q.bereich, person: q.bereich ? null : x.person, elternteil: q.bereich === 'elternteil' ? (p.uvg || {}).elternteil : null, weiter: true }, 'f:' + m[2]); else if (m && m[1] === 'frei' && (T.fragen || {})[m[2]]) dazu({ id: m[2], seite: Object.keys(T.seiten || {}).filter(function (z) { return !hatSeite(G(), z); })[0], weiter: true }, 't');
      });
    });
    return aus;
  }
  // Was die Seite „Konto und Nummern“ zeigen soll: { konto, steuer: [Personen], geschlecht: [Personen] }; null = dieser Antrag braucht nichts davon
  function kontoBrauch(N, e, l, T) { // Nur der Kinderzuschlag kann auf die zweite Person laufen; beim Kindergeld ist es immer die antragstellende
    var o = { konto: false, steuer: [], geschlecht: [], kgnr: [] }, pa = (e.a.personen || []).map(function (p) { return p.rolle; }).indexOf('partner'), st = pa > 0 && (e.a.kiz || {}).steller === e.a.personen[pa].id && T.antrag === 'kinderzuschlag' ? pa : 0, dazuNr = function (i) { if (i >= 0 && o.kgnr.indexOf(i) < 0) o.kgnr.push(i); }, ohne = Object.assign({}, e, { privat: { personen: {} } }); // ohne gespeicherte Nummern gefragt: Der Knopf bleibt zum Ändern da
    l.forEach(function (x) { if (!x.vordruck && !FERTIG()) return; var h = []; try { h = N.vonHand(ohne, x); } catch (_) { /* erst nach den Pflichtangaben */ } if (!x.vordruck) h = h.filter(function (y) { return y === 'konto'; }); var i = x.person || 0; if (h.indexOf('konto') >= 0) o.konto = true; if (h.indexOf('kindergeldnummer') >= 0) dazuNr(st); if (h.indexOf('kindergeldnummerPartner') >= 0) dazuNr(st ? 0 : pa); ['steuer', 'geschlecht'].forEach(function (f) { if (h.indexOf(f) >= 0 && o[f].indexOf(i) < 0) o[f].push(i); }); });
    return o.konto || o.steuer.length || o.geschlecht.length || o.kgnr.length ? o : null;
  }
  // Die Miete steht in einem anderen Antrag (inzwischen) anders: beide Beträge zeigen, die Person entscheidet
  function mieteKarte(b, T, e) {
    var l = FB() ? FB().mieteAnders(kontext(c.akte, {}), T.antrag) : []; if (!l.length) return; var g = el('div', 'aw-karte aw-offen'); g.setAttribute('data-af-teil', 'miete'); g.appendChild(el('h3', '', 'Welche Miete stimmt?'));
    l.forEach(function (x) {
      var r = el('div', 'aw-reihe'); g.appendChild(el('p', '', x.name + ': Hier steht ' + (A().betrag(x.hier) || x.hier) + ' €. Bei „' + x.l.map(function (y) { return y.aus; }).filter(function (y, i, z) { return z.indexOf(y) === i; }).join(', ') + '“ steht etwas anderes.'));
      x.l.forEach(function (y) { r.appendChild(knopf('aw-chip', 'Übernehmen: ' + y.wert + ' €' + (y.teile ? ' (' + y.teile + ')' : ''), function () { if (x.antrag === '*') c.akte[x.id] = y.wert; else T.fragen[x.id].setz(kontext(c.akte, { id: x.id }), y.wert); sichern(); zeichnen('h'); })); });
      r.appendChild(knopf('aw-chip', 'Meine Angabe hier stimmt', function () { FB().merkeWeg(c.akte, x.key, x.l); sichern(); zeichnen('h'); })); g.appendChild(r);
    }); b.appendChild(g);
  }
  function fuellbar(x) { return !!x.vordruck && (!x.nurFuer || stelle[x.vordruck] === 'ja'); }
  function schlussZeigen(s) {
    var T = s.t, N = V().fuer(T), e = umgebung(T), alle = offen(T), off = alle.filter(function (y) { return !hinweis(y); }), stopp = off.filter(sperrt), l = N.formulare(e), erg = ergebnis[T.antrag] || {}, fremd = !!T.fremd && T.fremd(e.a); kopf();
    var b = ueberschrift(stopp.length ? 'Noch nicht fertig' : fremd ? 'Diesen Antrag stellt jemand anderes' : off.length ? 'Fast fertig' : 'Dein Antrag ist vorbereitet', T.name), m;
    if (off.length) {
      var g = el('div', 'aw-karte aw-offen'), ohne = off.filter(function (y) { return !y.q && !kindFehlt(y); }); g.appendChild(el('h3', '', 'Fehlt noch')); g.appendChild(el('p', '', stopp.length ? 'Kläre zuerst das hier. Vorher füllt SoLo nichts aus, damit nichts Falsches im Antrag steht.' : 'Solange etwas fehlt, trägt SoLo höchstens deinen Namen, dein Geburtsdatum, deine Anschrift und deine Telefonnummer ein. Ist alles beantwortet, füllt SoLo den ganzen Antrag aus.'));
      var offenL = off.filter(function (y) { return y.q || kindFehlt(y); }); gruppen(offenL).forEach(function (y) { var e0 = y.liste[0], kn = knopf('aw-chip aw-luecke', y.titel + (kindFehlt(e0) ? '' : themaName(e0, offenL).slice(titel(e0, true).length)) + (y.liste.length > 1 ? ' (' + y.liste.length + ')' : ''), function () { y.liste.forEach(function (z) { delete weg[z.key]; }); gehe(fragenSeite(y.liste, s)); }); g.appendChild(kn); });
      if (ohne.length) g.appendChild(el('p', 'aw-klein', ohne.length === 1 ? 'Eine Angabe kann SoLo noch nicht abfragen.' : ohne.length + ' Angaben kann SoLo noch nicht abfragen.')); b.appendChild(g);
    }
    var f = el('div', 'aw-karte'), da = l.filter(function (x) { return x.vordruck; }), brief = stopp.length ? [] : N.schreiben(e), online = N.online(e), oF = stopp.length ? { stufe: 'C', text: '', liste: [] } : ohneFormular(T), geht = oF.liste.length > 0; f.appendChild(el('h3', '', 'Das macht SoLo'));
    var ul = el('ul'); da.forEach(function (x) { ul.appendChild(el('li', '', formularName(T, x) + (x.herkunft || x.vielleicht ? ' (' + [x.herkunft, x.vielleicht ? 'gilt möglicherweise nicht überall' : ''].filter(Boolean).join(', ') + ')' : ''))); }); if (brief.length) ul.appendChild(el('li', '', brief.length === 1 ? 'Fertiger Brief zum Ausdrucken' : brief.length + ' fertige Briefe zum Ausdrucken')); ul.appendChild(el('li', '', geht ? (oF.liste[0].nurBrief ? 'Kurzer Antrag als Brief' : 'Fertiger Antrag ohne Formular') + (da.length ? ', falls deine Stelle ein anderes Formular nimmt' : ' zum Unterschreiben') : 'Blatt zum Abschreiben' + (da.length ? ', falls deine Stelle ein anderes Formular nimmt' : ''))); if (geht && oF.liste[0].nurBrief) ul.appendChild(el('li', '', 'Blatt zum Abschreiben')); f.appendChild(ul);
    if (oF.text && !geht && !stopp.length && !brief.length) f.appendChild(el('p', 'aw-fertig-text', oF.text)); if (!da.length && !brief.length && !fremd && !(geht && !online)) f.appendChild(el('p', 'aw-klein', N.brief && N.brief(e) ? 'Sobald alle Angaben da sind, schreibt SoLo dir den fertigen Brief.' : online ? N.onlineText || 'Diesen Antrag stellst du im Internet. Auf dem Blatt stehen alle Antworten in der richtigen Reihenfolge.' : 'Für diesen Antrag hat SoLo kein passendes Formular. Hol dir das Formular bei deiner Stelle und schreibe die Antworten vom Blatt ab.'));
    if (online) { var a = el('a', 'aw-chip', 'Zum Online-Antrag'); a.href = online; a.target = '_blank'; a.rel = 'noopener'; f.appendChild(a); }
    da.filter(function (x, i, z) { return x.nurFuer && z.map(function (y) { return y.nurFuer; }).indexOf(x.nurFuer) === i; }).forEach(function (x) {
      f.appendChild(feldBauen({ art: 'jn', text: 'Ist diese Stelle für dich zuständig: ' + x.nurFuer + '?', hilfe: 'Dieses Formular gilt nur dort. Für jede andere Stelle ' + (geht ? 'nimm den Antrag ohne Formular.' : 'nimm das Blatt zum Abschreiben.') }, {}, stelle[x.vordruck], function (v) { da.forEach(function (y) { if (y.nurFuer === x.nurFuer) stelle[y.vordruck] = v; }); lauf++; zeichnen('#stelle.' + x.vordruck + ':' + v); }, 'stelle.' + x.vordruck)); });
    b.appendChild(f);

    // Was die Person selbst tut; nach dem Füllen mit dem Ergebnis noch einmal
    var teile = { lesen: [], hand: [], falls: [], beilegen: [] }, viele = l.length > 1; if (!(T.hand || {}).stellePruefen) N.hinweise(e).forEach(function (t) { teile.lesen.push({ t: t, wo: [] }); }); alle.filter(hinweis).forEach(function (y) { var t = [grundtext(y), y.q ? txt(wert(y.q.text, kontext(c.akte, y.x))) : ''].filter(Boolean).join(' '); if (t) teile.lesen.push({ t: t, wo: [] }); });
    l.forEach(function (x, i) { var li = [], r = erg[i] && erg[i].erg; try { li = x.vordruck ? N.eintraege(e, x) : []; } catch (_) { /* nur für den Wortlaut nötig */ } N.vonHand(e, x, r || undefined).forEach(function (h) { var t = handText(T, x, h, li, T.modul() || {}), so = sorte(h), z = teile[so === 'hand' && bedingt(t) ? 'falls' : so], w = z.filter(function (y) { return y.t === t; })[0]; if (!w) z.push(w = { t: t, wo: [] }); w.wo.push(i); }); });
    teile.hand = teile.hand.filter(function (y) { return /unterschr/i.test(y.t); }).concat(teile.hand.filter(function (y) { return !/unterschr/i.test(y.t); })); // Unterschrift zuerst
    [['lesen', N.onlineText ? 'Bitte zuerst lesen' : 'Bitte vor dem Drucken lesen'], ['hand', 'Musst du noch machen'], ['beilegen', 'Das legst du bei'], ['falls', 'Nur wenn es zutrifft']].forEach(function (z) {
      if (!teile[z[0]].length) return; var auf = z[0] === 'falls', kt = el(auf ? 'details' : 'div', 'aw-karte' + (z[0] === 'lesen' ? ' aw-offen' : auf ? ' aw-mehr' : '')); kt.setAttribute('data-af-teil', z[0]); kt.appendChild(auf ? el('summary', '', z[1] + ' (' + teile.falls.length + ')') : el('h3', '', z[1])); var je = {}, u = el('ul'); teile[z[0]].forEach(function (y) { if (viele && y.wo.length === 1 && (z[0] === 'hand' || auf)) (je[y.wo[0]] = je[y.wo[0]] || []).push(y.t); else u.appendChild(el('li', '', y.t)); }); if (u.firstChild) kt.appendChild(u);
      l.forEach(function (x, i) { if (!je[i]) return; kt.appendChild(el('p', 'aw-fett', x.vordruck ? formularName(T, x) : 'Für ' + (vorname(c.akte, x.person || 0) || 'dich'))); var v = el('ul'); je[i].forEach(function (t) { v.appendChild(el('li', '', t)); }); kt.appendChild(v); }); b.appendChild(kt);
    });
    mieteKarte(b, T, e);
    var kb = c.konto ? kontoBrauch(N, e, l, T) : null; if (kb) b.appendChild(knopf('aw-chip', 'Konto und Nummern auch eintragen lassen', function () { c.konto(kb, function (p) { privat = p ? kopie(p) : { personen: {} }; privat.personen = privat.personen || {}; ergebnis = {}; lauf++; S = s; zeichnen('h'); }); }));
    var frei = freiwillige(T, l, e); if (frei.length && !stopp.length) b.appendChild(knopf('aw-chip', 'Freiwillige Angaben ergänzen (' + frei.length + ')', function () { gehe(fragenSeite(frei, s)); }));
    b.appendChild(knopf('aw-chip', 'Meine Angaben ansehen und ändern', function () { gehe({ art: 'angaben', t: T }); })); if (!fremd) b.appendChild(el('p', '', N.onlineText ? 'Lies alles einmal durch. Du schickst den Antrag selbst ab, nicht SoLo.' : 'Lies alles einmal durch. Du unterschreibst den Antrag, nicht SoLo.'));

    // Ergebnis des letzten Füllens (nur für diesen Stand der Angaben; jede Änderung verwirft es)
    var ok = l.filter(function (x, i) { return erg[i] && erg[i].name; }), schlecht = l.map(function (x, i) { return erg[i] && erg[i].fehler ? { x: x, t: erg[i].fehler } : null; }).filter(Boolean);
    if (ok.length || schlecht.length) {
      var r = el('div', 'aw-karte aw-dateien'); r.setAttribute('data-af-teil', 'ergebnis'); r.appendChild(el('h3', '', ok.length ? 'Gespeichert' : 'Nicht ausgefüllt')); if (ok.length) { var u1 = el('ul'); ok.forEach(function (x) { u1.appendChild(el('li', '', formularName(T, x))); }); r.appendChild(u1); } schlecht.forEach(function (y) { r.appendChild(el('p', '', formularName(T, y.x) + ': ' + y.t)); });
      l.forEach(function (x, i) { var bei = erg[i] && erg[i].name ? N.beiblatt(e, x, erg[i].erg) : []; if (bei.length) r.appendChild(knopf('aw-chip', 'Beiblatt ansehen und drucken', function () { gehe({ art: 'blatt', t: T, zeilen: bei, titel: 'Beiblatt: ' + formularName(T, x) }); })); }); b.appendChild(r);
    }
    m = meldung('status'); m.textContent = s.meldung || ''; var kann = l.filter(fuellbar), stop = function () { if (!stopp.length) return false; m.textContent = 'Kläre zuerst, was oben unter „Fehlt noch“ steht.'; return true; };
    // Widerspruch zum Check zuerst klären (src/antragsweg-app.js abgleich): zeigt die App ihre Seite, ruft sie danach weiter auf
    var erst = function (tun) { if (!c.abgleich || !c.abgleich(function () { if (S === s) tun(); })) tun(); };
    var zumBlatt = function () { if (stop()) return; erst(function () { gehe({ art: 'blatt', t: T, titel: T.name + ': Blatt zum Abschreiben' }); }); }, zumAntrag = function () { if (!stop()) erst(function () { gehe(antragSeite(T)); }); }, zumBrief = function () { if (!stop()) erst(function () { gehe({ art: 'blatt', t: T, briefe: brief, titel: T.name + ': Brief' }); }); };
    unten([kann.length ? knopf('aw-weiter', kann.length > 1 ? 'Formulare ausfüllen und speichern' : 'Formular ausfüllen und speichern', function () { if (!stop()) { var g = geschuetzt(s); if (g !== s) gehe(g); else erst(function () { fuellen(s, kann, l); }); } }) : brief.length ? knopf('aw-weiter', 'Brief ansehen und drucken', zumBrief) : geht && !online ? knopf('aw-weiter', 'Antrag ansehen', zumAntrag) : knopf('aw-weiter', 'Blatt zum Abschreiben ansehen', zumBlatt),
      geht && (kann.length || online) ? knopf('aw-chip aw-zwei', 'Antrag ohne Formular', zumAntrag) : (kann.length || brief.length) && !geht ? knopf('aw-chip aw-zwei', 'Blatt zum Abschreiben', zumBlatt) : null, geht && oF.liste[0].nurBrief ? knopf('aw-chip', 'Blatt zum Abschreiben', zumBlatt) : null], true);
  }

  // ---------- Offene Fragen: nur eintragen, was feststeht (src/formulare-paket.js). Fund 28.12.2026: Bei „Fast fertig“ standen Zahl der Anlagen und Reihenfolge der Kinder nach dem halben Stand im Formular ----------
  // sicher[antrag] = { text, erg }: gilt für genau diesen Stand der Angaben
  var sicher = {}, FP = function () { return typeof FormularePaket !== 'undefined' ? FormularePaket : node ? require('./formulare-paket.js') : null; };
  // Nur angefangene Listenzeilen: Der Rechenteil kennt sie nicht und hielte den Antrag für fertig. Dann nur eintragen, was feststeht
  function angefangene(T) { return c ? offen(T).filter(function (e) { return e.x.angefangen; }) : []; }
  function sicherText(T) { return JSON.stringify([T.antrag, c.akte, privat, tag(), land()]); }
  function sicherDa(T) { var s = sicher[T.antrag]; return s && s.text === sicherText(T) ? s.erg : null; }
  function sicherRechnen(T, gilt) {
    if (!gueltigOffen(T).length) return Promise.resolve(null); var da = sicherDa(T), t = sicherText(T); if (da) return Promise.resolve(da);
    return FP().langsam({ T: T, N: V().fuer(T), e: umgebung(T, kopie(c.akte), kopie(privat)), tabellen: tabellen(), blatt: true, unbestaetigt: !!angefangene(T).length }, gilt, node).then(function (r) { if (r && gilt()) sicher[T.antrag] = { text: t, erg: r }; return r; });
  }
  // Seite mit Blatt oder Antrag ohne Formular: erst rechnen, dann zeichnen. true = es wird noch gerechnet
  function erstRechnen(s) {
    if (!gueltigOffen(s.t).length || sicherDa(s.t)) return false;
    if (node) { sicher[s.t.antrag] = { text: sicherText(s.t), erg: FP().rechnen({ T: s.t, N: V().fuer(s.t), e: umgebung(s.t, kopie(c.akte), kopie(privat)), tabellen: tabellen(), blatt: true, unbestaetigt: !!angefangene(s.t).length }) }; return false; }
    var n = lauf, ctx = c, gilt = function () { return ctx === c && S === s && n === lauf; }; kopf(); ueberschrift(s.titel, 'Einen Moment, SoLo füllt aus …'); sicherRechnen(s.t, gilt).then(function () { if (gilt()) zeichnen('h'); }, function () { if (gilt()) { S = { art: 'schluss', t: s.t }; zeichnen('h'); } }); return true;
  }
  function blattFest(T, z) { if (!gueltigOffen(T).length) return z; var r = sicherDa(T); return r ? FP().blattSicher(z, r.blatt || {}) : z; }

  // ---------- Füllen: nacheinander; Vorgang gewechselt, Seite verlassen oder etwas geändert → Rest verwerfen (docs/ASYNC-WEGE.md) ----------
  var FEHLER = { fassung: 'SoLo kennt diese Fassung des Formulars nicht und trägt deshalb nichts ein. {weg}', land: 'Das ist ein anderes Formular. {weg}', nichtLeer: 'Diese Datei ist schon ausgefüllt. Lade das leere Formular noch einmal herunter.', kaputt: 'Die Datei lässt sich nicht öffnen. Lade sie noch einmal herunter.', name: 'Der Name passt nicht in das Formular. {weg}', fehlt: 'Das leere Formular fehlt noch.' };
  // Womit es ohne amtliches Formular weitergeht
  function ausweg(T, t) { return t.replace('{weg}', ohneFormular(T).liste.length ? 'Nimm den Antrag ohne Formular.' : 'Nimm das Blatt zum Abschreiben.'); }
  function dateiname(t) { return t.replace(/[ÄÖÜäöüß]/g, function (z) { return { 'Ä': 'Ae', 'Ö': 'Oe', 'Ü': 'Ue', 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' }[z]; }).normalize('NFD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90) + '.pdf'; }
  // Das Holen der Vordrucke kann dauern. Danach gilt nichts von vorher: Lauf und Vorgang prüfen, Formulare und Sperren aus dem jetzigen Stand neu rechnen
  function fuellen(s, kann, alle) {
    if (!c.vordrucke) return fuellenAlle(s, kann, alle); var ctx = c, n = ++lauf, v = c.vorgang ? c.vorgang() : '', stand0 = JSON.stringify([c.akte, privat]), gilt = function () { return ctx === c && n === lauf && S === s && v === (ctx.vorgang ? ctx.vorgang() : ''); };
    var weiter1 = function () {
      if (!gilt()) return null; if (JSON.stringify([c.akte, privat]) !== stand0) { zeichnen(); return null; } var T = s.t, l = V().fuer(T).formulare(umgebung(T)), k = l.filter(fuellbar), g = geschuetzt(s);
      if (g !== s) { gehe(g); return null; } s.meldung = ''; zeichnen(); if (!k.length || offen(T).filter(function (y) { return !hinweis(y); }).some(sperrt)) return null; return fuellenAlle(s, k, l);
    }, schief = function () { if (!gilt()) return; s.meldung = 'Die leeren Formulare ließen sich nicht holen. Prüfe deine Internetverbindung und versuch es noch einmal. {weg}'; s.meldung = ausweg(s.t, s.meldung); zeichnen(); s.meldung = ''; };
    try { var r = c.vordrucke(kann.map(function (x) { return x.vordruck; }), weiter1); if (r && typeof r.then === 'function') r.then(null, schief); return r; } catch (_) { schief(); return null; }
  }
  function fuellenAlle(s, kann, alle) {
    var n = ++lauf, ctx = c, v = c.vorgang ? c.vorgang() : '', T = s.t, N = V().fuer(T), e = umgebung(T, kopie(c.akte), kopie(privat)), aus = {}, namen = kann.map(function (x) { return formularName(T, x); });
    var gilt = function () { return n === lauf && ctx === c && v === (ctx.vorgang ? ctx.vorgang() : ''); }, melde = function (t) { var m = box && box.querySelector('.aw-meldung'); if (m && gilt()) m.textContent = t; }, k = box.querySelector('.aw-weiter'); k.disabled = true; melde('Einen Moment, SoLo füllt aus …');
    var holen = function (f) { return ctx.pdf[f] ? ctx.pdf[f]() : Promise.resolve(null); };
    var fest = null; return Promise.all([holen('pdfjs'), holen('lib'), holen('zeichner').catch(function () { return null; }), holen('schrift').catch(function () { return null; })]).then(function (r) { return sicherRechnen(T, gilt).then(function (s) { fest = s; return r; }); }).then(function (r) {
      var liste = function (x) { if (!fest) return N.eintraege(e, x); var f = fest.gesperrt ? null : fest.formulare.filter(function (y) { return y.key === FP().formKey(x); })[0]; if (!f || f.unsicher) throw Object.assign(new Error('offen'), { code: f ? 'offen' : 'spaeter', frage: f && f.klaeren[0] ? klaerText(T, f.klaeren[0]) : '' }); return f.liste; };
      var w = { P: r[0], L: r[1], zeichner: r[2], schrift: r[3] };
      return kann.reduce(function (vor, x, i) { return vor.then(function () {
        if (!gilt()) return null; var platz = alle.indexOf(x);
        return ctx.pdf.vordruck(x.vordruck).then(function (roh) {
          if (!gilt()) return null; if (!roh) { aus[platz] = { fehler: FEHLER.fehlt }; return null; }
          return N.fuellen(w, roh, liste(x), x).then(function (erg) {
            if (!gilt()) return null; if (erg.nameZuLang || erg.blattLeer || erg.leer || !erg.bytes) { aus[platz] = { fehler: ausweg(T, FEHLER.name) }; return null; }
            return Promise.resolve(ctx.pdf.ausgeben(erg.bytes, dateiname(namen[i]))).then(function () { delete erg.bytes; aus[platz] = { name: namen[i], erg: erg }; });
          });
        }).catch(function (f) { aus[platz] = { fehler: f && f.code === 'spaeter' ? 'Noch keine Datei. Ergänze erst, was fehlt.' : f && f.code === 'offen' ? 'Erst eine Frage klären' + (f.frage ? ': ' + f.frage : '') : ausweg(T, FEHLER[(f || {}).code === 'nameZuLang' ? 'name' : (f || {}).code] || 'Das hat nicht geklappt. Versuch es noch einmal. {weg}') }; });
      }); }, Promise.resolve());
    }).then(function () {
      if (!gilt()) return; ergebnis[T.antrag] = aus; if (ctx.erzeugt) ctx.erzeugt(T, alle.filter(function (x, i) { return aus[i] && aus[i].name; }), e); var gut = Object.keys(aus).filter(function (i) { return aus[i].name; }).length; s.meldung = (gut ? (gut === 1 ? 'Ein Formular' : gut + ' Formulare') + ' gespeichert. ' : '') + (gut < kann.length ? (kann.length - gut === 1 ? 'Ein Formular hat' : kann.length - gut + ' Formulare haben') + ' nicht geklappt. Der Grund steht oben.' : 'Sieh nach, was du noch selbst einträgst.');
      zeichnen(); s.meldung = ''; var z = box.querySelector('[data-af-teil="ergebnis"]'); if (z) { z.tabIndex = -1; z.focus(); }
    }, function () { if (!gilt()) return; k.disabled = false; melde('Das hat nicht geklappt. Prüfe deine Internetverbindung und versuch es noch einmal.'); });
  }

  // ---------- Fertiger Antrag ohne amtliches Formular (src/antrag-fertig.js, Stufen und Belege docs/ANTRAGSFORM.md) ----------
  var FERTIG = function () { return typeof AntragFertig !== 'undefined' ? AntragFertig : typeof module !== 'undefined' && typeof require === 'function' ? require('./antrag-fertig.js') : null; };
  // Anträge, die eine Person für sich stellt: je Person ein eigener Antrag. feld = wo steht, dass sie beantragt; aus = Wert, wenn nicht
  var JE_PERSON = { ausweis: function (p) { p.sb = Object.assign({}, p.sb, { antrag: 'nein' }); }, bafoeg: function (p) { p.baf = Object.assign({}, p.baf, { will: 'nein', dran: 'nein' }); } };
  // Angaben, die sonst nur ins Formular von Hand kämen, aber in jeden Antrag gehören: aus „Konto und Nummern“, sonst „wird nachgereicht“
  function kontoZeilen(T, e, l, da) {
    var N = V().fuer(T), ohne = Object.assign({}, e, { privat: { personen: {} } }), pr = A().privatPassend(e.a, kopie(e.privat)) || {}, aus = [], kto = false, je = {}; l.forEach(function (x) { var h = []; try { h = N.vonHand(ohne, x); } catch (_) { /* Angaben fehlen noch */ } if (h.indexOf('konto') >= 0) kto = true; if (/^kinder(geld|zuschlag)$/.test(T.antrag)) ['steuer', 'geschlecht'].forEach(function (f) { if (h.indexOf(f) >= 0) je[f + (x.person || 0)] = [f, x.person || 0]; }); });
    var g = 'Konto und Nummern', ib = A().iban(pr.iban); if (kto && !da.some(function (z) { return /IBAN/.test(z.name); })) { aus.push({ gruppe: g, name: 'IBAN', wert: ib ? ib.replace(/(.{4})(?=.)/g, '$1 ') : '' }); if (txt(pr.inhaber)) aus.push({ gruppe: g, name: 'Konto gehört', wert: txt(pr.inhaber) }); }
    Object.keys(je).forEach(function (k) { var i = je[k][1], q = ((pr.personen || {})[(e.a.personen[i] || {}).id] || {}), n = e.a.personen.length > 1 ? ' von ' + (vorname(e.a, i) || umschreibung(e.a, i)) : ''; aus.push(je[k][0] === 'steuer' ? { gruppe: g, name: 'Steuer-ID' + n, wert: A().steuer(q.steuer) || '' } : { gruppe: g, name: 'Geschlecht' + n, wert: { w: 'weiblich', m: 'männlich', d: 'divers', k: 'keine Angabe' }[q.geschlecht] || '' }); }); return aus;
  }
  var KG_OFFEN = /^(zu:|feld:|zuLang:)|^(ehepartner|familienstandSeit|werBezieht|kindergeldnummerKinder|staatEuOderTitel|anlageAusland|ab18|ab25|pflegekindPruefen|weiterePerson)$/;
  // Was ohne Formular möglich ist: { stufe, text, liste: [fertiger Antrag je Person] }
  function ohneFormular(T) {
    var F = FERTIG(), N = V().fuer(T), e = umgebung(T), l = N.formulare(e), je = JE_PERSON[T.antrag], personen = je ? l.map(function (x) { return x.person || 0; }).filter(function (i, n, z) { return z.indexOf(i) === n; }) : [0], aus = { stufe: 'C', text: '', liste: [] }; if (!F || (N.brief && N.brief(e)) || !F.LEISTUNG[T.antrag]) return !F ? aus : Object.assign(aus, F.stufe({ antrag: T.antrag, a: e.a, land: e.land, zeilen: [], brief: !!(N.brief && N.brief(e)) }));
    personen.forEach(function (i) {
      var a1 = kopie(c.akte); if (je) a1.personen.forEach(function (p, n) { if (n !== i) je(p); }); var alt = c.akte, e1 = umgebung(T, a1), fragen = false, z = null, li = l.filter(function (x) { return !je || (x.person || 0) === i; }), st;
      z = N.blatt(e1); if (z) z = blattFest(T, z); if (!z) { fragen = true; z = leuteZeilen(T).concat(blattZeilen(T)); } z = z.map(function (y) { return { gruppe: gezaehlt(y.gruppe, y.wer), name: y.name, wert: y.wert, id: fragen ? y.id : undefined, wer: y.wer, andererElternteil: y.andererElternteil }; }); z = z.concat(kontoZeilen(T, e1, li, z));
      var hand = []; li.forEach(function (x) { var h = []; try { h = N.vonHand(e1, x); } catch (_) { /* Angaben fehlen noch */ } h.forEach(function (k) { hand.push({ h: k, t: /^beilage:/.test(k) ? handText(T, x, k, [], T.modul() || {}) : '' }); }); });
      // Kindergeld gilt nur ohne Formular, wenn nichts fehlt, was sonst von Hand dazukäme. „Nur wenn es zutrifft“ (Titel, Geburtsname, andere Anschrift …) fehlt nicht
      var fehlt = gueltigOffen(T).length + (T.antrag === 'kindergeld' ? hand.filter(function (y) { return KG_OFFEN.test(y.h); }).length : 0), o = { antrag: T.antrag, a: alt, tag: tag(), land: e1.land, zeilen: z, fragen: fragen, unterlagen: hand, offen: fehlt, personen: [i], stelle: c.stelle ? c.stelle(T.antrag) : null, viele: personen.length > 1,
        zweite: hand.some(function (y) { return y.h === 'unterschriftPartner'; }) ? 'Unterschrift der Partnerin oder des Partners' : '' };
      st = F.stufe({ antrag: T.antrag, a: alt, land: e1.land, zeilen: z, offen: fehlt, person: i }); if (aus.stufe === 'C' || st.stufe === 'B') { aus.stufe = st.stufe; aus.text = st.text; } aus.liste = aus.liste.concat(F.bauen(o));
    });
    return aus;
  }
  // Mehrere Personen ohne Namen, die keine Kinder sind: im Antrag gezählt, sonst fallen ihre Angaben unter einer Überschrift zusammen
  function gezaehlt(t, i) {
    var l = (c.akte.personen || []).filter(function (p, n) { return n && umschreibung(c.akte, n) === 'Weitere Person'; }), n = l.indexOf((c.akte.personen || [])[i]); return n < 0 || l.length < 2 ? t : t.replace(/^Weitere Person(?=:|$)/, 'Weitere Person ' + (n + 1));
  }
  function leuteZeilen(T) { var g = uebersicht(T).filter(function (y) { return y.key === 'leute'; })[0]; return g ? g.zeilen.map(function (y, i) { return { gruppe: 'Personen im Haushalt', name: gezaehlt(y[0], i + 1), wert: y[1].replace('lebt nicht bei dir', 'lebt nicht im Haushalt') }; }) : []; }
  // Vorschau und Druckfassung: dieselben Inhalte wie in der PDF (src/antrag-fertig.js pdf)
  function fertigBauen(d) {
    var F = FERTIG(), k = el('div', 'aw-fertig'), b = briefBauen({ absender: d.brief.absender, empfaenger: d.brief.empfaenger, betreff: d.betreff, absaetze: d.brief.absaetze, gruss: d.brief.gruss, unterschriften: d.unterschriften, ortlos: d.ortlos, anlagen: d.nurBrief ? [] : ['Angaben zum Antrag'] }); k.appendChild(b); if (d.nurBrief) return k;
    var w = el('div', 'aw-angaben'); w.appendChild(el('p', 'aw-fett', 'Angaben zum Antrag')); if (d.frage) w.appendChild(el('p', '', F.FRAGEN_SATZ)); d.gruppen.forEach(function (g) { w.appendChild(el('h3', '', g.titel)); var dl = el('dl', 'aw-werte'); g.zeilen.forEach(function (z) { var r = el('div'); r.appendChild(el('dt', '', z[0])); r.appendChild(el('dd', z[1] === F.NACH ? 'aw-leer' : '', z[1])); dl.appendChild(r); }); w.appendChild(dl); });
    w.appendChild(el('h3', '', 'Unterlagen')); w.appendChild(el('p', '', d.unterlagen.length ? F.LISTE : F.OHNE_LISTE)); if (d.unterlagen.length) { var ul = el('ul'); d.unterlagen.forEach(function (u) { ul.appendChild(el('li', '', u)); }); w.appendChild(ul); } w.appendChild(el('p', '', F.SCHLUSS)); w.appendChild(unterschriftBauen(d.unterschriften, d.ortlos)); k.appendChild(w); return k;
  }
  function unterschriftBauen(l, ortlos) { var u = el('div', 'aw-unterschrift'); u.appendChild(el('p', '', (ortlos ? 'Datum' : 'Ort, Datum') + ': ______________________________')); l.forEach(function (t) { u.appendChild(el('p', 'aw-luft', '______________________________')); u.appendChild(el('p', '', t)); }); return u; }
  var ORT_HILFE = 'Zum Beispiel, weil er oder sie Gewalt oder eine Entführung angedroht hat, dir nachstellt oder schon gewalttätig war. Hast du Angst davor, wähle „Ja“ und sprich mit dem Jugendamt darüber.';
  function ortRegel() { return typeof OrtGeheim !== 'undefined' ? OrtGeheim : require('./ort-geheim.js'); }
  function feldKarte(q, v, setz, id, dazu) { var k = el('div', 'aw-karte'); k.appendChild(feldBauen(q, {}, v, setz, id)); if (dazu) k.appendChild(el('p', 'aw-klein', dazu)); return k; }
  function antragSeite(T) { return { art: 'antrag', t: T, titel: T.name + ': Dein Antrag' }; }
  function antragZeigen(s) {
    if (erstRechnen(s)) return;
    var o = ohneFormular(s.t), l = o.liste; if (!l.length) { S = { art: 'schluss', t: s.t }; schlussZeigen(S); return; }
    kopf(); var b = ueberschrift(s.titel, ''); b.appendChild(el('p', 'aw-fertig-text', o.text)); b.appendChild(el('p', '', l[0].hinweis));
    var neu = function (fn, id) { return function (v) { if (fn(v) === false) return; sichern(); lauf++; zeichnen('#' + id + (/am/.test(id) ? '' : ':' + v)); }; };
    if (l[0].geheim === 'offen') b.appendChild(feldKarte({ art: 'jn', text: 'Muss euer Wohnort vor dem anderen Elternteil geheim bleiben?', hilfe: ORT_HILFE }, '', neu(function (v) { if (!v) return false; ortRegel().setzen(c.akte, v); }, 'ort.geheim'), 'ort.geheim', 'Bis du antwortest, bleibt deine Anschrift in diesem Schreiben leer.'));
    if (l[0].geheim === 'ja') { b.appendChild(el('p', '', ortRegel().TEXT.weg)); b.appendChild(el('p', 'aw-klein', ortRegel().TEXT.aufbewahren)); }
    // Schon ein kurzer Brief? Je Person gefragt; nach drei Monaten oder bei einem neuen Kind noch einmal (Regel: src/antrag-fertig.js vorab)
    l.forEach(function (d) {
      if (d.nurBrief) return; var vb = FERTIG().vorab(s.t.antrag, c.akte, d.person, tag()), wer = l.length > 1 ? (vorname(c.akte, d.person) && d.name || umschreibung(c.akte, d.person)) + ': ' : ''; if (!vb.frage && !(c.abgeschickt && c.abgeschickt())) return;
      var setz = function (werte) { FERTIG().vorabSetzen(s.t.antrag, c.akte, d.person, werte, tag()); }, k = feldKarte({ art: 'jn', text: wer + 'Hast du den kurzen Brief schon abgegeben oder abgeschickt?', hilfe: 'Dann schreibt SoLo dazu, dass dieser Antrag weiter gilt und du die Angaben nachreichst. Der Antrag steht trotzdem noch einmal drin.' }, vb.ab, neu(function (v) { setz({ ab: v, am: undefined }); }, 'vorab.ab.' + d.person), 'vorab.ab.' + d.person, vb.alt ? 'Der Brief ist älter als drei Monate. SoLo schreibt deshalb einen neuen Antrag.' : '');
      if (vb.ab === 'ja') k.appendChild(feldBauen({ art: 'datum', text: 'Von wann ist der Brief?' }, {}, vb.am, neu(function (v) { if (v && !A().datumLage(v, 'vor', tag())) return false; setz({ ab: 'ja', am: v }); }, 'vorab.am.' + d.person), 'vorab.am.' + d.person)); b.appendChild(k);
    });
    var nach = l.reduce(function (n, d) { return n.concat(FERTIG().offen(d).map(function (t) { return l.length > 1 && d.name ? d.name + ': ' + t : t; })); }, []), fehlt = nach.length; if (fehlt) b.appendChild(el('p', 'aw-klein', fehlt === 1 ? 'Eine Angabe fehlt noch. Dort steht „wird nachgereicht“.' : fehlt + ' Angaben fehlen noch. Dort steht „wird nachgereicht“.')); if (fehlt) { var nd = el('details', 'aw-mehr'), nu = el('ul'); nd.appendChild(el('summary', '', 'Wird nachgereicht (' + fehlt + ')')); nach.forEach(function (t) { nu.appendChild(el('li', '', t)); }); nd.appendChild(nu); b.appendChild(nd); }
    if (l[0].ohneAnschrift) { b.appendChild(el('p', 'aw-klein', 'Die Anschrift der Stelle trägst du selbst ein.')); var su = c.stelle && c.stelle(s.t.antrag); if (su && su.suche) { var a = el('a', 'aw-chip', 'Anschrift im Internet suchen'); a.href = su.suche; a.target = '_blank'; a.rel = 'noopener'; b.appendChild(a); } }
    var p = el('div', 'aw-blatt'); l.forEach(function (d) { p.appendChild(fertigBauen(d)); }); b.appendChild(p); var m = meldung('status'); m.textContent = s.meldung || '';
    unten([knopf('aw-weiter', l.length > 1 ? 'Anträge speichern' : 'Antrag speichern', function () { antragSpeichern(s, l); }), knopf('aw-chip aw-zwei', 'Drucken', function () { try { if (c.drucken) c.drucken(p, s.titel); else window.print(); if (c.erzeugt) c.erzeugt(s.t, 'blatt', umgebung(s.t)); } catch (_) { m.textContent = 'Drucken geht hier nicht. Speichere den Antrag und drucke die Datei aus.'; } })], true);
  }
  // Eine PDF je Antrag. Vorgang gewechselt, Seite verlassen oder etwas geändert → Rest verwerfen (docs/ASYNC-WEGE.md)
  function antragSpeichern(s, l) {
    var n = ++lauf, ctx = c, v = c.vorgang ? c.vorgang() : '', e = umgebung(s.t, kopie(c.akte), kopie(privat)), gilt = function () { return n === lauf && ctx === c && S === s && v === (ctx.vorgang ? ctx.vorgang() : ''); }, k = box.querySelector('.aw-weiter'), m = function (t) { var x = box && box.querySelector('.aw-meldung'); if (x && gilt()) x.textContent = t; }; k.disabled = true; m('Einen Moment, SoLo schreibt den Antrag …');
    return Promise.all([ctx.pdf.lib(), ctx.pdf.schrift ? ctx.pdf.schrift() : null]).then(function (r) {
      return l.reduce(function (vor, d) { return vor.then(function () { return gilt() ? FERTIG().pdf(r[0].PDFDocument ? r[0] : r[0].L || r[0], d, r[1]) : null; }).then(function (b) { return b && gilt() ? ctx.pdf.ausgeben(b, dateiname(d.dateiname)) : null; }); }, Promise.resolve());
    }).then(function () { if (!gilt()) return; if (ctx.erzeugt) ctx.erzeugt(s.t, 'blatt', e); k.disabled = false; m((l.length > 1 ? l.length + ' Anträge' : 'Antrag') + ' gespeichert. Jetzt ausdrucken, unterschreiben und abgeben.'); },
      function (f) { if (!gilt()) return; k.disabled = false; m((f || {}).code === 'zeichen' ? 'In deinen Angaben steht ein Zeichen, das SoLo nicht in die Datei schreiben kann. Tippe auf „Drucken“.' : 'Das hat nicht geklappt. Prüfe deine Internetverbindung oder tippe auf „Drucken“.'); });
  }

  // ---------- Blatt zum Abschreiben, Beiblatt, Brief: druckbar ----------
  function blattZeilen(T) {
    var z = V().fuer(T).blatt(umgebung(T)); if (z) return blattFest(T, z);
var e = umgebung(T), N = V().fuer(T), l = gruppen(angaben(T)).reduce(function (l, g) { return l.concat(g.liste.map(function (e) { var k = kontext(c.akte, e.x); return { gruppe: g.titel, name: txt(wert(e.q.text, k)), wert: klartext(e.q, k, e.q.lies(k)), id: e.x.id, wer: e.ziel }; })); }, []);
    gueltigOffen(T).forEach(function (e) { if (!e.q) return; var t = txt(wert(e.q.text, kontext(c.akte, e.x))), g = titel(e); if (!l.some(function (y) { return y.gruppe === g && y.name === t; })) l.push({ gruppe: g, name: t, wert: '', fehlt: true, id: e.x.id, wer: e.ziel }); });
    N.formulare(e).forEach(function (x) { N.vonHand(e, x).forEach(function (h) { if (sorte(h) !== 'hand') return; var t = handText(T, x, h, [], T.modul() || {}); if (!l.some(function (y) { return y.name === t; })) l.push({ gruppe: bedingt(t) ? 'Nur wenn es zutrifft' : 'Musst du noch machen', name: t, wert: '' }); }); }); var folge = []; l.forEach(function (y) { if (folge.indexOf(y.gruppe) < 0) folge.push(y.gruppe); });
    return l.sort(function (a, b) { return folge.indexOf(a.gruppe) - folge.indexOf(b.gruppe); });
  }
  // Ein Brief als druckbares Blatt; auch für den kurzen Antrag vorab (src/antragsweg-app.js)
  function briefBauen(r) {
    var d = el('div', 'aw-brief'); (r.absender || []).forEach(function (x) { d.appendChild(el('div', '', x)); }); d.appendChild(el('div', 'aw-luft')); (r.empfaenger || []).forEach(function (x) { d.appendChild(el('div', '', x)); }); if (!r.unterschriften) d.appendChild(el('p', '', 'Ort, Datum: ______________________________')); d.appendChild(el('p', 'aw-fett', r.betreff)); if (r.bezug) d.appendChild(el('p', '', r.bezug));
    (r.absaetze || []).forEach(function (x) { d.appendChild(el('p', '', x)); }); if (r.gruss) d.appendChild(el('p', '', r.gruss)); if (r.unterschriften) d.appendChild(unterschriftBauen(r.unterschriften, r.ortlos)); else { d.appendChild(el('p', 'aw-luft', '______________________________')); d.appendChild(el('p', '', 'Unterschrift')); } if ((r.anlagen || []).length) d.appendChild(el('p', '', 'Anlagen: ' + r.anlagen.join(', '))); return d;
  }
  function blattZeigen(s) {
    if (!s.briefe && !s.zeilen && erstRechnen(s)) return;
    kopf(); var b = ueberschrift(s.titel, s.briefe ? 'Ausdrucken, unterschreiben und abschicken.' : 'Zum Abschreiben oder Beilegen.'), p = el('div', 'aw-blatt'); if (s.briefe && FERTIG()) b.appendChild(el('p', 'aw-fertig-text', s.t && s.t.briefText || FERTIG().TEXT.B)); b.appendChild(p);
    if (s.briefe) s.briefe.forEach(function (r) { p.appendChild(briefBauen(r)); }); else {
      p.appendChild(el('p', 'aw-fett', s.titel)); var g = null, d = null; (s.zeilen || blattZeilen(s.t)).forEach(function (z) { if (z.gruppe !== g) { g = z.gruppe; p.appendChild(el('h3', '', g)); d = el('dl', 'aw-werte'); p.appendChild(d); } var w = el('div'); w.appendChild(el('dt', '', (z.zeile ? 'Zeile ' + z.zeile + ': ' : '') + z.name)); w.appendChild(el('dd', z.wert ? '' : 'aw-leer', z.wert || (z.fehlt ? 'fehlt noch' : 'bitte selbst eintragen'))); d.appendChild(w); });
    }
    var m = meldung('status'); unten([knopf('aw-weiter', 'Drucken', function () { try { if (c.drucken) c.drucken(p, s.titel); else window.print(); if (c.erzeugt && !s.zeilen) c.erzeugt(s.t, s.briefe ? 'brief' : 'blatt', umgebung(s.t)); } catch (_) { m.textContent = 'Drucken geht hier nicht. Du kannst das Blatt vom Bildschirm abschreiben.'; } })]);
  }

  // ---------- Schnittstelle für die App (wie src/antragsweg.js) ----------
  function vergessen() { S = null; verlauf = []; weg = {}; gesehen = {}; geprueft = {}; ergebnis = {}; sicher = {}; stelle = {}; zeilenStand = {}; langStand = {}; gemerkteAngaben = {}; beendet = {}; }
  function oeffnen(ziel0, ctx, s) {
    ruhen(); c = ctx; box = ziel0; lauf++; vergessen(); privat = c.privat ? kopie(c.privat) : { personen: {} }; privat.personen = privat.personen || {};
    if (!c.akte.personen || !c.akte.personen.length) Object.assign(c.akte, A().leer()); A().kennungen(c.akte); if (c.check && !personOffen()) A().ausCheck(c.akte, c.check.state, c.check.person, c.check.teile, tag()); S = null; if (c.eingebettet) { vorbereiten(); return; } if (s) geheZu(s); if (!S) gehe(naechste());
  }
  // s: 'haushalt', 'angaben:<antrag>', 'schluss:<antrag>', 'antrag:<antrag>' (Antrag ohne Formular), 'liste' oder die Kennung einer Fragen-Seite aus seite()
  function geheZu(s) {
    var m = /^(angaben|schluss|antrag):(.+)$/.exec(s), T = m && antraege().filter(function (t) { return t.antrag === m[2]; })[0]; vorbereiten();
    if (s === 'haushalt') { gehe({ art: 'haushalt' }); return true; } if (haushaltOffen()) return false; // ohne bestätigten Haushalt keine Fragen und kein Schluss
    if (T && m[1] !== 'angaben' && endeSeite()) { gehe(endeSeite()); return true; } if (T) { gehe(m[1] === 'schluss' && ungeprueft(T).length ? { art: 'angaben', t: T, pruefen: true } : m[1] === 'antrag' ? antragSeite(T) : { art: m[1], t: T }); return true; } if (s === 'liste') { gehe({ art: 'liste' }); return true; }
    var l = offen().filter(function (e) { return e.seite === s && (e.q || kindFehlt(e)); }); if (!l.length) return false; gehe(fragenSeite(l)); return true;
  }
  // ---------- Für den Arbeitsplatz: alle Angaben und offenen Fragen als Zeilen, Bearbeiten über dieselbe Fragen-Seite ----------
  var zeilenAlt = [];
  function zeilen() {
    if (haushaltOffen()) return (zeilenAlt = []); vorbereiten(); var l = [], da = {}, dazu = function (e, istOffen) {
      if (!e.q || !e.q.lies || da[e.key]) return; da[e.key] = true; var k = kontext(c.akte, e.x), v = ''; try { v = e.q.art === 'stand' ? '' : klartext(e.q, k, e.q.lies(k)); } catch (_) { v = ''; }
      l.push({ e: e, key: e.key, seite: e.x.seite, stand: e.q.art === 'stand', ziel: e.ziel, wer: e.ziel == null ? 'Alle' : e.ziel < 0 ? 'Anderer Elternteil' : vorname(c.akte, e.ziel) || umschreibung(c.akte, e.ziel), thema: titel(e, true), frage: txt(wert(e.q.text, k)), wert: leer(e.q.lies(k)) && !Array.isArray(e.q.lies(k)) ? '' : v, offen: istOffen, hinweis: istOffen && (hinweis(e) || ruht(e)), grund: istOffen && e.x.grund ? grundtext(e) : '', fuer: (e.fuer || [e.T]).map(function (t) { return t.name; }) });
    };
    offen().forEach(function (e) { dazu(e, true); }); if (!personOffen()) antraege().forEach(function (T) { angaben(T).forEach(function (e) { dazu(e, false); }); }); zeilenAlt = l; return l;
  }
  // Seite mit dieser Frage öffnen: offene Fragen derselben Seite zusammen, sonst die beantworteten; höchstens fünf
  function bearbeiten(key) {
    var z = zeilenAlt.filter(function (x) { return x.key === key; })[0]; if (!z) return false; var l = zeilenAlt.filter(function (x) { return x.e.seite === z.e.seite && x.offen === z.offen; }).map(function (x) { return x.e; }); l = ohneDoppelte(l, z.e); var n = schritt(l.length), i = Math.floor(l.indexOf(z.e) / n) * n; delete weg[z.key];
    var s = fragenSeite(l.slice(i, i + n)); if (!z.offen && s.bekannt) s.bekannt = zeilenAlt.filter(function (x) { return x.e.seite === z.e.seite; }).map(function (x) { return x.key; }); // Ändern: andere offene Fragen der Seite nicht dazwischenschieben, nur neue Folgefragen
    gehe(s); return true;
  }
  // Geänderte Ankreuzlisten und angefangene Zeilen ohne „Weiter“ warten als Entwurf (verlassen); bis dahin gilt die alte Antwort. → die beantworteten Fragen, bei denen etwas anderes wartet
  // kopf: auch erste, noch offene Antworten zu Name und Anschrift der ersten Person (kurzer Brief: sonst fehlten sie dort ohne Hinweis)
  var KOPF = /^(vor|nach|str|nr|plz|ort|anschrift)$/;
  function entwuerfe(T, kopf) {
    var d = c.akte.fragenEntwurf || {}; if (!Object.keys(d).length) return []; var auf = {}, text = function (v) { return JSON.stringify(Array.isArray(v) && v.every(function (y) { return typeof y !== 'object'; }) ? v.slice().sort() : v); }; var o = offen(T); o.forEach(function (e) { auf[e.key] = true; });
    var neu = !kopf ? [] : o.filter(function (e) { var w = d[entwurfKey(e)]; return !!w && !!e.q && !(e.x.person > 0) && KOPF.test(e.x.id) && w.wert !== undefined && text(w.wert) !== '""' && text(w.wert) !== '[]'; });
    return neu.concat(angaben(T).filter(function (e) { var w = d[entwurfKey(e)]; if (!w || auf[e.key]) return false; try { if (text(w.wert) !== text(alsKennung(e, { wert: e.q.lies(kontext(c.akte, e.x)) }).wert)) return true; } catch (_) { return true; } delete d[entwurfKey(e)]; return false; /* an und wieder aus: nichts wartet */ }));
  }
  // Neue Antwort im Klartext, und übernehmen ohne die Fragen-Seite noch einmal zu öffnen (src/antragsweg-app.js: vor dem Erstellen eines einzelnen Antrags)
  function entwurfText(e) { var d = ausKennung((c.akte.fragenEntwurf || {})[entwurfKey(e)]); if (!d) return ''; if (d.wert === undefined) { var ke = keineVon(e.q); return d.keine && ke ? txt(ke.text) || 'Nein' : ''; } if (Array.isArray(d.wert) && !d.wert.length && e.q.art === 'mehr') return 'Nichts davon'; return klartext(e.q, kontext(c.akte, e.x), d.wert); }
  function uebernimm(T, kopf) { ruhen(); /* eine offene Seite dahinter hielte den Stand vor der Änderung fest */ entwuerfe(T, kopf).forEach(function (e) { var n = entwurfKey(e), d = c.akte.fragenEntwurf[n]; try { eintragen(e, d); merken(e); } catch (_) { return; } delete c.akte.fragenEntwurf[n]; }); if (!Object.keys(c.akte.fragenEntwurf || {}).length) delete c.akte.fragenEntwurf; sichern(); }
  function verwerfen(T, kopf) { ruhen(); var d = c.akte.fragenEntwurf; if (!d) return; entwuerfe(T, kopf).forEach(function (e) { delete d[entwurfKey(e)]; }); if (!Object.keys(d).length) delete c.akte.fragenEntwurf; sichern(); }
  // Wie weit ist ein Antrag? { offen, ende }: Zahl der offenen Fragen; ende = Satz, warum der Antrag gerade nicht passt
  function antragStand(T) { var l = offen(T), e = l.filter(istEnde)[0]; return { offen: l.filter(function (x) { return !hinweis(x) && !ruht(x); }).length, ende: e ? endeText(T, e.x) || grundtext(e) || 'passt im Moment nicht' : '' }; }
  function privatNeu(p) { if (!c) return; privat = kopie(p) || { personen: {} }; privat.personen = privat.personen || {}; ergebnis = {}; } // Person ist zurück, ihre Nummern auch (src/antragsweg-app.js)
  function zuruecksetzen() { ruhen(); lauf++; vergessen(); privat = null; if (box) box.textContent = ''; c = null; box = null; }
  function seite() { return !S ? '' : S.art === 'fragen' || S.art === 'stand' ? S.schluessel : S.art !== 'haushalt' && S.t ? S.art + ':' + S.t.antrag : S.art; }
  // Sprachwechsel: Die App baut den Kasten neu und öffnet dieselbe Akte wieder. Was schon bestätigt, übersprungen oder gelesen ist, gilt weiter (geprueft hängt am Wortlaut der Angaben), sonst käme „Stimmt alles?“ noch einmal
  function seitenStand() { return c ? { seite: seite(), geprueft: geprueft, weg: weg, gesehen: gesehen, stelle: stelle, beendet: beendet, verlauf: verlauf, s: S } : null; }
  function wieder(m) { if (!c || !m) return; geprueft = m.geprueft; weg = m.weg; gesehen = m.gesehen; stelle = m.stelle; beendet = m.beendet; verlauf = m.verlauf; S = null; if (!frageWieder(m.s) && (!m.seite || !geheZu(m.seite))) { S = null; gehe(naechste()); } verlauf = m.verlauf; }
  // Eine Seite mit Fragen aus mehreren Themen („Fragen zu dir“) hat keine eigene Kennung: dieselbe Seite wie beim Zurückgehen neu zeichnen
  function frageWieder(s) {
    if (!s || s.art !== 'fragen' || !s.wer || kennungen().indexOf(s.wer) !== 0 || haushaltOffen()) return false;
    lauf++; zeilenStand = {}; langStand = {}; try { S = geschuetzt(s); beginnen(S); zeichnen('h'); return true; } catch (_) { return false; }
  }
  // Dieselbe Seite noch einmal zeichnen (die App hatte im Kasten etwas anderes gezeigt: Vordrucke holen, Konto)
  function nochmal() { if (!c || !S) return false; if (S.art === 'fragen' && !S.vorher) beginnen(S); /* nach ruhen(): Eingaben bleiben Entwurf bis „Weiter“ */ lauf++; zeichnen('h'); return true; }
  // Für „Formulare jetzt ansehen“ (src/formulare-seite.js): anderer Kasten, angefangene Seite als Entwurf sichern, Antrag ohne Formular, Wortlaut zu „selbst eintragen“
  function kasten(e) { box = e; }
  function frageKurz(e) { var i = e.ziel, w = i == null || i < 1 ? '' : umschreibung(c.akte, i), t = e.q ? txt(wert(e.q.text, kontext(c.akte, e.x))) : 'Wer lebt bei dir?'; return w && t.indexOf(w) < 0 ? t + ' (' + w + ')' : t; }
  // Welche offene Frage entscheidet, ob es dieses Formular überhaupt gibt?
  function klaerText(T, x) { var l = offen(T), k = eintrag(T, Object.assign({}, x)).key, e = l.filter(function (y) { return y.key === k; })[0] || l[0]; return e ? frageKurz(e) : ''; }
  function klaerKey(T, x) { return eintrag(V().tabelle(T), Object.assign({}, x)).key; }
  function abbrechen() { if (c) { verlassen(S); S = null; verlauf = []; if (box) box.textContent = ''; } }
  return { ruhen: ruhen, festhalten: function () { verlassen(S); }, kontoBrauch: function (T) { T = V().tabelle(T); var N = V().fuer(T), e = umgebung(T); return kontoBrauch(N, e, N.formulare(e), T); }, angefangene: function (T) { return angefangene(V().tabelle(T)).map(function (e) { return Object.assign({}, e.x); }); }, frageWortlaut: function (q, a, x) { var alt = c; c = c || { akte: a }; try { return txt(wert(q.text, kontext(a, x))); } finally { c = alt; } }, privatNeu: privatNeu, kasten: kasten, verlassen: abbrechen, ohneFormular: function (T, erg) { T = V().tabelle(T); if (erg) sicher[T.antrag] = { text: sicherText(T), erg: erg }; return ohneFormular(T); }, beuge: beuge, frageText: function (e) { return frageKurz(e); }, themaText: function (e) { var s = ((e.T || {}).seiten || {})[e.x.seite] || {}, t = titel(e); return s.kurz ? t.replace(txt(s.titel), s.kurz) : t; }, eintragFuer: function (T, x) { try { var e = eintrag(V().tabelle(T), Object.assign({}, x)); e.x = Object.assign({}, x); return e.q && !hinweis(e) ? { key: e.key, text: frageKurz(e) } : null; } catch (_) { return null; } }, klaerKey: function (T, x) { try { return klaerKey(T, x); } catch (_) { return ''; } }, handText: function (T, x, h, liste) { return handText(T, x, h, liste, (T.modul && T.modul()) || {}); }, brief: briefBauen, zeilen: function () { return c ? zeilen() : []; }, bearbeiten: function (k) { return c ? bearbeiten(k) : false; }, entwuerfe: function (T, kopf) { return c ? entwuerfe(V().tabelle(T), kopf).map(function (e) { return { key: e.key, text: frageKurz(e), neu: entwurfText(e) }; }) : []; }, uebernimm: function (T, kopf) { if (c) uebernimm(V().tabelle(T), kopf); }, verwerfen: function (T, kopf) { if (c) verwerfen(V().tabelle(T), kopf); }, antragStand: function (T) { return antragStand(V().tabelle(T)); }, haushaltOffen: function () { return c ? haushaltOffen() : true; }, oeffnen: oeffnen, zurueck: zurueck, nochmal: nochmal, merken: seitenStand, wieder: wieder, zuruecksetzen: zuruecksetzen, seite: seite, gehe: function (s) { return c ? geheZu(s) : false; }, offen: function (T) { return c ? offen(T && V().tabelle(T)) : []; }, angaben: function (T) { return c ? angaben(V().tabelle(T)) : []; }, uebersicht: function (T) { return c ? uebersicht(V().tabelle(T)).map(function (g) { return { titel: g.titel, zeilen: g.zeilen.map(function (z, i) { var n = g.liste[i] ? nichtAngekreuzt(g.liste[i]) : []; return z.concat(n); }) }; }) : []; } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Antragsfragen;
