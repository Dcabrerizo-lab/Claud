// „Formulare jetzt ansehen“ und „Fast fertig“: Was darf schon jetzt in ein Formular, obwohl noch Angaben fehlen? Auftrag David 28.12.2026. Rein, ohne DOM, ohne Speicher. Bildschirm: src/formulare-seite.js. Test: test/test-formulare-paket.js
// Ein Rechenteil (src/<x>-antrag.js) rechnet mit einem Haushalt. Fehlt eine Antwort, kann ein Eintrag trotzdem dastehen und später anders lauten (Zahl der Kinder, Reihenfolge der Personen, „Nein“ aus fehlender Antwort).
// Regel (28.12.2026, nach der Prüfung zu ab3064b07; vorher wurde hier mit Stichproben ausprobiert, das übersah Fälle): nachschlagen statt ausprobieren, im Zweifel leer.
//   src/formular-abhaengig.js (erzeugt von tools/formular-abhaengig.js) sagt je Feld, von welchen Fragen es NACHWEISLICH NICHT abhängt: oft genug beantwortet, während das Feld schon gefüllt war, und nie hat es sich geändert.
//   Eingetragen wird ein Feld nur, wenn es von keiner offenen Frage abhängen kann, auch nicht von einer, die erst durch deren Antwort dazukommt (folge).
//   Neues Feld, neue Frage, zu selten geprüft, Tabelle fehlt → gilt als abhängig → bleibt leer.
// Warum genügt je Frage eine einzelne Prüfung? Von jetzt bis „alles beantwortet“ kommt eine Antwort nach der anderen dazu. Ändert keine davon das Feld, gleich in welchem Stand, bleibt es bis zum Ende gleich, auch wenn mehrere Fragen zusammenwirken.
// Ebenso das Formular selbst ('#'): Könnte es durch eine offene Antwort wegfallen (Mietzuschuss oder Lastenzuschuss), ist es unsicher und wird nicht gefüllt; klaeren nennt die Fragen dazu.
var FormularePaket = (function () {
  'use strict';
  /* global FormularAbhaengig, FragenGemeinsam, FragenVerzeichnis */
  var node = typeof module !== 'undefined' && typeof require === 'function';
  var G = function () { return typeof FragenGemeinsam !== 'undefined' ? FragenGemeinsam : node ? require('./fragen/gemeinsam.js') : null; }, V = function () { return typeof FragenVerzeichnis !== 'undefined' ? FragenVerzeichnis : node ? require('./fragen/verzeichnis.js') : null; };
  var tafel = null; // Tests: andere Tabelle
  function TAB() { if (tafel) return tafel; if (typeof FormularAbhaengig !== 'undefined') return FormularAbhaengig; try { return node ? require('./formular-abhaengig.js') : {}; } catch (_) { return {}; } }
  function kopie(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function txt(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  // Kennung und Inhalt eines Eintrags (zwei Formen: { k } bzw. Jobcenter { feld, ja })
  function feldVon(q) { return q.k || q.feld + (typeof q.ja === 'boolean' ? (q.ja ? '=ja' : '=nein') : ''); }
  function inhalt(q) { return q.wert === undefined ? 'X' : String(q.wert); }
  // Die Liste trägt manchmal Zusätze (liste.art = Fassung des Vordrucks): bleiben erhalten
  function nur(l, ja) { var n = l.filter(function (q) { return ja(feldVon(q)); }); Object.keys(l).forEach(function (k) { if (!/^\d+$/.test(k)) n[k] = l[k]; }); return n; }
  // Vordruck, Person und bei BAföG das Elternteil: Zwei Formblätter 3 sind zwei Formulare (Fund E1, 28.12.2026)
  function formKey(x) { return (x.vordruck || '') + '/' + (x.person || 0) + ((x.f || {}).bei ? '/' + x.f.bei : ''); }

  // BAföG, Formblatt 3: um wen geht es? Steht im Namen des Formulars und der Datei, sonst sind zwei Blätter nicht zu unterscheiden
  function elternteil(a, x) {
    var bei = (x.f || {}).bei, ich = (a.personen || [])[x.person || 0] || {}, o = (ich.baf || {})[bei] || {}, p = bei === 'ehe' ? null : o.lage === 'akte' ? (a.personen || []).filter(function (y) { return y.id === o.wer; })[0] : o; if (!bei) return '';
    return ({ e1: 'Elternteil 1', e2: 'Elternteil 2', ehe: 'Ehe- oder Lebenspartner' }[bei] || '') + (p && txt(p.vor) ? ' (' + txt(p.vor) + ')' : '');
  }

  // ---------- Ein Antrag als Rechnung: { T (Tabelle), N (Verzeichnis), e: { a, privat, tag, land, form } } ----------
  function frage(T, x, tabellen) { var q = (T.fragen || {})[x.id] || G().fragen[x.id]; if (q) return q; var t = (tabellen || []).filter(function (y) { return (y.seiten || {})[x.seite] && (y.fragen || {})[x.id]; })[0]; return t ? t.fragen[x.id] : null; }
  function kontext(e, x) { var i = x.person == null ? null : x.person, n = function (j) { return txt(((e.a.personen || [])[j] || {}).vor) || (j ? 'Diese Person' : 'Du'); }; return { a: e.a, privat: e.privat, tag: e.tag, land: e.land, form: x.form !== undefined ? x.form : e.form, i: i, p: i == null ? null : e.a.personen[i], x: x, name: i == null ? '' : n(i), namen: n }; }
  function offen(r, e) { if (r.T.lauf) r.T.lauf(e.a, e.tag, e.land); var l = r.N.fehlende(e).filter(function (x) { return !x.weiter; }); if (r.T.buendeln) l = r.T.buendeln(l, e.a).filter(function (x) { return !x.weiter; }); return l; }
  function mit(e) { return Object.assign({}, e, { a: kopie(e.a), privat: kopie(e.privat) }); }
  var KEINE = { keine: true };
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
    var o = {}; if (r.T.lauf) r.T.lauf(e.a, e.tag, e.land); if (r.blatt) o[BLATT] = { x: { vordruck: '' }, liste: [], feld: blattFelder(r.N.blatt(e)) }; r.N.formulare(e).forEach(function (x) { if (!x.vordruck) return; var key = formKey(x), l = r.N.eintraege(e, x), f = {}; if (o[key]) throw new Error('Formular doppelt: ' + key); l.forEach(function (q) { f[feldVon(q)] = inhalt(q); }); o[key] = { x: x, liste: l, feld: f }; }); return o;
  }
  // Kein Widerspruch zu dem, was die Person selbst eingegeben hat: Steht eine Anschrift da, ist „ohne feste Wohnung“ keine Lücke, sondern eine Änderung (die Frage dazu bleibt offen und steht in der Liste)
  function passtNicht(e) { var a = e.a, p = (a.personen || [])[0] || {}; return !!txt(p.str) && !!txt(p.ort) && ((p.jn || {}).keinWohnsitz === 'ja' || (a.gs || {}).wohnart === 'ohne' || (a.wbs || {}).ohneWohnung === 'ja' || (a.wbs || {}).statusBE === 'ohne'); }
  var NICHT = /^(widerspruch|sperre|haushaltNeu|personenwechsel)$/;

  // ---------- Kennungen der Tabelle (auch für tools/formular-abhaengig.js) ----------
  // Knoten einer Frage: { id, i (Person oder null), bei }. Gebündelte Fragen: jede für sich
  function knoten(x) { var b = [x.id].concat(x.bereich ? ['b:' + x.bereich] : [], x.wer ? ['w:' + x.wer] : [], x.art ? ['a:' + x.art] : []).join('~'), l = Array.isArray(x.ids) ? x.ids.map(function (y) { return b + '~' + (y && typeof y === 'object' ? y.id : y); }) : [b]; return l.map(function (id) { return { id: id, i: x.person == null ? null : x.person, bei: x.bei || '' }; }); }
  function rolle(a, i) { return i == null ? '' : !i ? '0' : { partner: 'P', kind: 'K' }[((a.personen || [])[i] || {}).rolle] || 'A'; }
  // Frage aus Sicht eines Formulars: dieselbe Person (F) und dasselbe Elternteil (=) oder andere
  // Steht die Anschrift schon da, ist „ohne feste Wohnung“ keine mögliche Antwort mehr (passtNicht): eigene Kennung (@), sonst bliebe die Straße leer, bis die Wohnfragen beantwortet sind
  var WOHNT = /keinWohnsitz|haLage|^wohnart$|ohneWohnung|^statusBE$/;
  function merkmal(a, n) { var p = (a.personen || [])[0] || {}; return n.id + (WOHNT.test(n.id) && txt(p.str) && txt(p.ort) ? '@' : ''); }
  function sicht(a, x, n) { var f = x.person || 0; return merkmal(a, n) + '|' + (n.i != null && f && n.i === f ? 'F' : rolle(a, n.i)) + '|' + (!n.bei ? '' : (x.f || {}).bei === n.bei ? '=' : '!'); }
  // Welche Fragen eine Antwort nach sich zieht, ist je Land oder Vordruck verschieden: eigene Liste, wo die Tabelle eine hat, sonst '*'
  function welt(t, e) { var w = e.form || e.land || '*'; return t.folge[w] ? w : '*'; }
  function formTyp(key, F) { return key === BLATT ? 'blatt' : F.x.vordruck.split('-')[0] + ':' + (F.liste.art || F.x.vordruck); }
  // Kennung eines Felds in der Tabelle. Blatt: Überschriften nennen Personen und Tage, die Tabelle nicht
  function tafelFeld(a, key, k) {
    if (key !== BLATT) return k; var t = k; (a.personen || []).forEach(function (p, i) { [txt(txt(p.vor) + ' ' + txt(p.nach)), txt(p.vor)].forEach(function (n) { if (n.length > 1) t = t.split(n).join('{' + rolle(a, i) + '}'); }); }); return t.replace(/\d+/g, '#');
  }
  // Stammdaten: Der Eintrag ist wörtlich das, was die Person über sich selbst eingegeben hat (0 = antragstellende Person, F = Person dieses Formulars).
  // Die Tabelle nennt solche Felder (stamm). Vor dem Eintragen wird noch einmal verglichen: So kann dort nie die Angabe einer anderen Person stehen
  function stammwerte(a, x) {
    var o = {}, leute = [['0', (a.personen || [])[0]]].concat(x.person ? [['F', (a.personen || [])[x.person]]] : []); leute.forEach(function (y) {
      var p = y[1] || {}, d = function (k, l) { l = l.map(txt); if (l.every(Boolean)) o[y[0] + k] = l.join(''); }; ['nach', 'vor', 'geb', 'geburtsort', 'staat', 'str', 'nr', 'plz', 'ort', 'tel', 'kasse'].forEach(function (f) { d(f, [p[f]]); });
      var v = function (k, l) { if (l.every(txt)) o[y[0] + k] = l.map(txt); }; v('nach, vor', [p.nach, p.vor]); v('vor nach', [p.vor, p.nach]); v('str nr', [p.str, p.nr]); v('plz ort', [p.plz, p.ort]); v('str nr, plz ort', [p.str, p.nr, p.plz, p.ort]);
      Object.keys(o).forEach(function (k) { if (Array.isArray(o[k])) o[k] = o[k].length === 4 ? o[k][0] + ' ' + o[k][1] + ', ' + o[k][2] + ' ' + o[k][3] : o[k].join(/, /.test(k) ? ', ' : ' '); });
    }); return o;
  }
  function bit(s, n) { var c = s.charCodeAt(Math.floor(n / 6)); return c === c && (((c - 48) >> (n % 6)) & 1) === 1; }
  // Alle Fragen, die offen sind oder durch Antworten noch dazukommen können. t.folge[id|rolle] = { Ziel: Bit 1 = ohne Antwort neu, 2 = Antwort verworfen, 4 = andere Person möglich }
  function erreichbar(r, e, t, l0) {
    var l = [], da = {}, dazu = function (n) { var s = n.id + '/' + n.i + '/' + n.bei; if (!da[s]) { da[s] = true; l.push(n); } }, a = e.a, leer = function (n) { return !beantwortet(r, e, n); }; l0.forEach(function (x) { knoten(x).forEach(dazu); });
    for (var i = 0; i < l.length; i++) { var n = l[i], f = (t.folge[welt(t, e)] || {})[merkmal(a, n) + '|' + rolle(a, n.i)] || {}; Object.keys(f).forEach(function (z) {
      var m = z.split('|'), wie = f[z], leute = []; if (m[1] === '') leute = [null]; else (a.personen || []).forEach(function (p, j) { if (rolle(a, j) === m[1] && ((wie & 4) || j === n.i)) leute.push(j); });
      leute.forEach(function (j) { var y = { id: m[0], i: j, bei: m[2] || '' }; if ((wie & 2) || leer(y)) dazu(y); });
    }); }
    return l;
  }
  // Steht die Antwort schon da? Im Zweifel nein (dann zählt die Frage als offen)
  function beantwortet(r, e, n) {
    try {
      var s = n.id.split('~'), x = { id: s[0] }; s.slice(1).forEach(function (y) { if (y.slice(0, 2) === 'w:') x.wer = y.slice(2); else if (y.slice(0, 2) === 'b:') x.bereich = y.slice(2); else if (y.slice(0, 2) === 'a:') x.art = y.slice(2); else x.id = y; }); if (x.bereich === 'elternteil' || x.art) return false; if (n.i != null) x.person = n.i; if (n.bei) x.bei = n.bei;
      var q = frage(r.T, x, r.tabellen), k = kontext(e, x); if (!q || !q.lies || q.art === 'stand') return false; var v = q.lies(k); if (Array.isArray(v)) return v.length > 0 || !!(q.keine && q.keine.ist && q.keine.ist(k)) || (q.art === 'liste' && !!(q.leer || typeof q.keine === 'string') && k.offen !== true); return typeof v === 'string' ? !!txt(v) : typeof v === 'boolean';
    } catch (_) { return false; }
  }

  // → { gesperrt: true, wenn erst etwas zu klären ist, formulare: [{ key, x, liste: sichere Einträge, weg: [Kennung], unsicher, klaeren: [offene Frage], hand: [Kürzel] }], offen: [{ x }], blatt: { Kennung: Wert }, spaeter: [Vordruck, der je nach Antwort noch dazukommt] }
  function rechnen(o) {
    var r = { T: o.T, N: o.N || V().fuer(o.T), tabellen: o.tabellen || [], blatt: !!o.blatt }, e = mit(o.e), l = offen(r, e), erg = { gesperrt: false, formulare: [], offen: l.map(function (x) { return { x: x }; }), spaeter: [] };
    erg.gesperrt = l.some(function (x) { return NICHT.test(x.grund || ''); }); erg.keinKind = l.some(function (x) { return x.id === 'keinKind'; }); if (erg.gesperrt || erg.keinKind) return erg;
    var basis = eintraegeVon(r, e), t = TAB()[o.T.antrag] || { fragen: {}, folge: {}, formulare: {}, neu: {} }, l1 = l.length ? erreichbar(r, e, t, l) : [];
    // „Stimmt das noch?“ hat nur eine Antwort (ja): nicht nachschlagen, sondern ausrechnen. Bis zur Bestätigung lässt der Rechenteil Veränderliches weg und trägt dafür manchmal einen Ersatz ein („sonstige“)
    var es = mit(e), ls = l, ja = null; for (var i = 0; i < 6; i++) { var st0 = ls.filter(function (x) { return (frage(r.T, x, r.tabellen) || {}).art === 'stand'; }); if (!st0.length) break; st0.forEach(function (x) { try { antworten(r, es, x, true); } catch (_) { /* bleibt offen */ } }); ls = offen(r, es); ja = es; }
    if (ja && !ls.some(function (x) { return NICHT.test(x.grund || '') || x.id === 'keinKind'; })) { ja = eintraegeVon(r, es); l1 = l1.concat(erreichbar(r, es, t, ls)); } else ja = null;
    // Kann das Feld k noch von einer dieser Fragen abhängen?
    var frei = function (key, F, k, fragen) { if (!fragen.length) return true; if (ja && (!ja[key] || (k !== '#' && ja[key].feld[k] !== F.feld[k]))) return false; var tf = t.formulare[formTyp(key, F)], g = tafelFeld(e.a, key, k), s = tf && tf[g], st = ((t.stamm || {})[formTyp(key, F)] || {})[g]; if (s === -1) return true; var bits = s === undefined ? '' : t.muster[s]; if (st && stammwerte(e.a, F.x)[st[0]] === F.feld[k]) bits = t.muster[st[1]]; if (!bits) return false; return fragen.every(function (n) { var nr = t.fragen[sicht(e.a, F.x, n)]; return nr !== undefined && bit(bits, nr); }); };
    Object.keys(basis).forEach(function (key) {
      var F = basis[key], hand = [], gut = function (k) { return frei(key, F, k, l1); }; if (key === BLATT) { erg.blatt = {}; Object.keys(F.feld).forEach(function (k) { if (gut(k)) erg.blatt[k] = F.feld[k]; }); return; }
      try { hand = r.N.vonHand(e, F.x); } catch (_) { hand = ['unterschrift']; } var fest = gut('#'), klaeren = fest ? [] : l.filter(function (x) { return !frei(key, F, '#', erreichbar(r, e, t, [x])); });
      erg.formulare.push({ key: key, x: F.x, liste: fest ? nur(F.liste, gut) : nur(F.liste, function () { return false; }), weg: Object.keys(F.feld).filter(function (k) { return !fest || !gut(k); }), unsicher: !fest, klaeren: klaeren, hand: hand });
    });
    Object.keys(t.neu || {}).forEach(function (v) { var w = t.neu[v]; if (!erg.formulare.some(function (f) { return f.x.vordruck.split('-')[0] === v; }) && l1.some(function (n) { return w.indexOf(n.id) >= 0; })) erg.spaeter.push(v); });
    erg.e = e; return erg;
  }
  // Nachschlagen dauert Millisekunden; das Versprechen bleibt, damit die Seite vorher „Einen Moment“ zeichnen kann. gilt() false = verworfen
  function langsam(o, gilt, sofort) { return new Promise(function (gut, schlecht) { var los = function () { if (!gilt()) { gut(null); return; } try { gut(rechnen(o)); } catch (f) { schlecht(f); } }; if (sofort) los(); else setTimeout(los, 0); }); }
  return { langsam: langsam, rechnen: rechnen, blattSicher: blattSicher, blattFelder: blattFelder, feldVon: feldVon, inhalt: inhalt, formKey: formKey, elternteil: elternteil, frage: frage, kontext: kontext, offen: offen, passtNicht: passtNicht, antworten: antworten, eintraege: eintraegeVon, KEINE: KEINE, NICHT: NICHT,
    knoten: knoten, erreichbar: erreichbar, rolle: rolle, sicht: sicht, merkmal: merkmal, formTyp: formTyp, tafelFeld: tafelFeld, stammwerte: stammwerte, beantwortet: beantwortet, mitTafel: function (t) { tafel = t; } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FormularePaket;
