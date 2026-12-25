// Anträge je Leistung für „Das ändert sich für dich“ (src/aenderung-app.js). Neu gefasst nach Prüfung 98fb5dba (F2): ein Zustand, keine Einzelmerker. Reiner Rechenteil, kein DOM, kein Speicher.
// Eintrag in „Meine Anträge“ (src/antraege.js): e.s, e.ab, e.bescheid, e.wid wie bisher (setzt die Person) und dazu e.antr = Liste der Anträge zu dieser Leistung, ältester zuerst:
//   { ab: Tag oder null, stand: Momentaufnahme der Angaben (Aenderung.merken) oder null, basis: null | 'offen' | 'ja' | 'nein', ergebnis: 'offen' | 'bewilligt' | 'abgelehnt', bis, betrag, widerspruch: true | false, dieser: true | false }
//   basis: rückdatiert abgeschickt – galten die Angaben damals schon? offen = noch nicht beantwortet, nein = stand zählt nicht. dieser: Der Bescheid, der jetzt im Eintrag steht (e.bescheid), gehört zu diesem Antrag.
// Aufgehoben werden höchstens der letzte bewilligte Antrag, alle laufenden und der, um den es gerade geht. Welche Frage, welcher Text, welcher Vergleich und ob ein Enddatum fehlt, rechnet lage() daraus; nichts davon wird gespeichert.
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
  function kuerzen(l) { var g = letzter(l, bew); return l.filter(function (a, i) { return i === g || laeuft(a) || a.dieser; }).slice(-MAX); }
  function neu(ab, stand, basis) { return { ab: ab || null, stand: stand || null, basis: stand ? basis : null, ergebnis: 'offen', bis: null, betrag: null, widerspruch: false, dieser: false }; }

  // Fremde oder alte Daten: nur bekannte Felder. pruefStand(stand) → geprüfte Momentaufnahme oder null (Aenderung.sauber)
  function sauber(l, pruefStand) {
    var dieser = false; return (Array.isArray(l) ? l : []).filter(function (a) { return a && typeof a === 'object' && ERG.indexOf(a.ergebnis) >= 0; }).slice(-MAX).map(function (a) {
      var st = a.stand && pruefStand ? pruefStand(a.stand) : null, d = a.dieser === true && !dieser && a.ergebnis !== 'offen'; if (d) dieser = true; if (st) { st.stand = 'abgeschickt'; ['betrag', 'von', 'bis'].forEach(function (k) { delete st[k]; }); }
      return { ab: tagOk(a.ab) ? a.ab : null, stand: st, basis: st && ['offen', 'ja', 'nein'].indexOf(a.basis) >= 0 ? a.basis : null, ergebnis: a.ergebnis, bis: bew(a) && tagOk(a.bis) ? a.bis : null, betrag: bew(a) && typeof a.betrag === 'number' && a.betrag > 0 && a.betrag < 100000 ? a.betrag : null, widerspruch: a.widerspruch === true, dieser: d };
    });
  }

  // „Stand ändern“: alt = Eintrag vorher, e = danach (ohne antr). o: { tag: heute, stand(): Momentaufnahme von heute oder null } → e mit antr
  function ereignis(alt, e, o) {
    var l = kopie(alt), z = l[l.length - 1], frueher = function (d) { return !!d && d < o.tag ? 'offen' : null; }; // ohne Datum gilt: heute gesagt; das Datum selbst bleibt leer
    if (e.s === 'ab') {
      if (z && z.ergebnis === 'offen' && alt.s !== 'vor') { // derselbe Antrag: Datum berichtigt, oder „Bescheid da“ war ein Versehen
        if (z.stand && e.ab !== z.ab) z.basis = e.ab && e.ab < z.stand.tag ? 'offen' : z.basis === 'offen' ? null : z.basis; z.ab = e.ab || null;
      } else { l.forEach(function (a) { a.dieser = false; }); l = kuerzen(l); l.push(neu(e.ab, o.stand(), frueher(e.ab))); l = l.slice(-MAX); }
    } else if (e.s === 'bescheid') {
      if (!l.length) l.push(neu(e.ab, o.stand(), frueher(e.ab || e.bescheid)));
      else if (alt.s !== 'bescheid' || (e.hatWid && alt.bescheid !== e.bescheid)) l.forEach(function (a) { a.dieser = false; }); // neuer Bescheid: noch keinem Antrag zugeordnet
    } else if (e.s === 'wid' && alt.s !== 'wid' && l.length) {
      var i = letzter(l, function (a) { return a.dieser; }); if (i < 0) i = letzter(l, function (a) { return a.ergebnis !== 'offen'; }); l[i < 0 ? l.length - 1 : i].widerspruch = true;
    }
    return mit(e, l);
  }

  // Alles, was die Oberfläche braucht, aus dem Zustand gerechnet:
  //  damals: Nummer des Antrags mit offener Frage nach den Angaben damals (-1: keine);  kandidaten: Anträge, zu denen der neue Bescheid gehören kann (leer: nichts zu fragen)
  //  gilt: letzter bewilligter Antrag oder -1;  vergleich: Antrag, mit dem verglichen wird (letzter bewilligter, sonst letzter laufender, sonst letzter);  neuer: neben der Bewilligung läuft ein neuerer Antrag
  //  zeilen: [{ nr, art: 'bewilligt' | 'abgelehnt' | 'laeuft' | 'widerspruch', frueher, ohneStand, auch }] – auch: Bescheid da, dieser Antrag läuft aber noch
  function lage(e) {
    var l = liste(e), n = l.length - 1, g = letzter(l, bew), lauf = l.map(function (a, i) { return laeuft(a) ? i : -1; }).filter(function (i) { return i >= 0; }), d = letzter(l, function (a) { return a.dieser; }), warten = e.s === 'bescheid' && n >= 0 && d < 0;
    var v = g >= 0 ? g : lauf.length ? lauf[lauf.length - 1] : n, neuer = g >= 0 && lauf.some(function (i) { return i > g; });
    var zeilen = l.map(function (a, i) {
      return { nr: i, art: a.widerspruch ? 'widerspruch' : a.ergebnis === 'offen' ? 'laeuft' : a.ergebnis, frueher: bew(a) && i < n, ohneStand: (i === g || laeuft(a)) && !gueltig(a) && a.basis !== 'offen', auch: a.ergebnis === 'offen' && e.s === 'bescheid' && !warten };
    });
    return { antr: l, damals: letzter(l, function (a) { return a.basis === 'offen'; }), kandidaten: !warten ? [] : lauf.length ? lauf : [n], gilt: g, vergleich: v, neuer: neuer, zeilen: zeilen };
  }

  // Antworten: immer zu genau einem Antrag (nr)
  function antwort(e, nr, ergebnis, betrag) {
    var war = lage(e).kandidaten.length > 0, l = kopie(e), a = l[nr]; a.ergebnis = ergebnis; a.widerspruch = false; if (ergebnis !== 'bewilligt') { a.bis = null; a.betrag = null; } else if (betrag) a.betrag = betrag; if (war) a.dieser = true; return mit(e, l);
  }
  // am: Tag, nach dem gefragt wurde; „ja“ = Die Angaben von heute galten schon damals. neuStand: dieselben Angaben, für den Tag von damals gerechnet
  function damals(e, nr, ja, neuStand) { var l = kopie(e), a = l[nr]; a.basis = ja ? 'ja' : 'nein'; if (ja && neuStand) a.stand = neuStand; return mit(e, l); }
  function abJetzt(e, nr, stand) { var l = kopie(e); l[nr].stand = stand; l[nr].basis = null; return mit(e, l); }
  function bis(e, nr, tag) { var l = kopie(e); l[nr].bis = tag || null; return mit(e, l); }
  function auchDafuer(e) { var l = kopie(e); l.forEach(function (a) { a.dieser = false; }); return mit(e, l); }
  // Läuft schon, ohne SoLo beantragt („Bekommst du schon etwas davon?“)
  function laeuftSchon(stand) { return { s: 'bescheid', ab: null, bescheid: null, wid: null, antr: [Object.assign(neu(null, stand, null), { ergebnis: 'bewilligt', dieser: true })] }; }

  // Eingabe für Aenderung.vergleiche: { alt: { s, merk }, seit: { s, merk } | null } oder null (nichts zu vergleichen, z. B. nur vorbereitet).
  //  seit = was die Stelle oder die Person zuletzt gesehen hat: ein neuerer laufender Antrag oder „Erledigt“ (e.merkGez). Weicht heute davon ab, zählt es wieder als neu
  function fuerVergleich(e) {
    var x = lage(e), l = x.antr, a = l[x.vergleich]; if (!a) return e.s === 'vor' ? null : { alt: { s: e.s }, seit: null }; if (a.ergebnis === 'abgelehnt' && !a.widerspruch && !gueltig(a)) return null;
    var s = bew(a) || x.kandidaten.length ? 'bescheid' : 'ab', st = bew(a) ? 'bewilligt' : a.ergebnis === 'abgelehnt' && !a.widerspruch ? 'abgelehnt' : 'abgeschickt', b = gueltig(a), als = function (m) { return { s: s, merk: Object.assign({}, m, { stand: st }) }; }, alt = b ? als(b) : { s: e.s }; if (b && a.bis) alt.merk.bis = a.bis; if (b && a.betrag) alt.merk.betrag = a.betrag;
    var seit = null; if (bew(a)) l.forEach(function (y, i) { if (i > x.vergleich && laeuft(y) && gueltig(y)) seit = y.stand; }); if (e.merkGez && (!seit || e.merkGez.tag >= seit.tag)) seit = e.merkGez; if (seit && b && seit.tag < b.tag) seit = null;
    return { alt: alt, seit: seit ? als(seit) : null };
  }
  return { sauber: sauber, ereignis: ereignis, lage: lage, antwort: antwort, damals: damals, abJetzt: abJetzt, bis: bis, auchDafuer: auchDafuer, laeuftSchon: laeuftSchon, fuerVergleich: fuerVergleich, gueltig: gueltig };
})();
if (typeof globalThis !== 'undefined') globalThis.AntragsStand = AntragsStand;
if (typeof module !== 'undefined') module.exports = AntragsStand;
