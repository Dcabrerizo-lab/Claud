// „Formulare jetzt ansehen“ und „Fast fertig“: Was darf schon jetzt in ein Formular, obwohl noch Angaben fehlen? Auftrag David 28.12.2026. Rein, ohne DOM, ohne Speicher. Bildschirm: src/formulare-seite.js. Test: test/test-formulare-paket.js
// Eine einfache Regel (Entscheidung 28.12.2026; Ausprobieren mit Stichproben übersah Fälle, Prüfung zu ab3064b07):
//   a) Alle Fragen eines Antrags sind beantwortet → voll ausgefüllt, genau über den normalen Weg.
//   b) Sonst nur feste Stammdaten der antragstellenden Person: Name, Geburtsdatum, Anschrift, Telefon, in den Feldern der Liste FEST. Alles andere bleibt leer. Keine Kreuze, keine Beträge, keine anderen Personen.
//   c) Steht noch nicht fest, welcher Vordruck gilt (KLAEREN, z. B. Miete oder Eigentum) → gar nicht füllen, die klärende Frage nennen.
//   Anlagen, die nicht in FEST stehen, kommen erst dazu, wenn alles beantwortet ist (spaeter).
// Warum ist b sicher? Jedes Feld ist von Hand geprüft (gehört im Vordruck der antragstellenden Person), und vor dem Eintragen wird der Wert mit dem verglichen, was die Person über sich selbst eingegeben hat. Stimmt er nicht wörtlich, bleibt das Feld leer.
var FormularePaket = (function () {
  'use strict';
  /* global FragenGemeinsam, FragenVerzeichnis */
  var node = typeof module !== 'undefined' && typeof require === 'function';
  var G = function () { return typeof FragenGemeinsam !== 'undefined' ? FragenGemeinsam : node ? require('./fragen/gemeinsam.js') : null; }, V = function () { return typeof FragenVerzeichnis !== 'undefined' ? FragenVerzeichnis : node ? require('./fragen/verzeichnis.js') : null; };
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
  function offen(r, e) { V().lauf(r.T, e.a, e.tag, e.land, e.privat); var l = r.N.fehlende(e).filter(function (x) { return !x.weiter; }); if (r.T.buendeln) l = r.T.buendeln(l, e.a).filter(function (x) { return !x.weiter; }); return familie(l, e.a); }
  // Partnerin oder Partner kam dazu oder ging: Der Familienstand wird noch einmal gefragt (a.familienstandPruefen). Gilt hier wie auf dem Bildschirm (src/antragsfragen.js offen)
  function familie(l, a) { return !a.familienstandPruefen || !txt(((a.personen || [])[0] || {}).familienstand) ? l : l.filter(function (x) { return !(x.id === 'familienstand' && (x.person === 0 || x.wer === 'A')); }).concat({ id: 'familienstand', seite: 'familie', person: 0, grund: 'haushaltNeu' }); }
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
  // Hinweise von SoLo selbst (Meldefristen, „kein amtliches Formular“) sind keine Angaben und bleiben immer stehen
  var HINWEIS = /^(Zu diesem Blatt|Was du zuerst tust)$/;
  function blattSicher(l, fest) { var k = zeilenKeys(l); return (l || []).map(function (z, i) { return HINWEIS.test(z.gruppe || '') || !txt(z.wert) || fest[k[i]] === txt(z.wert) ? z : Object.assign({}, z, { wert: '', fehlt: true }); }); }
  // Alle Formulare mit ihren Einträgen: { 'KG1/0': { x, liste, feld: { Kennung: Inhalt } } }
  function eintraegeVon(r, e) {
    var o = {}; V().lauf(r.T, e.a, e.tag, e.land, e.privat); if (r.blatt) o[BLATT] = { x: { vordruck: '' }, liste: [], feld: blattFelder(r.N.blatt(e)) }; r.N.formulare(e).forEach(function (x) { if (!x.vordruck) return; var key = formKey(x), l = r.N.eintraege(e, x), f = {}; if (o[key]) throw new Error('Formular doppelt: ' + key); l.forEach(function (q) { f[feldVon(q)] = inhalt(q); }); o[key] = { x: x, liste: l, feld: f }; }); return o;
  }
  // Kein Widerspruch zu dem, was die Person selbst eingegeben hat: Steht eine Anschrift da, ist „ohne feste Wohnung“ keine Lücke, sondern eine Änderung (die Frage dazu bleibt offen und steht in der Liste)
  function passtNicht(e) { var a = e.a, p = (a.personen || [])[0] || {}; return !!txt(p.str) && !!txt(p.ort) && ((p.jn || {}).keinWohnsitz === 'ja' || (a.gs || {}).wohnart === 'ohne' || (a.wbs || {}).ohneWohnung === 'ja' || (a.wbs || {}).statusBE === 'ohne'); }
  var NICHT = /^(widerspruch|sperre|haushaltNeu|personenwechsel)$/;

  // ---------- Feste Stammdaten der antragstellenden Person (a.personen[0]) ----------
  // Vordruck → { Feld: Angabe }. Von Hand geprüft an den Feldlisten der Vordrucke (src/*-antrag.js, src/*-felder.js, src/pdf-ausfuellen.js). Neuer Vordruck: erst hier eintragen, wenn jedes Feld sicher zur antragstellenden Person gehört
  var BA = { txtfPersonVorname: 'vor', txtfPersonNachname: 'nach', datePersonGebDatum: 'geb' }, BA_ADR = { txtfPersonStr: 'str', txtfPersonHausNr: 'nr', txtfPersonPlz: 'plz', txtfPersonOrt: 'ort' }, NVG = { nach: 'nach', vor: 'vor', geb: 'geb' }, WG = Object.assign({ tel: 'tel', str: 'str', hnr: 'nr', plz: 'plz', ort: 'ort', jetztStr: 'str', jetztNr: 'nr', jetztPlz: 'plz', jetztOrt: 'ort' }, NVG);
  var SB = Object.assign({ name: 'nach, vor', tel: 'tel', strnr: 'str nr', str: 'str', nr: 'nr', plz: 'plz', ort: 'ort', plzort: 'plz ort', anschrift: 'str nr, plz ort' }, NVG), P1 = { p1_nach: 'nach', p1_vor: 'vor', p1_geb: 'geb', p1_str: 'str nr', p1_ort: 'plz ort', p1_tel: 'tel' };
  var FEST = {
    HA: Object.assign({ txtfPersonTel: 'tel' }, BA, BA_ADR), KDU: Object.assign({}, BA, BA_ADR), EK: BA, VM: BA, WBA: Object.assign({}, BA, BA_ADR), 'VAEM-K': NVG, 'VAEM-S': NVG,
    KG1: Object.assign({ anschrift: 'str nr, plz ort', tel: 'tel' }, NVG), KIZ1: { kopf: 'nach, vor', name: 'nach, vor', geb: 'geb', anschrift: 'str nr, plz ort', tel: 'tel' }, KIZ1K: { kopf: 'nach, vor', name: 'nach, vor', geb: 'geb', anschrift: 'str nr, plz ort' },
    WG: WG, 'WG-BY': Object.assign({ anschrift: 'str nr, plz ort', tel: 'tel' }, NVG), 'WG-ST': { name: 'nach, vor', tel: 'tel', jetztStrnr: 'str nr', jetztPlz: 'plz', jetztOrt: 'ort' }, WGL: WG,
    'WBS-BY': { name: 'nach, vor', geb: 'geb', anschrift: 'str nr, plz ort', tel: 'tel' }, 'WBS-BE': { p0name: 'nach, vor', p0geb: 'geb', str: 'str nr', plzort: 'plz ort', tel: 'tel' }, 'WBS-BB': { name: 'nach, vor', geb: 'geb', str: 'str nr', plzort: 'plz ort', tel: 'tel' }, 'WBS-BW': Object.assign({ anschrift: 'str nr, plz ort', tel: 'tel' }, NVG), 'WBS-RP': Object.assign({ anschrift: 'str nr, plz ort', tel: 'tel' }, NVG),
    'EG-BUND': { An_nach: 'nach', An_vor: 'vor', An_geb: 'geb', Aa_str: 'str', Aa_nr: 'nr', Aa_plz: 'plz', Aa_ort: 'ort', A_tel: 'tel' }, BAF1: { kopf: 'nach, vor', nach: 'nach', vor: 'vor', geb: 'geb', w_str: 'str', w_nr: 'nr', w_plz: 'plz', w_ort: 'ort', tel: 'tel' },
    UVG: { m_nach: 'nach', m_vor: 'vor', m_geb: 'geb' }, BUT: { name: 'nach, vor', str: 'str nr', ort: 'plz ort', tel: 'tel' }, SGB12: P1, SB: SB, LPG: { nach: 'nach', vor: 'vor', str: 'str', nr: 'nr', plz: 'plz', ort: 'ort', tel: 'tel' }, BH: { name: 'nach, vor', geb: 'geb', anschrift: 'str nr, plz ort' }, PKH: { name: 'nach, vor', geb: 'geb', anschrift: 'str nr, plz ort', tel: 'tel' }
  };
  // Blatt und Antrag ohne Formular: nur diese Überschriften meinen die antragstellende Person. Steht ein Name in Klammern dahinter, muss es ihr eigener sein
  var GRUPPE = /^(Antragstellende Person|Antragstellender Elternteil|Person \(ich\)|Zur Person)$/, ZEILE = { Nachname: 'nach', Familienname: 'nach', Vorname: 'vor', Geburtsdatum: 'geb', Telefon: 'tel', Anschrift: 'str nr, plz ort', 'Straße und Hausnummer': 'str nr', 'Straße, Hausnummer': 'str nr', 'Postleitzahl und Ort': 'plz ort', 'PLZ, Ort': 'plz ort' };
  // Fragen, die entscheiden, welcher Vordruck gilt oder wer den Antrag stellt. Ist eine offen, wird nichts gefüllt
  //   wohngeld: Mietzuschuss oder Lastenzuschuss. bafoeg: wer den Antrag stellt, und ob es BAföG ist. unterhaltsvorschuss: für welches Kind; ist es nicht das eigene Kind oder gibt es einen Vormund, stellt jemand anderes den Antrag. elterngeld: für welches Kind und wie alt, danach kann es keinen Antrag mehr geben. kindergeld, kinderzuschlag: noch gar kein Kind angegeben
  var KLAEREN = { wohngeld: /^(wohnArt|schonDa|ichBin)$/, bafoeg: /^(werWill|will)$/, unterhaltsvorschuss: /^(status|eigen|vertreter)$/, elterngeld: /^(kind|geb|aufgenommen)$/, kindergeld: /^kind$/, kinderzuschlag: /^kind$/ };
  var FUER_KIND = /^(UVG|BUT)/; // ein Formular je Kind, den Antrag stellt trotzdem die Person 0. Sonst gehört ein Formular mit x.person zu dieser anderen Person
  // Einzelne Felder, die zusätzlich warten. elterngeld: Wohnt die Person im Ausland, gehört die Anschrift nicht in das Feld für Deutschland
  var WARTET = { elterngeld: [/^Aa_|^A_tel$/, /^(inD|stand)$/] };
  function festFuer(x) { var v = x.vordruck || ''; if (x.person && !FUER_KIND.test(v)) return null; return FEST[v] || FEST[v.split('-')[0]] || null; }
  function stammwerte(a) {
    var p = (a.personen || [])[0] || {}, o = {}, d = function (k, l, trenn) { l = l.map(txt); if (l.every(Boolean)) o[k] = trenn ? trenn(l) : l.join(k.indexOf(', ') > 0 ? ', ' : ' '); };
    ['nach', 'vor', 'geb', 'str', 'nr', 'plz', 'ort', 'tel'].forEach(function (f) { d(f, [p[f]]); }); d('nach, vor', [p.nach, p.vor]); d('str nr', [p.str, p.nr]); d('plz ort', [p.plz, p.ort]); d('str nr, plz ort', [p.str, p.nr, p.plz, p.ort], function (l) { return l[0] + ' ' + l[1] + ', ' + l[2] + ' ' + l[3]; }); return o;
  }

  // o: { T, N, e, tabellen, blatt, unbestaetigt: noch nicht bestätigt, wer im Haushalt lebt, oder eine Listenzeile ist nur angefangen }
  // → { gesperrt: true, wenn erst etwas zu klären ist, voll: alles beantwortet, formulare: [{ key, x, liste, weg: [Kennung], unsicher, klaeren: [offene Frage], hand: [Kürzel] }], offen: [{ x }], blatt: { Kennung: Wert }, spaeter: [{ x }] Anlagen, die erst dazukommen, wenn alles beantwortet ist }
  function rechnen(o) {
    var r = { T: o.T, N: o.N || V().fuer(o.T), tabellen: o.tabellen || [], blatt: !!o.blatt }, e = mit(o.e), l = offen(r, e), erg = { gesperrt: false, voll: !l.length && !o.unbestaetigt, formulare: [], offen: l.map(function (x) { return { x: x }; }), spaeter: [] };
    erg.gesperrt = l.some(function (x) { return NICHT.test(x.grund || ''); }); erg.keinKind = l.some(function (x) { return x.id === 'keinKind'; }); if (erg.gesperrt || erg.keinKind) return erg;
    var basis = eintraegeVon(r, e), w = stammwerte(e.a), klaeren = KLAEREN[o.T.antrag], warte = WARTET[o.T.antrag], wartet = !!warte && l.some(function (x) { return warte[1].test(x.id); }), frage1 = klaeren ? l.filter(function (x) { return klaeren.test(x.id); }) : [], eigen = '(' + (w.vor && w.nach ? w.vor + ' ' + w.nach : w.vor || '') + ')';
    Object.keys(basis).forEach(function (key) {
      var F = basis[key], fest = erg.voll ? null : festFuer(F.x), hand = [], gut = function (k) { return erg.voll || (!frage1.length && !!fest && !!fest[k] && !(wartet && warte[0].test(k)) && w[fest[k]] !== undefined && F.feld[k] === w[fest[k]]); };
      if (key === BLATT) { erg.blatt = {}; Object.keys(F.feld).forEach(function (k) { var t = k.split('|'), g = t[0].slice(-eigen.length) === eigen ? txt(t[0].slice(0, -eigen.length)) : t[0], z = ZEILE[t[1]]; if (erg.voll || (!frage1.length && t[2] === '1' && GRUPPE.test(g) && z && w[z] !== undefined && F.feld[k] === w[z])) erg.blatt[k] = F.feld[k]; }); return; }
      if (!erg.voll && !fest) { erg.spaeter.push({ x: F.x }); return; }
      var unsicher = !erg.voll && frage1.length > 0, liste = nur(F.liste, gut); if (!erg.voll && !unsicher && !liste.length) { erg.spaeter.push({ x: F.x }); return; } // ohne einen einzigen Eintrag gibt es noch keine Datei
      try { hand = r.N.vonHand(e, F.x); } catch (_) { hand = ['unterschrift']; }
      erg.formulare.push({ key: key, x: F.x, liste: liste, weg: Object.keys(F.feld).filter(function (k) { return !gut(k); }), unsicher: unsicher, klaeren: frage1, hand: hand });
    });
    erg.e = e; return erg;
  }
  // Dauert Millisekunden; das Versprechen bleibt, damit die Seite vorher „Einen Moment“ zeichnen kann. gilt() false = verworfen
  function langsam(o, gilt, sofort) { return new Promise(function (gut, schlecht) { var los = function () { if (!gilt()) { gut(null); return; } try { gut(rechnen(o)); } catch (f) { schlecht(f); } }; if (sofort) los(); else setTimeout(los, 0); }); }
  return { langsam: langsam, rechnen: rechnen, blattSicher: blattSicher, HINWEIS: HINWEIS, blattFelder: blattFelder, feldVon: feldVon, inhalt: inhalt, formKey: formKey, elternteil: elternteil, frage: frage, kontext: kontext, offen: offen, familie: familie, passtNicht: passtNicht, antworten: antworten, eintraege: eintraegeVon, KEINE: KEINE, NICHT: NICHT,
stammwerte: stammwerte, FEST: FEST, KLAEREN: KLAEREN };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FormularePaket;
