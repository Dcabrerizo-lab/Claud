// Anträge je Leistung für „Das ändert sich für dich“ (src/aenderung-app.js). Neu gefasst nach Prüfung 98fb5dba (F2): ein Zustand, keine Einzelmerker. Reiner Rechenteil, kein DOM, kein Speicher.
// Eintrag in „Meine Anträge“ (src/antraege.js): e.s, e.ab, e.bescheid, e.wid wie bisher (setzt die Person) und dazu e.antr = Liste der Anträge zu dieser Leistung, ältester zuerst:
//   { ab: Tag oder null, stand: Momentaufnahme der Angaben (Aenderung.merken) oder null, basis: null | 'offen' | 'ja' | 'nein', ergebnis: 'offen' | 'bewilligt' | 'abgelehnt', bis, widerspruch: true | false, dieser: true | false }
//   basis: rückdatiert abgeschickt – galten die Angaben damals schon? offen = noch nicht beantwortet, nein = stand zählt nicht. dieser: Der Bescheid oder Widerspruch, der jetzt im Eintrag steht, gehört zu diesem Antrag.
//   Nie raten: Ist das nicht eindeutig, bleibt dieser überall false, und lage() nennt die möglichen Anträge zum Fragen.
//   Dazu am Eintrag: zurueck = { tag, e } – der ganze Eintrag vor dem letzten Wechsel des Stands (genau ein Schritt, verfällt mit der Antwort zum Bescheid). Wer denselben Schritt zurückgeht, bekommt genau diesen Zustand wieder.
//   zweifel = 'wid' | 'ab': Es ist nicht klar, ob der Schritt davor ein Versehen war → „Hast du wirklich …?“; Nein rechnet von zurueck aus neu (Prüfung 4a3a2214, H1/H2).
// Aufgehoben werden der letzte bewilligte Antrag, alle laufenden, der letzte danach abgelehnte (ein Widerspruch ist noch denkbar) und der, um den es gerade geht. Welche Frage, welcher Text, welcher Vergleich und ob ein Enddatum fehlt, rechnet lage() daraus; nichts davon wird gespeichert.
var AntragsStand = (function () {
  'use strict';
  var MAX = 6, ERG = ['offen', 'bewilligt', 'abgelehnt'];
  function tagOk(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s; }
  function laeuft(a) { return a.ergebnis === 'offen' || a.widerspruch; }
  function liste(e) { return (e && e.antr) || []; }
  function letzter(l, fn) { for (var i = l.length - 1; i >= 0; i--) if (fn(l[i])) return i; return -1; }
  function bew(a) { return a.ergebnis === 'bewilligt'; }
  function gueltig(a) { return a && a.stand && a.basis !== 'offen' && a.basis !== 'nein' ? a.stand : null; } // Angaben, mit denen SoLo vergleichen darf
  function mit(e, l) { var n = Object.assign({}, e, { antr: l }); if (!l.length) delete n.antr; return n; }
  function kopie(e) { return liste(e).map(function (a) { return Object.assign({}, a); }); }
  function kuerzen(l) { var g = letzter(l, bew), nein = letzter(l, function (a) { return a.ergebnis === 'abgelehnt'; }); return l.filter(function (a, i) { return i === g || laeuft(a) || (i === nein && i > g); }).slice(1 - MAX); }
  function offen(a) { return !!a && a.ergebnis === 'offen' && !a.widerspruch; } // abgeschickt, noch kein Bescheid
  function neu(ab, stand, basis) { return { ab: ab || null, stand: stand || null, basis: stand ? basis : null, ergebnis: 'offen', bis: null, widerspruch: false, dieser: false }; }

  // Fremde oder alte Daten: nur bekannte Felder. pruefStand(stand) → geprüfte Momentaufnahme oder null (Aenderung.sauber)
  function sauber(l, pruefStand) {
    var dieser = false; return (Array.isArray(l) ? l : []).filter(function (a) { return a && typeof a === 'object' && ERG.indexOf(a.ergebnis) >= 0; }).slice(-MAX).map(function (a) {
      var st = a.stand && pruefStand ? pruefStand(a.stand) : null, d = a.dieser === true && !dieser && !offen(a); if (d) dieser = true; if (st) { st.stand = 'abgeschickt'; delete st.bis; }
      return { ab: tagOk(a.ab) ? a.ab : null, stand: st, basis: st && ['offen', 'ja', 'nein'].indexOf(a.basis) >= 0 ? a.basis : null, ergebnis: a.ergebnis, bis: bew(a) && tagOk(a.bis) ? a.bis : null, widerspruch: a.widerspruch === true, dieser: d };
    });
  }

  function ohneSchritt(e) { var n = Object.assign({}, e); delete n.zurueck; delete n.zweifel; return n; }
  function ziel(alt, s, tag) { var e = Object.assign({}, alt, { s: s }); if (s !== 'vor') e[s] = tag || null; if (s === 'wid' || (s === 'bescheid' && (alt.s === 'wid' || alt.hatWid))) e.hatWid = true; return e; }

  // „Stand ändern“: alt = Eintrag vorher, e = danach. o: { tag: heute, stand(): Momentaufnahme von heute oder null } → e mit antr
  function ereignis(alt, e, o) {
    var vor = alt.zurueck ? alt.zurueck.e : null, tag = e.s === 'vor' ? null : e[e.s] || null, istZurueck = !!vor && alt.s !== e.s && vor.s === e.s, heuteNoch = istZurueck && alt.zurueck.tag === o.tag, basis = ohneSchritt(alt), behauptet = alt.zweifel || (alt.s === 'wid' && liste(alt).some(function (a) { return a.widerspruch; }) ? 'wid' : alt.s === 'ab' && (e.s === 'bescheid' || e.s === 'wid') ? 'ab' : '');
    var gleich = e.s === 'vor' || tag === (vor && vor[e.s] || null); // still nur am selben Tag: ein Versehen fällt sofort auf, später kann es ein echter neuer Schritt sein
    if (heuteNoch && ((tag && gleich) || (!behauptet && (gleich || (alt.s === 'bescheid' && e.s === 'ab'))))) return schritt(vor, ziel(vor, e.s, tag), o); // derselbe Schritt zurück
    if (alt.zweifel && alt.zweifel === e.s && alt.s !== e.s) return Object.assign(schritt(vor, ziel(vor, e.s, tag), o), { zurueck: alt.zurueck }); // den bezweifelten Schritt noch einmal gewählt: Er gilt, der unbestätigte danach nicht
    var n = ohneSchritt(schritt(basis, Object.assign(ohneSchritt(e), { antr: alt.antr }), o)); if (alt.s === e.s) { ['zurueck', 'zweifel'].forEach(function (k) { if (alt[k]) n[k] = alt[k]; }); return n; }
    var unklar = alt.zweifel || (alt.s === 'wid' && liste(alt).some(function (a) { return a.widerspruch && a.ergebnis === 'offen'; }) ? 'wid' : istZurueck && (tag || e.s === 'vor' ? gleich : heuteNoch) ? behauptet : '');
    if (vor && unklar) { n.zurueck = alt.zurueck; n.zweifel = unklar; } else n.zurueck = { tag: o.tag, e: basis }; return n;
  }
  // „Hast du wirklich …?“: Ja – es bleibt dabei. Nein – der Schritt davor war ein Versehen: von dort aus neu gerechnet, ohne neues Datum gilt das alte
  function wirklich(e, ja, o) { if (ja) return ohneSchritt(e); var v = e.zurueck.e; return schritt(v, ziel(v, e.s, e[e.s] || v[e.s]), o); }
  function schritt(alt, e, o) {
    var l = kopie(alt), z = l[l.length - 1], frueher = function (d) { return !!d && d < o.tag ? 'offen' : null; }; // ohne Datum gilt: heute gesagt; das Datum selbst bleibt leer
    if (e.s === 'ab') {
      if (offen(z)) { // derselbe Antrag: Datum berichtigt, oder „Bescheid da“ war ein Versehen
        if (z.stand && e.ab !== z.ab) z.basis = e.ab && e.ab < z.stand.tag ? 'offen' : z.basis === 'offen' ? null : z.basis; z.ab = e.ab || null;
      } else { e = Object.assign({}, e); if (l.length) { e.bescheid = null; e.wid = null; } delete e.merkGez; delete e.wieder; /* neuer Antrag: Die Stelle kennt jetzt den Stand von heute */ l = kuerzen(l); l.forEach(function (a) { a.dieser = false; }); l.push(neu(e.ab, o.stand(), frueher(e.ab))); } // Daten von Bescheid und Widerspruch gehören zum früheren Antrag
    } else if (e.s === 'bescheid') {
      if (!l.length) l.push(neu(e.ab, o.stand(), frueher(e.ab || e.bescheid)));
      else if (alt.s !== 'bescheid' || (e.hatWid && alt.bescheid !== e.bescheid)) l.forEach(function (a) { a.dieser = false; }); // neuer Bescheid: noch keinem Antrag zugeordnet
    } else if (e.s === 'wid' && alt.s !== 'wid') {
      // Gegen den Bescheid, der im Eintrag steht; sonst nur, wenn es gar keinen anderen Antrag gibt. Alles andere fragt die Oberfläche (lage: kandidaten)
      var i = l.length === 1 ? 0 : letzter(l, function (a) { return a.dieser; }); if (i >= 0) { l[i].widerspruch = true; l[i].dieser = true; }
    } else if (e.s === 'vor') { if (offen(z)) { l.pop(); e = Object.assign({}, e, { ab: null, bescheid: null, wid: null }); } } // „Abgeschickt“ zurückgenommen: Dieser Antrag läuft nicht, seine Daten gelten nicht mehr
    return mit(e, l);
  }

  // Alles, was die Oberfläche braucht, aus dem Zustand gerechnet:
  //  damals: Nummer des Antrags mit offener Frage nach den Angaben damals (-1: keine);  kandidaten: Anträge, zu denen der neue Bescheid oder der Widerspruch (frage: 'bescheid' | 'wid') gehören kann (leer: nichts zu fragen)
  //  gilt: letzter bewilligter Antrag oder -1;  vergleich: Antrag, mit dem verglichen wird (letzter bewilligter, sonst letzter laufender, sonst letzter);  neuer: neben der Bewilligung läuft ein neuerer Antrag
  //  zeilen: [{ nr, art: 'bewilligt' | 'abgelehnt' | 'laeuft' | 'widerspruch', frueher, ohneStand, auch }] – auch: Bescheid da, dieser Antrag läuft aber noch
  function lage(e) {
    var l = liste(e), n = l.length - 1, g = letzter(l, bew), lauf = l.map(function (a, i) { return laeuft(a) ? i : -1; }).filter(function (i) { return i >= 0; }), d = letzter(l, function (a) { return a.dieser; }), warten = !e.zweifel && /^(bescheid|wid)$/.test(e.s) && n >= 0 && d < 0, alle = l.map(function (a, i) { return i; }), frei = alle.filter(function (i) { return !l[i].widerspruch; }), widOffen = !!e.zurueck && e.zurueck.e.s === 'wid' && lage(e.zurueck.e).frage === 'wid'; // „Gegen welchen Bescheid?“ blieb offen: Der neue Bescheid kann zu jedem gehören
    var v = g >= 0 ? g : lauf.length ? lauf[lauf.length - 1] : n, neuer = !e.zweifel && g >= 0 && lauf.some(function (i) { return i > g; });
    var zeilen = l.map(function (a, i) {
      return { nr: i, art: a.widerspruch ? 'widerspruch' : a.ergebnis === 'offen' ? 'laeuft' : a.ergebnis, frueher: bew(a) && i < n, ohneStand: (i === g || laeuft(a)) && !gueltig(a) && a.basis !== 'offen', auch: a.ergebnis === 'offen' && e.s === 'bescheid' && !warten };
    });
    return { antr: l, zweifel: e.zweifel || '', damals: letzter(l, function (a) { return a.basis === 'offen'; }), frage: warten ? e.s : '', kandidaten: !warten ? [] : e.s === 'wid' ? (frei.length ? frei : alle) : widOffen ? alle : lauf.length ? lauf : [n], gilt: g, vergleich: v, neuer: neuer, zeilen: zeilen };
  }

  // Antwort zu Antrag nr; gilt auch für denselben Antrag im gemerkten Schritt davor. Gab es ihn dort so noch nicht, war der Schritt kein Versehen
  function auf(e, nr, fn) {
    var l = kopie(e), a = l[nr], n = mit(e, l), id = function (x) { return JSON.stringify([x.ab, x.stand, x.basis, x.ergebnis, x.bis]); }, k = id(a); fn(a);
    if (e.zurueck) { var v = kopie(e.zurueck.e), i = letzter(v, function (x) { return id(x) === k; }); if (i >= 0) { fn(v[i]); n.zurueck = { tag: e.zurueck.tag, e: mit(e.zurueck.e, v) }; } else delete n.zurueck; } return n;
  }
  // Antworten: immer zu genau einem Antrag (nr). Wird nur die Antwort zu einem früheren Antrag berichtigt, gehört der neue Bescheid deshalb nicht zu ihm
  function antwort(e, nr, ergebnis) {
    var x = lage(e), war = x.frage === 'bescheid' && x.kandidaten.indexOf(nr) >= 0, n = auf(e, nr, function (a) { a.ergebnis = ergebnis; a.widerspruch = false; if (ergebnis !== 'bewilligt') a.bis = null; }); if (war) { n.antr[nr].dieser = true; delete n.zurueck; delete n.zweifel; } return n;
  }
  function widerspruchGegen(e, nr) { var l = kopie(e); l.forEach(function (a, i) { a.dieser = i === nr; }); l[nr].widerspruch = true; return mit(e, l); }
  // am: Tag, nach dem gefragt wurde; „ja“ = Die Angaben von heute galten schon damals. neuStand: dieselben Angaben, für den Tag von damals gerechnet
  function damals(e, nr, ja, neuStand) { return auf(e, nr, function (a) { a.basis = ja ? 'ja' : 'nein'; if (ja && neuStand) a.stand = neuStand; }); }
  function abJetzt(e, nr, stand) { return auf(e, nr, function (a) { a.stand = stand; a.basis = null; }); }
  function bis(e, nr, tag) { return auf(e, nr, function (a) { a.bis = tag || null; }); }
  // „Stand ändern“: das bisherige Datum nur vorbelegen, wenn es wirklich um denselben Antrag, Bescheid oder Widerspruch geht (daran hängen Fristen)
  function datumGilt(e, wahl) { var l = liste(e); return wahl === 'ab' ? (l.length ? offen(l[l.length - 1]) : e.s !== 'vor') : e.s === wahl; }
  function auchDafuer(e) { var l = kopie(e); l.forEach(function (a) { a.dieser = false; }); return mit(e, l); }
  // Läuft schon, ohne SoLo beantragt („Bekommst du schon etwas davon?“)
  function laeuftSchon(stand) { return { s: 'bescheid', ab: null, bescheid: null, wid: null, antr: [Object.assign(neu(null, stand, null), { ergebnis: 'bewilligt', dieser: true })] }; }

  // Eingabe für Aenderung.vergleiche: { alt: { s, merk }, seit: { s, merk } | null } oder null (nichts zu vergleichen, z. B. nur vorbereitet).
  //  seit = was die Stelle oder die Person zuletzt gesehen hat: ein neuerer laufender Antrag oder „Erledigt“ (e.merkGez). Weicht heute davon ab, zählt es wieder als neu
  function fuerVergleich(e) {
    if (e.zweifel) return fuerVergleich(e.zurueck.e); // bis zur Antwort zählt nur, was sicher ist
    var x = lage(e), l = x.antr, a = l[x.vergleich]; if (!a) return e.s === 'vor' ? null : { alt: { s: e.s }, seit: null }; if (a.ergebnis === 'abgelehnt' && !a.widerspruch && !gueltig(a)) return null;
    var s = bew(a) || x.frage ? 'bescheid' : 'ab', st = bew(a) ? 'bewilligt' : a.ergebnis === 'abgelehnt' && !a.widerspruch ? 'abgelehnt' : 'abgeschickt', b = gueltig(a), als = function (m) { return { s: s, merk: Object.assign({}, m, { stand: st }) }; }, alt = b ? als(b) : { s: e.s }; if (b && a.bis) alt.merk.bis = a.bis;
    var seit = null; if (bew(a)) l.forEach(function (y, i) { if (i > x.vergleich && laeuft(y) && gueltig(y)) seit = y.stand; }); if (e.merkGez && (!seit || e.merkGez.tag >= seit.tag)) seit = e.merkGez; if (seit && b && seit.tag < b.tag) seit = null;
    return { alt: alt, seit: seit ? als(seit) : null };
  }
  return { sauber: sauber, ereignis: ereignis, lage: lage, antwort: antwort, widerspruchGegen: widerspruchGegen, wirklich: wirklich, datumGilt: datumGilt, damals: damals, abJetzt: abJetzt, bis: bis, auchDafuer: auchDafuer, laeuftSchon: laeuftSchon, fuerVergleich: fuerVergleich, gueltig: gueltig };
})();
if (typeof globalThis !== 'undefined') globalThis.AntragsStand = AntragsStand;
if (typeof module !== 'undefined') module.exports = AntragsStand;
