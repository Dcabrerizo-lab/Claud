// „Hat sich etwas geändert?“ (Ideen von David, 25.12.2026): vergleicht den Stand, zu dem ein Antrag gemerkt wurde, mit den Angaben von heute und sagt je Leistung, ob sich etwas ändern
// könnte und was dann zu tun ist. NUR der Rechenteil: rein, ohne Oberfläche, läuft in Node. Noch nicht im Paket (scripts/build.js); die Ansicht folgt nach Davids Blick.
// Keine eigenen Rechenregeln: vorher und nachher sind zwei ganz normale Checks (Rules.evaluate), Beträge liest Mehrarbeit.betrag aus den Karten, die zwei Wege (Wohngeld/Kinderzuschlag
// oder Grundsicherungsgeld) kommen aus out.wege. Verglichen wird Schätzung mit Schätzung, nie Schätzung mit dem Betrag aus dem Bescheid (der wird nicht gemerkt).
//
// Ablage: keine zweite. Die Momentaufnahme liegt je Antrag in der Liste „antr“ (src/antragsstand.js) am Eintrag von „Meine Anträge“ (lotse.antraege, src/antraege.js), wird dort beim Laden mit sauber() geprüft und geht bei einer
// Weitergabe nie mit (src/weitergabe.js ohneMerk). Datensparsam: nur die Felder, von denen genau diese Leistung abhängt (FELDER), keine Namen, keine Geburtsdaten der Kinder.
//   Welcher von mehreren Anträgen verglichen wird, entscheidet src/antragsstand.js (letzter bewilligter, sonst laufender); hier kommt je Leistung genau ein Stand an.
//   merk = { v: 1, tag, stand, ort (Prüfzahl der Anschrift, kein Klartext), f: { Check-Angaben }, erg: { z, lo, hi }, m: [Leistungen, die damals in Frage kamen], bis (Ende der Bewilligung) }
//
// Vorsicht: Alles heißt „möglich“/„könnte“, nie „lohnt sich sicher“. Unterschiede unter MIN_EUR in der Mitte der Schätzung zählen nicht (die Karten runden auf 10 €: zwei Rundungen
// machen höchstens knapp 10 € aus), ebenso wenn sich die Spanne nur verbreitert. Viele kleine Änderungen zählen zusammen, weil immer mit dem Stand des Antrags verglichen wird.
//
// Mitteilungspflicht und Betrag sind getrennt (Prüfung 25.12.2026, E1–E5): MIN_EUR gilt nur für „mehr/weniger“. Hat sich bei einem abgeschickten oder bewilligten Antrag eine Angabe geändert,
// steht immer mindestens „vielleicht melden“ da und nichts ist false. „nichts“ heißt: alles verglichen und keine Änderung; ohne Momentaufnahme ist es nie true.
//
// Rechtsgrundlagen: Tabelle RECHT (amtliche Fassung, abgerufen 25.12.2026). Ohne amtlichen Beleg steht dort belegt: false, dann ohne Zahl und nur „bei der Stelle nachfragen“.
var Aenderung = (function () {
  'use strict';
  /* global Rules, Mehrarbeit, Gleich */
  var R = function () { return typeof Rules !== 'undefined' ? Rules : require('./rules.js'); };
  var M = function () { return typeof Mehrarbeit !== 'undefined' ? Mehrarbeit : require('./mehrarbeit.js'); };
  var GL = function () { return typeof Gleich !== 'undefined' ? Gleich : require('./gleich.js'); };
  var STAND = ['vorbereitet', 'abgeschickt', 'bewilligt', 'abgelehnt'];
  var MIN_EUR = 20; // Produktentscheidung: kleinster gemeldeter Unterschied der Mitte im Monat
  // Ende der Bewilligung: je Leistung die Art, was dann zu tun ist (amtlich geprüft 25.12.2026). Vorlauf in Tagen: Produktentscheidung 60, BAföG und Erwerbsminderungsrente 100; BAföG ab 60 Tagen „jetzt sofort“.
  //   antrag: neuer Antrag nötig – § 25 WoGG; § 6a Abs. 7 BKGG (6 Monate); § 41 Abs. 3 SGB II; § 69 SGB III; § 4 RBeitrStV; § 62 SGB V; § 27 Abs. 2 WoFG (1 Jahr)
  //   bafoeg: § 50 Abs. 4 BAföG (im Wesentlichen vollständig zwei Kalendermonate vorher).  endet: Dauer steht fest, kein Folgeantrag.
  //   gsa: kein Folgeantrag nötig, das Amt prüft vor dem neuen Bescheid. Quelle und Stand (gelesen 26.12.2026): § 44 Abs. 3 SGB XII (in der Regel 12 Monate, sagt nichts zum Folgeantrag); BSG 29.9.2009, B 8 SO 13/08 R, Rn. 11–16
  //     (der Antrag wirkt fort; zum Vorgängergesetz, § 44 SGB XII als inhaltsgleich genannt); Weisung Bremen zu § 44 SGB XII, Abschnitt 3 (Stand 5.6.2018); Richtlinie Kreis Viersen Nr. 44.3 Abs. 5 (Stand 1.12.2023). Nie „von selbst“: nicht bundesweit belegt.
  //     Folgeantrag bei § 44 SGB XII: für die Fable-Rechtsprüfung vorgemerkt (docs/PRUEFLISTE.md)
  //   Enddatum vorbei, „neuer Antrag jetzt“: Zeit vor dem Antragsmonat geht verloren – § 25 Abs. 2 WoGG, § 37 Abs. 2 SGB II, § 5 Abs. 3 BKGG, § 15 Abs. 1 BAföG, § 325 Abs. 1 SGB III; Rundfunk bis 3 Jahre rückwirkend, § 4 Abs. 4 RBeitrStV
  //   krank: Der Anspruch bleibt nur, wenn die Arbeitsunfähigkeit spätestens am nächsten Werktag nach dem Ende der Krankschreibung wieder ärztlich festgestellt ist; Samstag zählt nicht als Werktag (§ 46 SGB V). Nie „verlängern geht nicht“ (Prüfung a880c18f, K1)
  //   nachsehen: nicht immer befristet (Ausweis: § 152 Abs. 5 SGB IX).  rente: Erwerbsminderungsrente meist auf Zeit (§ 102 Abs. 2 SGB VI); Antrag auf Weiterzahlung R0120, spätestens 3 Monate vorher (ihre-vorsorge.de, Initiative der Rentenversicherung; Formularseite der Rentenversicherung nach dem 28.12.2026 nachprüfen)
  //   uvg steht bewusst nicht hier: Der Bescheid nennt keine feste Dauer
  var VORLAUF = 60, ENDE = {};
  [['antrag', ['wohngeld', 'kiz', 'ggeld', 'bab', 'rundfunk', 'zuzahl', 'wbs']], ['bafoeg', ['bafoeg'], 100], ['endet', ['alg1', 'elterngeld']], ['krank', ['krankengeld']], ['gsa', ['gsa']], ['nachsehen', ['hlu', 'asylblg', 'but', 'pflege', 'ausweis']], ['rente', ['emrente'], 100]]
    .forEach(function (x) { x[1].forEach(function (id) { ENDE[id] = { art: x[0], vorlauf: x[2] || VORLAUF }; }); });
  var RAND = 2; // Prozentpunkte um eine gesetzliche Schwelle: SoLo kennt Miete und Einkommen nur ungefähr, dann „knapp“ statt ja/nein

  var G = {
    haushalt: 'adults kids kidsU6 kids14 kidsAlter kinder12 young hhAndere baby egKinder paarAlter',
    geld: 'einkommen brutto brutto2 netto art1 art2 aus1 nichtArbeit nichtArbeit2 stkl1 stkl2 kirche1 kirche2 egArt1 egArt2 egVor egNach kapErtrag kindEink waisen unterhalt unterhaltFehlt uvgPartner uvgWechsel uzBetrag uzAn uzTitel zusatzRente arbeitSit algZeit algMonate krankWochen lohnVorher',
    wohnen: 'miete heizkosten mietstufe wohnart wohnform warmwasser bundesland plz',
    vermoegen: 'vermoegen vermLV vermAV autoWert autoBraucht',
    person: 'gebJahr alter alterGruppe aufenthalt euArbeit euJahre ausbildung ausbildungNein babBetrieb babWohnt',
    gesund: 'gdb behinderung gdbAntrag pflegegrad pflegeAntrag pflegeOrt pflegeHeim emStd emDauer em5 erwerbsgemindert emEltern wfbm wfbmSelbst wfbmEssen wfbmJahre blind bhPerson bhSelbst bhWeitere bhEinkHoch schwanger ernaehrung mz mzG mzGl teilhabe grundrente33 kindKrank'
  };
  var liste = function () { return Array.prototype.join.call(arguments, ' ').split(' '); };
  var ALLE = liste(G.haushalt, G.geld, G.wohnen, G.vermoegen, G.person, G.gesund);
  // Leistungen, deren Karte nur an wenigen Angaben hängt; alle übrigen (Wohngeld, Kinderzuschlag, Grundsicherungsgeld …) brauchen den ganzen Check.
  // Dass die Auszüge reichen, prüft test/test-aenderung.js an jedem Fall der Fallbibliothek ([aend-auszug]).
  var WER = 'adults kids kidsU6 kids14 kidsAlter kinder12 young baby egKinder', EINK = 'einkommen brutto brutto2 art1 art2', AUFENTHALT = 'aufenthalt euArbeit euJahre';
  var FELDER = {
    kindergeld: liste(WER, EINK, AUFENTHALT, 'bhPerson ausbildung ausbildungNein plz'),
    kgBeh: liste(WER, EINK, AUFENTHALT, 'bhPerson bhSelbst bhEinkHoch gdb emStd erwerbsgemindert wfbm plz'),
    uvg: liste(G.haushalt, G.geld, G.vermoegen, G.person, 'miete heizkosten mietstufe wohnart wohnform bundesland plz'),
    elterngeld: liste(WER, EINK, AUFENTHALT, 'aus1 stkl1 stkl2 kirche1 kirche2 bundesland egVor egNach egArt1 egArt2 gebJahr plz'),
    pflege: liste('pflegegrad pflegeAntrag pflegeOrt pflegeHeim wohnform aufenthalt wfbmEssen plz'),
    pflegeplus: liste('pflegegrad pflegeAntrag pflegeOrt pflegeHeim wohnform aufenthalt plz'),
    lpg: liste('pflegegrad pflegeAntrag bundesland pflegeOrt pflegeHeim wohnform plz')
  };
  // Haken „bekomme ich schon“ (bezug) → Karte: Für den Vergleich rechnen beide Seiten ohne diese Haken, sonst zeigt die Karte „schon vorhanden“ und keinen Betrag
  var BEZUG = { kindergeld: 'kindergeld', kgBeh: 'kindergeld', wohngeld: 'wohngeld', kiz: 'kiz', ggeld: 'grundsicherungsgeld', gsa: 'sozialamt', hlu: 'sozialamt', emrente: 'emrente', eingl: 'eingl' };

  // ---------- Hilfen ----------
  function istObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function gueltig(s) { if (!/^\d{4}-\d\d-\d\d$/.test(String(s || ''))) return false; var a = s.split('-').map(Number), d = new Date(Date.UTC(a[0], a[1] - 1, a[2])); return d.toISOString().slice(0, 10) === s; }
  function zahlTag(s) { return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000; }
  function heuteZahl(tag) { return +tag.slice(0, 4) + (+tag.slice(5, 7) - 1) / 12; } // wie derive() in src/rules.js
  function leer(v) { return v === '' || v == null || v === false; } // 0 ist eine Antwort, leer nicht
  function num(v) { var x = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : 0; }
  function jahre(geb, tag) { var j = +tag.slice(0, 4) - +geb.slice(0, 4); return tag.slice(5) < geb.slice(5) ? j - 1 : j; }
  // Anschrift { str, nr, plz, ort } → kurze Prüfzahl, um einen Umzug im selben Ort zu erkennen, ohne die Anschrift noch einmal zu speichern (andere Schreibweise = gleich, src/gleich.js)
  function ortZahl(a) { var t = istObj(a) && a.str ? GL().schluessel(a) : '', h = 2166136261; if (!t) return ''; for (var i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return ('0000000' + (h >>> 0).toString(16)).slice(-8); }
  function felder(id) { return FELDER[id] || ALLE; }

  // ---------- Prüfen und Kürzen (auch für fremde Daten) ----------
  function wert(k, v) {
    if (leer(v)) return undefined;
    if (k === 'einkommen') {
      if (!Array.isArray(v)) return undefined;
      return v.slice(0, 20).filter(istObj).map(function (x) { var y = {}; ['art', 'b', 'n', 'p'].forEach(function (f) { var w = wert('', x[f]); if (w !== undefined) y[f] = w; }); return y; });
    }
    if (k === 'mz') { if (!istObj(v)) return undefined; var o = {}; Object.keys(v).slice(0, 12).forEach(function (f) { if (/^[a-zA-Z]{1,4}$/.test(f) && v[f] === true) o[f] = true; }); return Object.keys(o).length ? o : undefined; }
    if (typeof v === 'number') return isFinite(v) ? v : undefined;
    if (v === true) return true;
    return typeof v === 'string' && /^(<\d\d|[\w+.,-]{1,20})$/.test(v) ? v : undefined;
  }
  function auszug(angaben, id) {
    var f = {}; felder(id).forEach(function (k) { if (!Object.prototype.hasOwnProperty.call(angaben, k)) return; var w = wert(k, angaben[k]); if (w !== undefined) f[k] = w; });
    return f;
  }
  function betragOk(x) { return typeof x === 'number' && isFinite(x) && x >= 0 && x < 100000; }
  function ergSauber(e) { return istObj(e) && /^(ja|offen|anders|nein|fehlt|laeuft)$/.test(e.z) ? { z: e.z, lo: betragOk(e.lo) ? e.lo : null, hi: betragOk(e.hi) ? e.hi : null } : null; }
  // Gespeicherte oder fremde Momentaufnahme prüfen: nur bekannte Felder, sonst null (dann gilt der Eintrag als „ohne Momentaufnahme“)
  function sauber(m, id) {
    if (!istObj(m) || m.v !== 1 || !gueltig(m.tag) || STAND.indexOf(m.stand) < 0 || !istObj(m.f)) return null;
    var x = { v: 1, tag: m.tag, stand: m.stand, f: auszug(m.f, id), erg: ergSauber(m.erg), m: (Array.isArray(m.m) ? m.m : []).filter(function (s) { return typeof s === 'string' && /^[~?]?[a-zA-Z0-9]{1,24}$/.test(s); }).slice(0, 60) };
    if (typeof m.ort === 'string' && /^[0-9a-f]{8}$/.test(m.ort)) x.ort = m.ort;
    if (gueltig(m.bis)) x.bis = m.bis;
    return x;
  }

  // ---------- Lage: ein Check, je Leistung { z, lo, hi } ----------
  // z: ja = kommt in Frage; offen = kommt in Frage, aber der Weg ist unklar; anders = nur auf dem anderen Weg (dort üblich); nein; fehlt = Angaben fehlen; laeuft = Karte „schon vorhanden“
  // lo/hi: Schätzung im Monat; null = dieses Ende kennt SoLo nicht
  function lage(angaben, tag) {
    var inp = Object.assign({}, angaben, { heute: heuteZahl(tag), bezug: {} }), r = R(), o = r.evaluate(inp), h = o.h || r.derive(inp), w = o.wege, aus = {};
    o.results.forEach(function (x) {
      var auf = x.level === 'ja' || x.level === 'vielleicht', e = { z: 'nein', lo: null, hi: null };
      if (x.level === 'na') e.z = 'laeuft';
      else if (auf && x.hl === 'angabeFehlt') e.z = 'fehlt';
      else if (auf) {
        e.z = x.hl === 'vorrang' ? 'anders' : 'ja';
        var b = M().betrag(x);
        if (e.z === 'ja' && b.ok) { e.lo = b.lo; e.hi = b.hi; } else if (e.z === 'ja' && b.hi > 0) { e.hi = b.lo === 0 ? b.hi : null; e.lo = b.lo > 0 ? b.lo : null; }
        // Karten ohne eigene Schätzung: Betrag aus dem Regelkern
        if (x.id === 'kindergeld') e.lo = e.hi = r.kindergeldFuer(inp.heute) * h.children;
        if (x.id === 'pflege') { var pg = r.pflegeFuer(h.pflegegrad, inp.heute).filter(function (p) { return p.id === 'geld'; })[0]; if (pg && pg.wert) e.lo = e.hi = pg.wert; }
        if (x.id === 'uvg') { e.lo = h.uvgEst; e.hi = h.uvgEst + h.uvgOffen; }
      }
      aus[x.id] = e;
    });
    if (w) {
      var setze = function (ids, z) { ids.forEach(function (id) { if (aus[id] && (aus[id].z === 'ja' || (z === 'offen' && aus[id].z === 'anders'))) aus[id].z = z; }); };
      if (w.lage === 'aVor') setze(w.b, 'anders'); else if (w.lage === 'bUeblich') setze(w.a, 'anders'); else if (w.lage !== 'wahl') setze(w.a.concat(w.b), 'offen');
    }
    return { je: aus, h: h, wege: w };
  }
  function kommt(z) { return z === 'ja' || z === 'offen'; }
  function winzig(e) { return e.hi != null && e.hi < MIN_EUR; } // höchstens ein paar Euro: noch nicht als „neu möglich“ melden, aber auch nicht als „kam schon in Frage“ merken
  function moegliche(l) { return Object.keys(l.je).map(function (id) { var z = l.je[id].z; return winzig(l.je[id]) ? '' : kommt(z) ? id : z === 'anders' ? '~' + id : z === 'fehlt' ? '?' + id : ''; }).filter(Boolean); }

  // ---------- 1. Merken ----------
  // vorgang: { angaben: {…}, anschrift: { str, nr, plz, ort } (freiwillig) } oder gleich die Angaben des Checks (Eingabe von Rules.evaluate). Ergebnis: Momentaufnahme oder null (unbrauchbare Eingabe)
  function merken(vorgang, leistung, tag, stand) {
    var a = istObj(vorgang) && istObj(vorgang.angaben) ? vorgang.angaben : vorgang;
    if (!istObj(a) || !gueltig(tag) || STAND.indexOf(stand) < 0 || !/^[a-zA-Z0-9]{1,24}$/.test(String(leistung || ''))) return null;
    var l = lage(a, tag);
    return sauber({ v: 1, tag: tag, stand: stand, f: auszug(a, leistung), erg: l.je[leistung] || null, m: moegliche(l), ort: ortZahl(vorgang.anschrift) }, leistung);
  }
  // Stand für den Vergleich: der weitere von Eintrag (e.s, setzt der Nutzer) und Momentaufnahme. Bescheid ohne „bewilligt/abgelehnt“ → wie bewilligt, unsicher (E5)
  function standAus(e, m) {
    var s = e.s, ms = m.stand, entschieden = ms === 'bewilligt' || ms === 'abgelehnt';
    if (s === 'wid') return ms === 'abgelehnt' ? { stand: 'abgeschickt' } : { stand: 'bewilligt', unsicher: ms !== 'bewilligt' }; // Widerspruch: Verfahren läuft, bewilligt bleibt bewilligt
    if (entschieden) return { stand: ms };
    if (s === 'bescheid') return { stand: 'bewilligt', unsicher: true };
    return { stand: s === 'ab' || ms === 'abgeschickt' ? 'abgeschickt' : 'vorbereitet' };
  }
  // ---------- 2. Vergleichen ----------
  // Richtung zwischen zwei Lagen einer Leistung: neu | mehr | weniger | unklar | gleich, dazu wegfall (gar nicht mehr) und weg (der andere Weg passt jetzt besser)
  function richtung(v, n) {
    if (!v || !n || /^(fehlt|laeuft)$/.test(v.z) || /^(fehlt|laeuft)$/.test(n.z)) return { r: 'gleich' };
    if (v.z === 'nein') return { r: kommt(n.z) && !winzig(n) ? 'neu' : 'gleich' };
    if (n.z === 'nein') return { r: 'weniger', wegfall: true };
    if (v.z === 'anders' && n.z === 'ja') return { r: 'neu', weg: true };
    if (v.z === 'ja' && n.z === 'anders') return { r: 'weniger', weg: true };
    if (v.z !== n.z && (v.z === 'anders' || n.z === 'anders')) return { r: 'unklar', weg: n.z === 'anders' }; // offen ↔ anders: welcher Weg passt, ist nicht sicher
    if (v.z === 'anders') return { r: 'gleich' };
    // nur Enden vergleichen, die beide Seiten kennen
    var d = []; ['lo', 'hi'].forEach(function (k) { if (v[k] != null && n[k] != null) d.push(n[k] - v[k]); });
    if (!d.length) return { r: 'gleich' };
    var mitte = d.reduce(function (a, b) { return a + b; }, 0) / d.length;
    if (mitte >= MIN_EUR && Math.min.apply(null, d) >= 0) return { r: 'mehr' };
    if (mitte <= -MIN_EUR && Math.max.apply(null, d) <= 0) return { r: 'weniger' };
    return { r: 'gleich' };
  }

  // Kinder nach Geburtsdatum an diesem Tag zählen. Nur, wenn die Zahl der Kinder zu den Angaben passt; sonst bleiben die Angaben, wie sie sind.
  function gruppen(geb, tag) {
    var g = { u6: 0, ab14: 0, kids: 0, young: 0, ab12: false };
    geb.forEach(function (x) { if (x > tag) return; var a = jahre(x, tag); if (a < 18) { g.kids++; if (a < 6) g.u6++; if (a >= 14) g.ab14++; if (a >= 12) g.ab12 = true; } else if (a < 25) g.young++; });
    return g;
  }
  // nAlt: Zahl der Kinder beim Merken. Passt sie nicht zu den Geburtsdaten von damals, war das 25-jährige Kind nie mitgezählt: dann auch kein „ist 25 geworden“
  function altern(angaben, geb, seit, tag, nAlt) {
    geb = (Array.isArray(geb) ? geb : []).filter(gueltig);
    var a = Object.assign({}, angaben), n = num(a.kids) + num(a.young), jetzt = gruppen(geb, tag), damals = gruppen(geb, seit), feiern = [];
    if (!geb.length || (jetzt.kids + jetzt.young !== n && damals.kids + damals.young !== n)) return { a: a, feiern: feiern, passt: false, damals: null };
    a.kids = jetzt.kids; a.young = jetzt.young; a.kidsU6 = jetzt.u6; a.kids14 = jetzt.ab14; a.kidsAlter = true; a.kinder12 = jetzt.ab12;
    [6, 12, 14, 18, 25].forEach(function (j) { var z = geb.filter(function (x) { return x <= seit && jahre(x, seit) < j && jahre(x, tag) >= j; }).length; if (j === 25 && nAlt != null && damals.kids + damals.young !== nAlt) z = 0; if (z) feiern.push({ key: 'aend.zeit.kind' + j, alter: j, anzahl: z }); });
    return { a: a, feiern: feiern, passt: true, damals: damals };
  }

  // Geänderte Angaben in Worten-Schlüsseln (TEXTE): [{ key, feld, alt, neu }]. Einkommen immer als Summe, egal ob Liste oder Summenfelder.
  var ZUSAMMEN = { einkommen: 1, brutto: 1, brutto2: 1, netto: 1, art1: 1, art2: 1, aus1: 1, nichtArbeit: 1, nichtArbeit2: 1, adults: 1, kids: 1, young: 1, kidsU6: 1, kids14: 1, kidsAlter: 1, kinder12: 1, ausbildungNein: 1, mietstufe: 1, bundesland: 1, plz: 1 };
  function unterschiede(alt, neu, id, hA, hN) {
    var l = felder(id), hat = function (k) { return l.indexOf(k) >= 0; }, aus = [], dazu = function (key, feld, x, y) { aus.push({ key: 'aend.f.' + key, feld: feld, alt: x, neu: y }); };
    var anders = function (k) { return JSON.stringify(wert(k, alt[k])) !== JSON.stringify(wert(k, neu[k])) && !(typeof alt[k] !== 'object' && typeof neu[k] !== 'object' && !leer(alt[k]) && !leer(neu[k]) && String(alt[k]) === String(neu[k])); };
    if (hat('adults') && hA.adults !== hN.adults) dazu(hN.adults > hA.adults ? 'partnerDazu' : 'partnerWeg', 'adults', hA.adults, hN.adults);
    if (hat('kids') && hA.children !== hN.children) dazu(hN.children > hA.children ? 'kindDazu' : 'kindWeniger', 'kinder', hA.children, hN.children);
    else if (hat('kids') && (hA.kidsU6 !== hN.kidsU6 || hA.kids14 !== hN.kids14 || hA.kids !== hN.kids)) dazu('kindAlter', 'kinderAlter', [hA.kidsU6, hA.kids14, hA.young], [hN.kidsU6, hN.kids14, hN.young]);
    // Kindergeld hängt nur bei Menschen aus dem Ausland am Einkommen der Eltern (§ 62 Abs. 1a, 2 EStG, src/rules.js): sonst kein Grund
    if (hat('brutto') && !(id === 'kindergeld' && leer(alt.aufenthalt) && leer(neu.aufenthalt))) {
      var b = Math.round(hN.brutto - hA.brutto), n = Math.round(hN.netto - hA.netto);
      if (b) dazu('einkommen', 'brutto', hA.brutto, hN.brutto); else if (n && hat('netto')) dazu('einkommenNetto', 'netto', Math.round(hA.netto), Math.round(hN.netto));
      else if (hA.art1 !== hN.art1 || hA.art2 !== hN.art2 || Math.round(hA.brutto2) !== Math.round(hN.brutto2)) dazu('einkommenArt', 'art1', hA.art1, hN.art1);
    }
    if (['plz', 'bundesland', 'mietstufe'].some(function (k) { return hat(k) && !leer(alt[k]) && !leer(neu[k]) && anders(k); })) {
      var ort = !leer(alt.plz) && !leer(neu.plz);
      // andere Mietenstufe bei gleicher Postleitzahl: neue Stufe des Orts (Verordnung), kein Umzug
      if (ort && !anders('plz')) dazu('mietstufe', 'mietstufe', alt.mietstufe, neu.mietstufe); else if (ort) dazu('umzug', 'plz', alt.plz, neu.plz); else dazu(anders('bundesland') ? 'umzug' : 'mietstufe', anders('bundesland') ? 'bundesland' : 'mietstufe', anders('bundesland') ? alt.bundesland : alt.mietstufe, anders('bundesland') ? neu.bundesland : neu.mietstufe);
    }
    // „Niemand in Ausbildung“ ausdrücklich gesagt: zählt nur, wenn ein Kind ab 18 da ist (h.jungOffen, src/rules.js), sonst ist es keine Änderung
    if (hat('ausbildungNein') && !anders('ausbildung') && !!hA.jungOffen !== !!hN.jungOffen) dazu('ausbildung', 'ausbildung', null, null);
    l.forEach(function (k) { if (!ZUSAMMEN[k] && anders(k)) dazu(TEXTE['aend.f.' + k] ? k : G.gesund.split(' ').indexOf(k) >= 0 ? 'gesundheit' : 'sonst', k, leer(alt[k]) ? null : alt[k], leer(neu[k]) ? null : neu[k]); });
    return aus;
  }

  // Wohngeld: Sind die Schwellen des § 27 WoGG erreicht? Miete ohne Heizkosten, alle Einnahmen brutto (beides nur ungefähr → „knapp“ nahe an der Schwelle).
  // Heizkosten nur auf einer Seite eingetragen: der Unterschied kann allein daher kommen → höchstens „knapp“. Zusatzrente (kann schon im Betrag der Rente stecken) und geschätzter
  // Unterhaltsvorschuss: einmal mit und einmal ohne gerechnet; kommt nicht dasselbe heraus → „knapp“. alt25: So viele Kinder sind nur wegen des 25. Geburtstags nicht mehr gezählt.
  function wohngeldSchwelle(hA, hN, alt25) {
    var kalt = function (h) { return Math.max(0, h.miete - (h.heizkosten || R().wgHeiz(h.persons))); }, eink = function (h) { return h.brutto + h.kindEink + h.unterhalt + h.waisen + h.kapJahr / 12; };
    var proz = function (x, y) { return x > 0 ? (y - x) / x * 100 : y > 0 ? 100 : 0; };
    var S = RECHT.wogg27, stufe = function (x, grenze) { return x > grenze + RAND ? 2 : x >= grenze - RAND ? 1 : 0; }, wort = ['nein', 'knapp', 'ja'];
    var m = proz(kalt(hA), kalt(hN)), heiz = !hA.heizkosten !== !hN.heizkosten, mietStufe = function (x, g) { return Math.min(heiz ? 1 : 2, stufe(x, g)); };
    var e = [function () { return 0; }, function (h) { return h.zusatzRente; }, function (h) { return h.uvgEst; }, function (h) { return h.zusatzRente + h.uvgEst; }].map(function (f) { return proz(eink(hA) + f(hA), eink(hN) + f(hN)); });
    var einkStufe = function (v, g) { var l = e.map(function (x) { return stufe(v * x, g); }), hi = Math.max.apply(null, l); return hi > Math.min.apply(null, l) ? 1 : hi; };
    var mehr = hN.adults > hA.adults || hN.children > hA.children, erw = hN.adults < hA.adults, kind = hA.children - hN.children, weniger = erw || kind > (alt25 || 0) ? 2 : kind > 0 ? 1 : 0;
    return { mehr: wort[Math.max(mehr ? 2 : 0, mietStufe(m, S.mehrProzent), einkStufe(-1, S.mehrProzent))], melden: wort[Math.max(weniger, mietStufe(-m, S.wenigerProzent), einkStufe(1, S.wenigerProzent))],
      miete: Math.round(m), einkommen: Math.round(e[0]), personen: hN.persons - hA.persons };
  }

  // gemerkt: Daten von „Meine Anträge“ ({ v: 1, a: { Leistung: Eintrag } }) oder nur { Leistung: Eintrag }. opt (alles freiwillig):
  //   kinder: Geburtsdaten der Kinder aus der Akte (nur zum Rechnen, nie gespeichert); anschrift: { str, nr, plz, ort } von heute; umgezogen: true | false, Antwort auf „Bist du umgezogen?“; dieselbenKinder: true | false, Antwort auf „Leben noch dieselben Kinder bei dir?“
  // Ergebnis: { eintraege: [{ leistung, art, wegfall, weg, statt, vorher, nachher, aenderungen, zeit, hinweise, folge, beantragt, unsicher }], ohneMerk: [Leistung], nichts: true|false }
  //   ohneMerk: nicht vergleichbar, dann ist nichts nie true.
  //   art: neu (neu möglich) | mehr (könnte höher sein) | weniger (könnte sinken oder wegfallen) | unklar (welcher Weg passt, ist offen) | gleich
  function vergleiche(gemerkt, angabenJetzt, tag, opt) {
    var leerErg = { eintraege: [], ohneMerk: [], nichts: false };
    if (!istObj(gemerkt) || !istObj(angabenJetzt) || !gueltig(tag)) return leerErg;
    var a = istObj(gemerkt.a) ? gemerkt.a : gemerkt, neuRoh = istObj(angabenJetzt.angaben) ? angabenJetzt.angaben : angabenJetzt, geb = (opt || {}).kinder, aus = [], ohne = [], letzte = null, letzteId = '', da = {}, bez = neuRoh.bezug || {};
    Object.keys(a).forEach(function (id) {
      var e = a[id]; if (!istObj(e) || !/^[a-zA-Z0-9]{1,24}$/.test(id)) return;
      da[id] = true;
      var m = sauber(e.merk, id); if (!m || m.tag > tag) { ohne.push(id); return; } // auch bei zurückgestellter Uhr: nicht vergleichbar
      if (!letzte || m.tag > letzte.tag) { letzte = m; letzteId = id; }
      aus.push(einzeln(id, standAus(e, m), m, neuRoh, geb, tag, opt || {}));
    });
    // Leistungen ohne Antrag: kamen beim letzten gemerkten Antrag nicht in Frage, jetzt schon. Der Grund ist nur mit den Feldern dieses Antrags bekannt.
    if (letzte) {
      var al = altern(neuRoh, geb, letzte.tag, tag), l = lage(al.a, tag), alt = {}, grund = unterschiede(letzte.f, al.a, letzteId, R().derive(Object.assign({}, letzte.f, { heute: heuteZahl(letzte.tag) })), l.h);
      letzte.m.forEach(function (s) { alt[s.replace(/^[~?]/, '')] = s.charAt(0) === '~' ? 'anders' : s.charAt(0) === '?' ? 'fehlt' : 'ja'; });
      Object.keys(l.je).forEach(function (id) {
        if (da[id] || bez[BEZUG[id]]) return;
        var r = richtung({ z: alt[id] || 'nein', lo: null, hi: null }, l.je[id]); if (r.r !== 'neu') return;
        var zeit = al.feiern.slice(); if (!grund.length && !zeit.length) zeit.push(letzte.tag.slice(0, 4) !== tag.slice(0, 4) ? { key: 'aend.zeit.neueWerte', jahr: +tag.slice(0, 4) } : { key: 'aend.zeit.rechenstand' });
        aus.push({ leistung: id, beantragt: false, art: 'neu', wegfall: false, weg: !!r.weg, vorher: null, nachher: l.je[id], aenderungen: grund, zeit: zeit, hinweise: [], folge: folge(id, 'neu', { weg: !!r.weg }) });
      });
    }
    // Wechsel des Wegs sichtbar machen: was statt der bisherigen Leistung in Frage kommt
    var neue = aus.filter(function (x) { return x.weg && x.art === 'neu'; }).map(function (x) { return x.leistung; });
    aus.forEach(function (x) { if (x.weg && /^(weniger|unklar)$/.test(x.art)) x.statt = neue; });
    var rang = { neu: 0, mehr: 1, weniger: 2, unklar: 3, gleich: 4 };
    aus.sort(function (x, y) { return rang[x.art] - rang[y.art]; });
    return { eintraege: aus, ohneMerk: ohne, nichts: !ohne.length && !aus.some(function (x) { return x.art !== 'gleich' || x.hinweise.length || x.folge.length; }) };
  }

  function einzeln(id, st, m, neuRoh, geb, tag, opt) {
    var al = altern(neuRoh, geb, m.tag, tag, felder(id).indexOf('kids') >= 0 ? num(m.f.kids) + num(m.f.young) : null), damals = lage(m.f, m.tag), jetzt = lage(al.a, tag), nachher = jetzt.je[id] || { z: 'nein', lo: null, hi: null }, vorher = m.erg || damals.je[id];
    var r = richtung(vorher, nachher), zeit = [], hinweise = [], aend = unterschiede(m.f, al.a, id, damals.h, jetzt.h), hatAlter = felder(id).indexOf('kids') >= 0;
    var stand = st.stand, hat = function (re) { return aend.some(function (x) { return re.test(x.key); }); }, wurde = function (j) { return hatAlter ? al.feiern.filter(function (x) { return x.alter === j; }).reduce(function (a, x) { return a + x.anzahl; }, 0) : 0; };
    if (hatAlter) zeit = al.feiern.slice();
    // Ab 18: Kindergeld nur noch unter Bedingungen (§ 32 Abs. 4 EStG); ohne Angabe zur Ausbildung kann es wegfallen
    if (id === 'kindergeld' && al.feiern.some(function (x) { return x.alter === 18; })) { hinweise.push('aend.h.kind18'); if (r.r === 'gleich' && !/^kind/.test(String(al.a.ausbildung || ''))) r = { r: 'weniger' }; }
    // Mit 25 fällt das Kind aus den Fragen des Checks, wohnt aber vielleicht weiter dort und zählt beim Wohngeld und Wohnberechtigungsschein mit: nichts behaupten
    if ((id === 'wohngeld' || id === 'wbs') && al.feiern.some(function (x) { return x.alter === 25; })) { hinweise.push('aend.h.kind25'); r = { r: 'gleich' }; }
    if (hatAlter && !al.passt && num(m.f.kids) + num(m.f.young) > 0 && zahlTag(tag) - zahlTag(m.tag) >= 365 && !aend.some(function (x) { return /^kind/.test(x.feld); })) hinweise.push('aend.h.alterPruefen');
    if (!damals.h.alter && jetzt.h.alter && wert('gebJahr', m.f.gebJahr) === wert('gebJahr', al.a.gebJahr) && felder(id).indexOf('gebJahr') >= 0) zeit.push({ key: 'aend.zeit.rentenalter' });
    // Dieselben alten Angaben mit den Werten von heute: Ändert sich schon dadurch etwas?
    var nurZeit = richtung(damals.je[id], lage(m.f, tag).je[id]).r;
    if (nurZeit !== 'gleich' && m.tag.slice(0, 4) !== tag.slice(0, 4)) zeit.push({ key: 'aend.zeit.neueWerte', jahr: +tag.slice(0, 4) });
    if (r.r !== 'gleich' && !aend.length && !zeit.length) zeit.push({ key: 'aend.zeit.rechenstand' });
    if (nachher.z === 'fehlt' && vorher && vorher.z !== 'fehlt') hinweise.push('aend.h.angabeFehlt');
    if (r.r === 'unklar' || (nachher.z === 'offen' && vorher && vorher.z !== 'offen')) hinweise.push('aend.h.wegUnklar');
    // Umzug: andere Postleitzahl, anderes Bundesland oder andere Anschrift; die Antwort auf „Bist du umgezogen?“ geht vor. Sonst bei anderer Miete oder Mietenstufe fragen.
    var jetztOrt = ortZahl(opt.anschrift), ortBekannt = !!(m.ort && jetztOrt), umzug = opt.umgezogen === true || (opt.umgezogen !== false && (hat(/\.umzug$/) || (ortBekannt && m.ort !== jetztOrt)));
    if (umzug && !hat(/\.umzug$/)) aend.push({ key: 'aend.f.umzug', feld: 'anschrift', alt: null, neu: null });
    if (!umzug) aend.forEach(function (x) { if (x.key === 'aend.f.umzug') x.key = 'aend.f.anschrift'; });
    if (umzug) hinweise.push('aend.h.umzug');
    else if (opt.umgezogen !== false && !ortBekannt && hat(id === 'wohngeld' ? /\.(miete|mietstufe)$/ : /\.mietstufe$/) && stand !== 'vorbereitet' && stand !== 'abgelehnt') hinweise.push(id === 'wohngeld' ? 'aend.h.umgezogen' : 'aend.h.umgezogenAndere');
    // Älterwerden oder andere Kinder (N2)? Älterwerden nur, wenn die Geburtsdaten schon am Tag des Merkens zu Zahl und Altersgruppen gepasst haben. Sonst fragen und melden.
    var hd = damals.h, d0 = al.damals, neuKind = hatAlter && (Array.isArray(geb) ? geb : []).some(function (x) { return gueltig(x) && x > m.tag && x <= tag; });
    var damalsPasst = !!d0 && d0.kids === hd.kids && d0.young === hd.young && ((!m.f.kidsAlter && !hd.kidsU6 && !hd.kids14) || (d0.u6 === hd.kidsU6 && d0.ab14 === hd.kids14));
    var kinderFraglich = hatAlter && hd.children > 0 && hd.children === jetzt.h.children && !damalsPasst && (hat(/\.kindAlter$/) || al.passt), kinderAnders = neuKind || (kinderFraglich && opt.dieselbenKinder === false);
    if (kinderFraglich && opt.dieselbenKinder == null && (stand === 'abgeschickt' || stand === 'bewilligt')) hinweise.push('aend.h.dieselbenKinder');
    // Abgelehnt: verlieren kann man nichts, „könnte höher sein“ heißt hier ein neuer Versuch
    if (stand === 'abgelehnt') r = r.r === 'mehr' || r.r === 'neu' ? { r: 'neu', weg: r.weg } : { r: 'gleich' };
    var endet = stand === 'bewilligt' && m.bis ? zahlTag(m.bis) - zahlTag(tag) : null;
    if (endet != null && ENDE[id] && endet <= ENDE[id].vorlauf) { zeit.push({ key: (endet < 0 ? 'aend.zeit.abgelaufen' : 'aend.zeit.endet') + (id === 'ausweis' ? 'Ausweis' : ''), bis: m.bis }); hinweise.push('aend.ende.' + ENDE[id].art + (endet < 0 ? 'Vorbei' : id === 'bafoeg' && endet <= VORLAUF ? 'Jetzt' : '')); }
    var kindWeniger = damals.h.children - jetzt.h.children, nur25 = kindWeniger > 0 && kindWeniger <= wurde(25);
    // Geändert heißt: der Mensch hat etwas anderes angegeben, oder ein Kind wurde 18 oder 25. Reines Älterwerden dazwischen und eine neue Mietenstufe des Orts kennt das Amt selbst.
    var geaendert = !!(wurde(18) || wurde(25)) || kinderAnders || (kinderFraglich && opt.dieselbenKinder !== true) || aend.some(function (x) { return !(x.key === 'aend.f.kindAlter' && (damalsPasst || opt.dieselbenKinder === true)) && !(x.key === 'aend.f.mietstufe' && !leer(m.f.plz) && !leer(al.a.plz)); });
    var fo = { stand: stand, unsicher: !!st.unsicher, tag: tag, laeuft: stand === 'bewilligt' && !(endet < 0), weg: !!r.weg, wegfall: !!r.wegfall, geaendert: geaendert, umzug: umzug, neuKind: neuKind, personen: kinderAnders || hat(/\.partner(Dazu|Weg)$|\.kindDazu$/) || (hat(/\.kindWeniger$/) && !nur25),
      nurGeld: geaendert && !wurde(18) && !wurde(25) && aend.every(function (x) { return /\.(einkommen\w*|miete|heizkosten|mietstufe)$/.test(x.key) || /^(kapErtrag|zusatzRente|unterhalt|unterhaltFehlt|kindEink|waisen)$/.test(x.feld); }), kurz: !!(m.von && m.bis) && zahlTag(m.bis) - zahlTag(m.von) <= 184 };
    // Kinderzuschlag ohne Bescheid-Daten: sechs Monate ab dem Monat des Antrags (§ 6a Abs. 7 BKGG), danach läuft diese Bewilligung nicht mehr
    if (id === 'kiz' && endet == null && (+tag.slice(0, 4) - +m.tag.slice(0, 4)) * 12 + +tag.slice(5, 7) - +m.tag.slice(5, 7) >= RECHT.bkgg6a.monate) fo.laeuft = false;
    if (id === 'wohngeld') fo.schwelle = wohngeldSchwelle(damals.h, jetzt.h, nur25 ? wurde(25) : 0);
    var x = { leistung: id, beantragt: true, seit: m.tag, ortAnders: ortBekannt && m.ort !== jetztOrt, stand: stand, unsicher: !!st.unsicher, art: r.r, wegfall: !!r.wegfall, weg: !!r.weg, vorher: vorher || null, nachher: nachher, aenderungen: aend, zeit: zeit, hinweise: hinweise, folge: folge(id, r.r, fo) };
    // „kein großer Unterschied“ nur, wenn SoLo wirklich zwei Beträge vergleichen konnte (N3)
    var beide = vorher && kommt(vorher.z) && kommt(nachher.z) && ['lo', 'hi'].some(function (k) { return vorher[k] != null && nachher[k] != null; }), mel = x.folge.some(function (y) { return y.tun === 'melden'; });
    if (/^(gleich|unklar)$/.test(r.r) && mel && !beide) x.hinweise.push('aend.h.nichtBerechenbar');
    else if (r.r === 'gleich' && beide && x.folge.some(function (y) { return y.vielleicht && (y.tun === 'melden' || y.tun === 'fragen'); })) x.hinweise.push('aend.h.meldenTrotzdem');
    return x;
  }

  // ---------- 3. Was ist zu tun? ----------
  // Amtliche Fassungen auf gesetze-im-internet.de, abgerufen 25.12.2026 (Kopie des Abrufdienstes, jüngster Stand je Seite in „kopie“). Zahlen nur, wo sie dort stehen.
  // Für die Fable-Rechtsprüfung: alle Einträge.
  var GII = 'https://www.gesetze-im-internet.de/', ABRUF = '2026-12-25';
  var RECHT = {
    // Wer Sozialleistungen beantragt oder erhält, teilt Änderungen der erheblichen Verhältnisse unverzüglich mit (Abs. 1 Satz 1 Nr. 2). Gilt für die Bücher des SGB.
    sgb1_60: { norm: '§ 60 Abs. 1 Satz 1 Nr. 2 SGB I', url: GII + 'sgb_1/__60.html', abruf: ABRUF, kopie: '2026-12-25', belegt: true },
    // Besondere Teile des SGB: BAföG (Nr. 1), BKGG (Nr. 9), WoGG (Nr. 10), UVG (Nr. 14), Elterngeld (Nr. 15). Nicht genannt: Kindergeld nach dem EStG, AsylbLG.
    sgb1_68: { norm: '§ 68 SGB I', url: GII + 'sgb_1/__68.html', abruf: ABRUF, kopie: '2026-12-18', belegt: true },
    // Abs. 1: neuer Antrag im laufenden Zeitraum bei mehr Personen, Miete über 10 % höher oder Einkommen über 10 % niedriger, wenn das Wohngeld dadurch steigt.
    // Abs. 3: unverzüglich mitteilen bei weniger Personen, Miete über 15 % niedriger, Einnahmen über 15 % höher als im Bescheid (nicht nur vorübergehend).
    wogg27: { norm: '§ 27 WoGG', url: GII + 'wogg/__27.html', abruf: ABRUF, kopie: '2026-12-24', belegt: true, mehrProzent: 10, wenigerProzent: 15 },
    // Ab 1.1.2027 (Art. 1 Nr. 17, beschlossen, Schalter wogg2027): Abs. 2 und 3 erst, wenn die Änderung mindestens drei Monate am Stück gilt; bei Bewilligung bis zu sechs Monaten gar nicht
    // (Abs. 5 neu). Die Prozentwerte werden nicht geändert.
    wogg27neu: { norm: '§ 27 Abs. 2, 3 und 5 WoGG in der Fassung ab 1.1.2027 (BR-Drs. 738/26)', url: 'https://dserver.bundestag.de/brd/2026/0738-26.pdf', abruf: ABRUF, kopie: '2026-12-25', belegt: true, monate: 3, kurzMonate: 6 },
    // Abs. 7: Entscheidung für sechs Monate; Änderungen im laufenden Zeitraum zählen nur, wenn sich die Bedarfsgemeinschaft oder der Höchstbetrag ändert; neuer Zeitraum frühestens danach.
    bkgg6a: { norm: '§ 6a Abs. 7 BKGG', url: GII + 'bkgg_1996/__6a.html', abruf: ABRUF, kopie: '2026-12-25', belegt: true, monate: 6 },
    // Abs. 1 Satz 1: Änderungen beim Kindergeld unverzüglich der Familienkasse mitteilen
    estg68: { norm: '§ 68 Abs. 1 EStG', url: GII + 'estg/__68.html', abruf: ABRUF, kopie: '2026-12-25', belegt: true },
    uvg6: { norm: '§ 6 Abs. 4 UVG', url: GII + 'uhvorschg/__6.html', abruf: ABRUF, kopie: '2026-12-23', belegt: true },
    // Vom Opus-Prüfer am 25.12.2026 genannt (E3, E4, Klein). § 28 WoGG in der Rechtsprüfung am 26.12.2026 gelesen; § 9 AsylbLG hier noch nicht selbst abgerufen → belegt: false.
    // § 28 Abs. 1: Der Bescheid wird mit dem Auszug aus der Wohnung unwirksam; Abs. 4: Antrag auf eine Leistung, die Wohngeld ausschließt, mitteilen. § 9 Abs. 3 AsylbLG: Mitwirkung wie im SGB I.
    wogg28: { norm: '§ 28 WoGG', url: GII + 'wogg/__28.html', abruf: '2026-12-26', belegt: true },
    asylblg9: { norm: '§ 9 Abs. 3 AsylbLG', url: GII + 'asylblg/__9.html', abruf: '', belegt: false },
    offen: { norm: '', url: '', abruf: '', belegt: false }
  };
  // Mitteilung: Leistungen nach dem SGB (Bücher und besondere Teile) → § 60 SGB I; alles andere ohne Beleg → „bei der Stelle nachfragen“
  var MELDEN = { wohngeld: ['sgb1_60', 'sgb1_68'], kindergeld: ['estg68'], kgBeh: ['estg68'], uvg: ['uvg6'], kiz: ['sgb1_60', 'sgb1_68'], elterngeld: ['sgb1_60', 'sgb1_68'], bafoeg: ['sgb1_60', 'sgb1_68'], but: ['sgb1_60'], asylblg: ['asylblg9'] };
  ['ggeld', 'gsa', 'hlu', 'hzp', 'blh', 'alg1', 'bab', 'krankengeld', 'pflege', 'pflegeplus', 'emrente', 'eingl'].forEach(function (id) { MELDEN[id] = ['sgb1_60']; });

  // leistung, richtung (neu | mehr | weniger | unklar | gleich), o (alles freiwillig): { stand, unsicher, tag, laeuft, weg, wegfall, geaendert, umzug, neuKind, personen, nurGeld, schwelle, kurz } → [{ tun, key, recht: [RECHT], vielleicht }]
  //   tun: antrag | anpassen | erhoehung | melden | meldenWechsel | spaeter | weg | fragen
  // Melden hängt an der Änderung, nicht am Betrag: geändert → mindestens „vielleicht“; andere Personen, Umzug beim Wohngeld oder spürbar anderer Betrag → ohne „vielleicht“.
  function folge(leistung, r, o) {
    o = o || {}; r = r || 'gleich';
    var aus = [], dazu = function (tun, recht, vielleicht, key) { aus.push({ tun: tun, key: 'aend.t.' + (key || (tun === 'melden' && vielleicht ? 'meldenVielleicht' : tun)), recht: (recht || []).map(function (k) { return RECHT[k]; }), vielleicht: !!vielleicht }); };
    if (o.stand === 'vorbereitet') { if (r !== 'gleich') { if (o.weg && r !== 'neu') dazu('weg'); dazu('anpassen'); } return aus; } // noch nicht abgeschickt: nur die Angaben im Antrag erneuern
    if (o.stand === 'abgelehnt' || (!o.stand && r === 'neu')) { if (r === 'neu') { dazu('antrag'); if (o.weg) dazu('weg'); } return aus; } // hier läuft nichts, also nichts zu melden
    var wg = leistung === 'wohngeld', s = o.schwelle || {}, anders = r !== 'gleich' && r !== 'unklar', wartet = o.stand === 'abgeschickt', ge = o.geaendert !== false;
    if (r !== 'neu' && o.weg) { dazu('weg'); if (wg && !wartet) dazu('meldenWechsel', ['wogg28']); }
    if (!anders && !o.geaendert && !o.personen && !o.umzug && !(s.melden && s.melden !== 'nein')) return aus;
    var melden = function (sicher, recht, key) { var m = recht || MELDEN[leistung], v = !sicher || !!o.unsicher; if (m) dazu('melden', m, v, v ? '' : key); else dazu('fragen', ['offen'], true); };
    if (wg && !wartet) {
      if (o.umzug) { melden(true, ['wogg28']); dazu('antrag', ['wogg28']); return aus; }
      if (r === 'neu') dazu('antrag'); else if (r === 'mehr') { if (o.laeuft && s.mehr === 'nein') dazu('spaeter', ['wogg27']); else dazu('erhoehung', ['wogg27'], s.mehr !== 'ja'); }
      // unabhängig von der Richtung: Kind zieht aus und Lohn sinkt → mehr Wohngeld möglich UND melden
      var neu27 = !!o.tag && R().wg27(heuteZahl(o.tag));
      if (ge || (s.melden && s.melden !== 'nein')) melden((s.melden === 'ja' || !!o.personen) && !(neu27 && o.kurz), neu27 ? ['wogg27', 'wogg27neu'] : ['wogg27'], neu27 ? 'meldenDrei' : '');
      else if (r === 'weniger') melden(false, ['wogg27']);
      return aus;
    }
    if (leistung === 'kiz' && !wartet) {
      if (o.laeuft !== false && o.nurGeld && !o.personen) { if (anders) dazu('spaeter', ['bkgg6a']); melden(false); return aus; }
      if (r === 'neu' || (o.laeuft === false && anders && !o.wegfall)) dazu('antrag', ['bkgg6a']); else if (r === 'mehr') dazu('erhoehung', ['bkgg6a'], true);
      melden(o.personen || (anders && ge && o.laeuft !== false)); return aus;
    }
    // Neues Kind: Kindergeld, Unterhaltsvorschuss, Bildung und Teilhabe je Kind beantragen
    if (!wartet && (r === 'neu' || ((o.neuKind || (r === 'mehr' && o.personen)) && /^(kindergeld|uvg|but)$/.test(leistung)))) dazu('antrag');
    if (r === 'neu' && o.weg) dazu('weg');
    melden(o.personen || (wg && o.umzug) || (anders && ge)); // Betrag anders nur durch Zeit oder neue Werte: vielleicht
    return aus;
  }

  // Vorschlag für die Texte (Deutsch, Du-Form). Noch NICHT in src/lang: kommt erst mit der Ansicht, nach Davids Blick.
  var TEXTE = {
    'aend.art.neu': 'Neu möglich', 'aend.art.mehr': 'Könnte höher sein', 'aend.art.weniger': 'Könnte sinken oder wegfallen', 'aend.art.unklar': 'Unklar', 'aend.art.gleich': 'Unverändert',
    'aend.ohneMerk': 'Für diesen Antrag ist kein früherer Stand gespeichert. SoLo kann nicht sagen, ob sich etwas geändert hat.',
    'aend.f.partnerDazu': 'Eine erwachsene Person ist dazugekommen', 'aend.f.partnerWeg': 'Eine erwachsene Person ist ausgezogen', 'aend.f.kindDazu': 'Mehr Kinder im Haushalt', 'aend.f.kindWeniger': 'Weniger Kinder im Haushalt',
    'aend.f.kindAlter': 'Ein Kind ist in einer neuen Altersgruppe', 'aend.f.einkommen': 'Einkommen: {alt} → {neu}', 'aend.f.einkommenNetto': 'Ausgezahltes Einkommen: {alt} → {neu}', 'aend.f.einkommenArt': 'Andere Art von Einkommen',
    'aend.f.umzug': 'Umzug', 'aend.f.anschrift': 'Anschrift berichtigt', 'aend.f.mietstufe': 'Andere Mietenstufe: {alt} → {neu}', 'aend.f.miete': 'Warmmiete: {alt} → {neu}', 'aend.f.heizkosten': 'Heizkosten: {alt} → {neu}', 'aend.f.vermoegen': 'Erspartes: {alt} → {neu}',
    'aend.f.unterhalt': 'Unterhalt für die Kinder: {alt} → {neu}', 'aend.f.unterhaltFehlt': 'Der andere Elternteil zahlt keinen oder zu wenig Unterhalt', 'aend.f.pflegegrad': 'Pflegegrad: {alt} → {neu}', 'aend.f.gdb': 'Grad der Behinderung: {alt} → {neu}',
    'aend.f.ausbildung': 'Schule oder Ausbildung', 'aend.f.aufenthalt': 'Aufenthalt', 'aend.f.baby': 'Baby', 'aend.f.gesundheit': 'Angaben zu Gesundheit oder Behinderung', 'aend.f.sonst': 'Eine weitere Angabe',
    'aend.zeit.kind6': 'Ein Kind ist 6 geworden', 'aend.zeit.kind12': 'Ein Kind ist 12 geworden', 'aend.zeit.kind14': 'Ein Kind ist 14 geworden', 'aend.zeit.kind18': 'Ein Kind ist 18 geworden', 'aend.zeit.kind25': 'Ein Kind ist 25 geworden',
    'aend.zeit.rentenalter': 'Das Rentenalter ist erreicht', 'aend.zeit.neueWerte': 'Seit {jahr} gelten neue Beträge', 'aend.zeit.rechenstand': 'SoLo rechnet inzwischen anders', 'aend.zeit.endet': 'Die Bewilligung endet am {bis}', 'aend.zeit.abgelaufen': 'Die Bewilligung ist am {bis} abgelaufen', 'aend.zeit.endetAusweis': 'Der Ausweis gilt bis {bis}', 'aend.zeit.abgelaufenAusweis': 'Der Ausweis galt bis {bis}',
    'aend.h.kind18': 'Ab 18 gibt es Kindergeld nur noch unter Bedingungen, zum Beispiel in Schule oder Ausbildung.', 'aend.h.kind25': 'Wohnt dein Kind weiter bei dir, zählt es beim Wohnen meist weiter mit.', 'aend.h.alterPruefen': 'Sind deine Kinder in einer neuen Altersgruppe? Bitte prüfe die Angaben.',
    'aend.h.angabeFehlt': 'Es fehlt eine Angabe. Ohne sie kann SoLo nicht vergleichen.', 'aend.h.wegUnklar': 'Welcher Weg jetzt besser passt, ist offen. Lass dich beraten.', 'aend.h.umzug': 'Du bist umgezogen. Sag es allen Stellen, von denen du Geld bekommst.', 'aend.h.umgezogenAndere': 'Bist du umgezogen? Dann sag es der Stelle sofort.', 'aend.h.dieselbenKinder': 'Leben noch dieselben Kinder bei dir?', 'aend.h.nichtBerechenbar': 'SoLo kann den Unterschied nicht berechnen. Melde die Änderung sofort.', 'aend.h.umgezogen': 'Bist du umgezogen? Dann brauchst du einen neuen Antrag auf Wohngeld.',
    // Enddatum bekannt (ende), schon vorbei (…Vorbei) und unbekannt (ohneEnde)
    'aend.ende.antragVorbei': 'Stell jetzt einen neuen Antrag, wenn du noch keinen gestellt hast.', 'aend.ende.bafoegVorbei': 'Stell jetzt einen neuen Antrag, wenn du noch keinen gestellt hast.', 'aend.ende.endetVorbei': 'Prüfe im Check, was dir jetzt zustehen könnte.',
    'aend.ende.krank': 'Bist du weiter krank? Dann lass dich spätestens am nächsten Werktag nach dem Ende der Krankschreibung wieder krankschreiben. Samstag zählt dabei nicht. Sonst kann das Krankengeld wegfallen. Schreibt die Krankenkasse, dass die Höchstdauer erreicht ist, prüfe im Check, was dir danach zustehen könnte.', 'aend.ohneEnde.krank': 'Bist du weiter krank? Dann lass dich spätestens am nächsten Werktag nach dem Ende der Krankschreibung wieder krankschreiben. Samstag zählt dabei nicht. Sonst kann das Krankengeld wegfallen. Schreibt die Krankenkasse, dass die Höchstdauer erreicht ist, prüfe im Check, was dir danach zustehen könnte.', 'aend.ende.krankVorbei': 'Bist du noch krank? Geh sofort zur Arztpraxis und frag bei der Krankenkasse nach.',
    'aend.ende.bafoegJetzt': 'Stell den neuen Antrag jetzt sofort, sonst kann eine Lücke entstehen.',
    'aend.ende.gsaVorbei': 'Frag bei der Stelle nach, wie es weitergeht.', 'aend.ende.nachsehenVorbei': 'Frag bei der Stelle nach, wie es weitergeht.', 'aend.ende.renteVorbei': 'Beantrage jetzt, dass die Rente weitergezahlt wird, wenn du es noch nicht getan hast.',
    'aend.ende.antrag': 'Stelle rechtzeitig einen neuen Antrag, damit keine Lücke entsteht.', 'aend.ohneEnde.antrag': 'SoLo weiß nicht, wann deine Bewilligung endet. Sieh im Bescheid nach und stell den neuen Antrag rechtzeitig.',
    'aend.ende.bafoeg': 'Stell den neuen Antrag möglichst vollständig mindestens 2 Monate, bevor die Bewilligung endet. Sonst kann eine Lücke entstehen.', 'aend.ohneEnde.bafoeg': 'Sieh im Bescheid nach, wann deine Bewilligung endet. Stell den neuen Antrag möglichst vollständig mindestens 2 Monate vorher. Sonst kann eine Lücke entstehen.',
    'aend.ende.endet': 'Verlängern kannst du es meist nicht. Prüfe vorher im Check, was dir danach zustehen könnte.', 'aend.ohneEnde.endet': 'Sieh im Bescheid nach, wann das Geld endet. Verlängern kannst du es meist nicht. Prüfe vorher im Check, was dir danach zustehen könnte.',
    'aend.ende.gsa': 'Das Sozialamt prüft vor dem neuen Bescheid, ob du weiter Anspruch hast. Schickt es dir Formulare, schick sie schnell zurück. Hörst du nichts, frag rechtzeitig nach.', 'aend.ohneEnde.gsa': 'Sieh im Bescheid nach, wann deine Bewilligung endet. Das Sozialamt prüft vor dem neuen Bescheid, ob du weiter Anspruch hast. Schickt es dir Formulare, schick sie schnell zurück. Hörst du nichts, frag rechtzeitig nach.',
    'aend.ende.nachsehen': 'Frag vorher bei der Stelle, was du tun musst.', 'aend.ohneEnde.nachsehen': 'Sieh im Bescheid nach, ob ein Enddatum dabeisteht. Wenn ja, frag vorher bei der Stelle, was du tun musst.',
    'aend.ende.rente': 'Beantrage rechtzeitig, dass die Rente weitergezahlt wird.', 'aend.ohneEnde.rente': 'Steht im Bescheid ein Enddatum? Dann beantrage rechtzeitig, dass die Rente weitergezahlt wird.',
    'aend.h.meldenTrotzdem': 'SoLo sieht keinen großen Unterschied beim Geld. Melden musst du die Änderung vielleicht trotzdem.',
    'aend.t.antrag': 'Ein Antrag ist möglich. Bereite ihn vor.', 'aend.t.anpassen': 'Ändere die Angaben in deinem Antrag, bevor du ihn abschickst.', 'aend.t.erhoehung': 'Ein neuer Antrag auf mehr Geld ist möglich.', 'aend.t.melden': 'Teile die Änderung der Stelle sofort mit.',
    'aend.t.meldenVielleicht': 'Vielleicht musst du die Änderung melden. Melde sie im Zweifel lieber sofort.', 'aend.t.meldenDrei': 'Teile die Änderung der Stelle sofort mit, wenn es mindestens drei Monate so bleibt.', 'aend.t.meldenWechsel': 'Stellst du den anderen Antrag, sag es sofort der Wohngeldstelle.', 'aend.t.spaeter': 'Zählt voraussichtlich erst beim nächsten Antrag, wenn die Bewilligung endet.', 'aend.t.weg': 'Vielleicht passt jetzt eine andere Leistung besser. Beides zusammen geht nicht. Lass dich beraten.',
    'aend.t.fragen': 'Frag bei der Stelle nach, ob du die Änderung melden musst.'
  };

  return { merken: merken, standAus: standAus, sauber: sauber, vergleiche: vergleiche, folge: folge, richtung: richtung, lage: lage, auszug: auszug, altern: altern, wohngeldSchwelle: wohngeldSchwelle, STAND: STAND, FELDER: FELDER, ALLE: ALLE, RECHT: RECHT, TEXTE: TEXTE, ENDE: ENDE, MIN_EUR: MIN_EUR };
})();
if (typeof globalThis !== 'undefined') globalThis.Aenderung = Aenderung;
if (typeof module !== 'undefined') module.exports = Aenderung;
