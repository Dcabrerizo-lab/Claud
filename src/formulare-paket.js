// „Formulare jetzt ansehen“: Was darf schon jetzt in ein Formular, obwohl noch Angaben fehlen? Auftrag David 28.12.2026. Rein, ohne DOM, ohne Speicher. Bildschirm: src/formulare-seite.js. Test: test/test-formulare-paket.js
// Ein Rechenteil (src/<x>-antrag.js) rechnet mit einem Haushalt. Fehlt eine Antwort, kann ein Eintrag trotzdem dastehen und später anders lauten (Zahl der Kinder, Reihenfolge der Personen, „Nein“ aus fehlender Antwort).
// Deshalb gilt ein Eintrag nur, wenn er feststeht, gleich wie die offenen Fragen beantwortet werden:
//   1. je offener Frage: jede mögliche Antwort auf einer Kopie ausprobieren (varianten)
//   2. mehrmals alles Offene bis zum Ende beantworten (durchlauf), damit auch Folgefragen zählen
// Was in einem dieser Fälle fehlt oder anders lautet, bleibt leer. Die Kopien verlassen diese Datei nie.
// Nebenbei zeigt 1., welche Frage welches Feld füllt (felder): Liste „fehlt noch“ je Formular und die offenen Stellen in der Ansicht des Formulars.
var FormularePaket = (function () {
  'use strict';
  /* global FragenGemeinsam, FragenVerzeichnis */
  var node = typeof module !== 'undefined' && typeof require === 'function';
  var G = function () { return typeof FragenGemeinsam !== 'undefined' ? FragenGemeinsam : node ? require('./fragen/gemeinsam.js') : null; }, V = function () { return typeof FragenVerzeichnis !== 'undefined' ? FragenVerzeichnis : node ? require('./fragen/verzeichnis.js') : null; };
  var LAEUFE = 8, SCHRITTE = 400, WAHL = 14; // Durchläufe je Antrag, Fragen je Durchlauf, Antworten je Frage
  function kopie(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function wert(v, k) { return typeof v === 'function' ? v(k) : v; }
  function txt(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  // Kennung und Inhalt eines Eintrags (zwei Formen: { k } bzw. Jobcenter { feld, ja })
  function feldVon(q) { return q.k || q.feld + (typeof q.ja === 'boolean' ? (q.ja ? '=ja' : '=nein') : ''); }
  function inhalt(q) { return q.wert === undefined ? 'X' : String(q.wert); }
  // Die Liste trägt manchmal Zusätze (liste.art = Fassung des Vordrucks): bleiben erhalten
  function ohneUnsichere(l, zu) { var n = l.filter(function (q) { return !zu[feldVon(q)]; }); Object.keys(l).forEach(function (k) { if (!/^\d+$/.test(k)) n[k] = l[k]; }); return n; }
  function formKey(x) { return (x.vordruck || '') + '/' + (x.person || 0); }

  // Immer dieselben „zufälligen“ Antworten: gleicher Haushalt, gleiches Ergebnis
  function wuerfel(s) { s = s >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function wahlen(q, k) { return (wert(q.wahl, k) || []).map(function (y) { return y[0]; }); }
  var ALLEIN = /^(keine|keins|keiner|nichts|nein|weiss|weissnicht|unbekannt|offen)$/i;

  // Mögliche Antworten auf eine Frage; bei Text, Zahl und Datum genügen Beispiele
  function moeglich(q, k, z) {
    var w = [], a = q.art, l, jahr = +String(k.tag).slice(0, 4);
    if (a === 'jn') w = ['ja', 'nein']; else if (a === 'stand') w = [true]; else if (a === 'wahl' || a === 'person') w = wahlen(q, k);
    else if (a === 'mehr') { l = wahlen(q, k); w = l.map(function (x) { return [x]; }); var voll = l.filter(function (x) { return !ALLEIN.test(x) && !(q.allein && q.allein.indexOf(x) >= 0); }); if (voll.length > 1) w.unshift(voll); }
    else if (a === 'datum') w = ['03.02.' + (jahr - 36), '03.02.' + (jahr - 8), '03.02.' + (jahr - 1), '03.02.' + (jahr - 70), '03.02.' + (jahr + 1)]; else if (a === 'monat') w = ['02.' + (jahr - 1), '11.' + (jahr + 1)];
    else if (a === 'betrag') w = ['417,38', '0', '2.963,00']; else if (a === 'zahl') w = ['7', '1', '43']; else if (a === 'text') w = ['Zzyx', '91054', 'deutsch', 'türkisch'];
    else if (a === 'liste') w = liste(q, k, z);
    if (wert(q.weiss, k)) w.push('weiss'); if (a === 'liste' && (q.keine || q.leer)) w.push(KEINE);
    if (w.length > WAHL) w = w.slice(0, 8).concat(w.slice(-(WAHL - 8))); return w;
  }
  // Höchstens n Antworten, gleichmäßig verteilt, erste und letzte immer dabei
  function wenige(w, n) { if (w.length <= n) return w; var a = []; for (var i = 0; i < n; i++) a.push(w[Math.round(i * (w.length - 1) / (n - 1))]); return a; }
  var KEINE = { keine: true };
  // Was in der Liste schon steht, bleibt: nur Lücken füllen oder eine Zeile anfügen
  function liste(q, k, z) {
    var da = []; try { da = (q.lies(k) || []).filter(function (o) { return o && typeof o === 'object'; }); } catch (_) { da = []; }
    var voll = function (art) { return da.map(function (o) { return zeile(q, k, art, z, o); }); }, neu = function (art) { return zeile(q, k, art, z); };
    if (!da.length) return [[neu(0)], [neu(1)], [neu(2)]].concat(q.max === 1 ? [] : [[neu(0), neu(1)]]); return [voll(0), voll(1)].concat(q.max === 1 ? [voll(2)] : [voll(0).concat(neu(0)), voll(1).concat(neu(1))]);
  }
  // Eine Zeile einer Liste: art 0 = erste, 1 = letzte Möglichkeit, 2 = gewürfelt
  function zeile(q, k, art, z, da) {
    var o = Object.assign({}, da); Object.keys(q.felder || {}).forEach(function (f) { var u = q.felder[f], kk = Object.assign({}, k, { eintrag: o }), l; if ((da && txt(da[f])) || (u.wenn && !u.wenn(kk))) return; if (/^(ag)?plz$/i.test(f)) { o[f] = '91054'; return; } l = moeglich(u, kk, z).filter(function (x) { return x !== KEINE; }); if (l.length) o[f] = l[art === 2 && z ? Math.floor(z() * l.length) : art === 1 ? l.length - 1 : 0]; }); return o;
  }

  // ---------- Ein Antrag als Rechnung: { T (Tabelle), N (Verzeichnis), e: { a, privat, tag, land, form } } ----------
  function frage(T, x, tabellen) { var q = (T.fragen || {})[x.id] || G().fragen[x.id]; if (q) return q; var t = (tabellen || []).filter(function (y) { return (y.seiten || {})[x.seite] && (y.fragen || {})[x.id]; })[0]; return t ? t.fragen[x.id] : null; }
  function kontext(e, x) { var i = x.person == null ? null : x.person, n = function (j) { return txt(((e.a.personen || [])[j] || {}).vor) || (j ? 'Diese Person' : 'Du'); }; return { a: e.a, privat: e.privat, tag: e.tag, land: e.land, form: x.form !== undefined ? x.form : e.form, i: i, p: i == null ? null : e.a.personen[i], x: x, name: i == null ? '' : n(i), namen: n }; }
  function offen(r, e) { if (r.T.lauf) r.T.lauf(e.a, e.tag, e.land); var l = r.N.fehlende(e).filter(function (x) { return !x.weiter; }); if (r.T.buendeln) l = r.T.buendeln(l, e.a).filter(function (x) { return !x.weiter; }); return l; }
  function mit(e) { return Object.assign({}, e, { a: kopie(e.a), privat: kopie(e.privat) }); }
  function antworten(r, e, x, v) {
    var q = frage(r.T, x, r.tabellen), k = kontext(e, x); if (!q || !q.setz) return false; if (v === KEINE) { if (q.keine && q.keine.setz) q.keine.setz(k, true); else q.setz(k, []); return true; }
    if (V().umzugsfrage(x)) V().umzug(e.a, r.T, v, e.tag, function () { q.setz(k, v); }); else q.setz(k, v); return true;
  }
  // Antrag ohne Formular und Blatt zum Abschreiben: Zeilen { gruppe, name, wert }. Gleiche Regel wie für die Felder eines Vordrucks. Gleiche Überschrift und gleicher Name mehrmals: der Reihe nach gezählt
  var BLATT = 'blatt/0';
  function zeilenKeys(l) { var n = {}; return (l || []).map(function (z) { var k = txt(z.gruppe) + '|' + txt(z.name); n[k] = (n[k] || 0) + 1; return k + '|' + n[k]; }); }
  function blattFelder(l) { var o = {}, k = zeilenKeys(l); (l || []).forEach(function (z, i) { if (txt(z.wert)) o[k[i]] = txt(z.wert); }); return o; }
  // Zeilen, die noch nicht feststehen, leeren. fest: { Kennung: Wert } aus dem Ergebnis
  function blattSicher(l, fest) { var k = zeilenKeys(l); return (l || []).map(function (z, i) { return !txt(z.wert) || fest[k[i]] === txt(z.wert) ? z : Object.assign({}, z, { wert: '', fehlt: true }); }); }
  // Alle Formulare mit ihren Einträgen: { 'KG1/0': { x, liste, feld: { Kennung: Inhalt } } }
  function eintraegeVon(r, e) {
    var o = {}; if (r.T.lauf) r.T.lauf(e.a, e.tag, e.land); if (r.blatt) o[BLATT] = { x: { vordruck: '' }, liste: [], feld: blattFelder(r.N.blatt(e)) }; r.N.formulare(e).forEach(function (x) { if (!x.vordruck) return; var l = r.N.eintraege(e, x), f = {}; l.forEach(function (q) { f[feldVon(q)] = inhalt(q); }); o[formKey(x)] = { x: x, liste: l, feld: f }; }); return o;
  }
  // Alles Offene bis zum Ende beantworten. Entsteht ein Widerspruch, war es keine mögliche Antwort: zurück und eine andere nehmen. Findet sich keine, bleibt die Frage offen. Schon Bekanntes bleibt so, wie es ist
  function durchlauf(r, e0, nr) {
    var e = mit(e0), z = wuerfel(nr * 7919 + 17), l = offen(r, e), x, q, w, vor, neu, m, lass = {}, mal = {}, key, frei; for (var s = 0; s < SCHRITTE; s++) {
      if (l.some(function (y) { return y.id === 'keinKind'; })) return null; frei = l.filter(function (y) { return !lass[schluessel(y)]; }); if (!frei.length) break;
      x = frei[Math.floor(z() * frei.length)]; key = schluessel(x); if ((mal[key] = (mal[key] || 0) + 1) > 3) { lass[key] = true; continue; } /* bleibt trotz Antwort offen (Datum nicht möglich …): nicht im Kreis drehen */ q = frage(r.T, x, r.tabellen); w = q && q.setz ? moeglich(q, kontext(e, x), z) : []; if (!w.length) { lass[schluessel(x)] = true; continue; }
      if (/^(status|will|antrag)$/.test(x.id) && z() < 0.7) { var ja = w.filter(function (y) { return /^(beantragen|ja|bafoeg|bab|abg)$/.test(y); }); if (ja.length) w = ja; }
      if (/^plz$/.test(x.id)) w = ['91054']; if (x.id === 'geb' && x.person) w = (e.a.personen[x.person] || {}).rolle === 'kind' ? w.slice(1, 3) : w.slice(0, 1);
      vor = JSON.stringify([e.a, e.privat]); for (m = 0; m < 7; m++) { if (m) zurueck(e, vor); antworten(r, e, x, w[!m && nr < 2 && s < 200 ? (nr ? w.length - 1 : 0) : Math.floor(z() * w.length)]); neu = offen(r, e); if (geht(e, neu)) break; }
      if (m === 7) { zurueck(e, vor); lass[schluessel(x)] = true; l = offen(r, e); } else l = neu;
    } return eintraegeVon(r, e);
  }
  function zurueck(e, vor) { var alt = JSON.parse(vor); e.a = alt[0]; e.privat = alt[1]; }
  function geht(e, l) { return !passtNicht(e) && !l.some(function (y) { return NICHT.test(y.grund || ''); }); }
  // Nach einer Antwort: was dadurch neu gefragt wird, ebenfalls beantworten (Zeilen einer Tabelle rücken oft erst dann nach). null = nichts Neues
  // Kein Widerspruch zu dem, was die Person selbst eingegeben hat: Steht eine Anschrift da, ist „ohne feste Wohnung“ keine Lücke, sondern eine Änderung (die Frage dazu bleibt offen und steht in der Liste)
  function passtNicht(e) { var a = e.a, p = (a.personen || [])[0] || {}; return !!txt(p.str) && !!txt(p.ort) && ((p.jn || {}).keinWohnsitz === 'ja' || (a.gs || {}).wohnart === 'ohne' || (a.wbs || {}).ohneWohnung === 'ja' || (a.wbs || {}).statusBE === 'ohne'); }
  function schluessel(x) { return JSON.stringify([x.id, x.person, x.wer, x.bereich, x.elternteil, x.nr, x.bei, x.teil]); }
  var GRUPPE = 16, EINZELN = /^(kind|person|personGewechselt|status|will|antrag|umgezogen|wohnen|wohnart|geb|plz|anschrift|gleich:.*)$/; // ändern Antrag, Personen oder Wohnung: immer für sich
  function folgen(r, e, l0) {
    var da = {}, z = wuerfel(4711), n = 0, l, neu, q, w, vor = null; l0.forEach(function (y) { da[schluessel(y)] = true; });
    for (; n < 5; n++) { // je Runde alles Neue auf einmal: Nach jeder einzelnen Antwort neu zu rechnen dauerte bei der Sozialhilfe Sekunden
      l = offen(r, e); if (!geht(e, l)) return n ? eintraegeVon(r, vor) : null; neu = l.filter(function (y) { return !da[schluessel(y)]; }); if (!neu.length) break; vor = mit(e);
      neu.forEach(function (x) { da[schluessel(x)] = true; q = frage(r.T, x, r.tabellen); if (!q || !q.setz) return; try { w = moeglich(q, kontext(e, x), z); if (w.length) antworten(r, e, x, w[0]); } catch (_) { /* gilt nach einer anderen Antwort nicht mehr */ } });
    }
    return n ? eintraegeVon(r, e) : null;
  }
  var NICHT = /^(widerspruch|sperre|haushaltNeu|personenwechsel)$/;
  // Schritte einzeln aufrufbar, damit das Handy dazwischen reagieren kann: beginnen → schritt() bis fertig → ergebnis
  // → { gesperrt: true, wenn erst etwas zu klären ist, formulare: [{ x, liste: sichere Einträge, weg: [Kennung], fehlt: [Nummer der offenen Frage] (nur mit genau), hand: [Kürzel], vielleicht }], offen: [{ x, felder: { Formular: [Kennung] } }], spaeter: Formulare, die je nach Antwort noch dazukommen }
  function beginnen(o) {
    var r = { T: o.T, N: o.N || V().fuer(o.T), tabellen: o.tabellen || [], blatt: !!o.blatt }, e = mit(o.e), l, basis, zu = {}, auf = {}, aufgaben = [], i, spaet = {}, erg = { gesperrt: false, formulare: [], offen: [], spaeter: [] };
    l = offen(r, e); erg.gesperrt = l.some(function (x) { return NICHT.test(x.grund || ''); }); erg.keinKind = l.some(function (x) { return x.id === 'keinKind'; });
    if (erg.gesperrt || erg.keinKind) { erg.offen = l.map(function (x) { return { x: x, felder: {} }; }); return { fertig: true, ergebnis: erg, schritt: function () { return true; } }; }
    basis = eintraegeVon(r, e); Object.keys(basis).forEach(function (f) { zu[f] = {}; auf[f] = 0; }); erg.offen = l.map(function (x) { return { x: x, felder: {} }; });
    // „Stimmt das noch?“ offen: Der Rechenteil trägt nur Festes ein. Ausprobiert wird darum mit bestätigten Angaben, sonst fiele eine Abhängigkeit nicht auf
    var es = mit(e), nurStand = function (x) { return (frage(r.T, x, r.tabellen) || {}).art === 'stand'; }; for (i = 0; i < 6; i++) { var st = offen(r, es).filter(nurStand); if (!st.length) break; st.forEach(function (x) { try { antworten(r, es, x, true); } catch (_) { /* bleibt offen */ } }); } if (!geht(es, offen(r, es))) es = mit(e);
    var basisS = eintraegeVon(r, es), lS = offen(r, es);
    var vergleiche = function (neu, y, folge) { // y = Eintrag der offenen Frage oder null beim ganzen Durchlauf; folge: auch Folgefragen beantwortet, deren neue Felder gehören nicht zu y
      if (!neu) return; Object.keys(neu).forEach(function (f) { if (!basis[f] && f !== BLATT) spaet[neu[f].x.vordruck] = neu[f].x; }); Object.keys(basis).forEach(function (f) {
        var b = basis[f].feld, n = neu[f]; if (!n) { auf[f]++; return; } Object.keys(b).forEach(function (k) { if (n.feld[k] !== b[k]) { zu[f][k] = true; if (y) dazu(y, f, k); } }); if (y && !folge) Object.keys(n.feld).forEach(function (k) { if (((basisS[f] || {}).feld || b)[k] === undefined) dazu(y, f, k); });
      });
    };
    var dazu = function (y, f, k) { var t = y.felder[f] = y.felder[f] || []; if (t.indexOf(k) < 0) t.push(k); };
    aufgaben.push(function () { vergleiche(basisS, null); });
    // Eine Gruppe von Antworten zugleich ausprobieren, sonst wären es bei der Sozialhilfe über 500 volle Rechnungen. Widersprechen sie sich, beide Hälften einzeln. genau: jede Antwort für sich, dann ist auch klar, welche Frage welches Feld füllt
    var reihen = [], probe = function (l1) {
      var e1 = mit(es), neu = null, y = o.genau ? l1[0][0] : null; try { l1.forEach(function (z) { try { antworten(r, e1, z[0].x, z[1]); } catch (f) { if (l1.length === 1) throw f; } });
        if (!geht(e1, offen(r, e1))) { if (l1.length > 1) { var m = Math.ceil(l1.length / 2); [l1.slice(0, m), l1.slice(m)].forEach(function (t) { aufgaben.push(function () { probe(t); }); }); } return; } neu = eintraegeVon(r, e1); } catch (_) { return; }
      vergleiche(neu, y); try { vergleiche(folgen(r, e1, l.concat(lS)), y, true); } catch (_) { /* Folgefrage ohne Antwort */ }
    };
    var proben = Math.max(4, Math.min(WAHL, Math.floor(400 / (l.length || 1)))); // sehr viele offene Fragen (Sozialhilfe: über 100): weniger Antworten je Frage, die ganzen Durchläufe decken den Rest ab
    erg.offen.forEach(function (y) { if (nurStand(y.x)) return; var q = frage(r.T, y.x, r.tabellen), w = []; try { w = q && q.setz ? moeglich(q, kontext(mit(es), y.x)) : []; } catch (_) { w = []; }
      w = wenige(w, proben); if (o.genau || EINZELN.test(y.x.id)) w.forEach(function (v) { aufgaben.push(function () { probe([[y, v]]); }); }); else w.forEach(function (v, n) { (reihen[n] = reihen[n] || []).push([y, v]); }); });
    reihen.forEach(function (l1) { for (var g = 0; g < l1.length; g += GRUPPE) (function (teil) { aufgaben.push(function () { probe(teil); }); })(l1.slice(g, g + GRUPPE)); });
    if (l.length) for (i = 0; i < (o.laeufe || LAEUFE); i++) (function (n) { aufgaben.push(function () { var d = null; try { d = durchlauf(r, e, n); } catch (_) { d = null; } vergleiche(d, null); }); })(i);
    var nr = 0, lauf = { fertig: false, ergebnis: null, anteil: function () { return aufgaben.length ? nr / aufgaben.length : 1; }, schritt: function () {
      if (nr < aufgaben.length) { aufgaben[nr++](); return false; }
      if (!lauf.fertig) {
        if (basis[BLATT]) { erg.blatt = {}; Object.keys(basis[BLATT].feld).forEach(function (k) { if (!zu[BLATT][k]) erg.blatt[k] = basis[BLATT].feld[k]; }); }
        erg.formulare = Object.keys(basis).filter(function (f) { return f !== BLATT; }).map(function (f) {
          var b = basis[f], nurHier = erg.offen.map(function (y, n) { return y.felder[f] ? n : -1; }).filter(function (n) { return n >= 0; }), nirgends = erg.offen.map(function (y, n) { return Object.keys(y.felder).length ? -1 : n; }).filter(function (n) { return n >= 0; }), hand = []; try { hand = r.N.vonHand(e, b.x); } catch (_) { hand = ['unterschrift']; }
          return { key: f, x: b.x, liste: ohneUnsichere(b.liste, zu[f]), weg: Object.keys(zu[f]), fehlt: o.genau ? nurHier.concat(nirgends).sort(function (p, q) { return p - q; }) : null, hand: hand, unsicher: auf[f] > 0 };
        }); erg.e = e; erg.spaeter = Object.keys(spaet).filter(function (v) { return !erg.formulare.some(function (f) { return f.x.vordruck === v; }); }).map(function (v) { return spaet[v]; }); lauf.ergebnis = erg; lauf.fertig = true;
      } return true;
    } }; return lauf;
  }
  function rechnen(o) { var l = beginnen(o); while (!l.schritt()) { /* alles in einem Zug (Tests) */ } return l.ergebnis; }
  function uhr() { return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now(); }
  // In Stücken rechnen, damit das Handy dazwischen reagiert. sofort: in einem Zug (Tests). Sonst höchstens 24 ms am Stück; gilt() false = verworfen
  function langsam(o, gilt, sofort) { return new Promise(function (gut, schlecht) { var l; try { l = beginnen(o); } catch (f) { schlecht(f); return; } var los = function () { if (!gilt()) { gut(null); return; } try { var t = uhr(); while (sofort || uhr() - t < 24) if (l.schritt()) { gut(l.ergebnis); return; } } catch (f) { schlecht(f); return; } setTimeout(los, 0); }; los(); }); }
  return { uhr: uhr, langsam: langsam, blattSicher: blattSicher, blattFelder: blattFelder, beginnen: beginnen, rechnen: rechnen, feldVon: feldVon, inhalt: inhalt, formKey: formKey, moeglich: moeglich, frage: frage, kontext: kontext, offen: offen, passtNicht: passtNicht, antworten: antworten, eintraege: eintraegeVon };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FormularePaket;
