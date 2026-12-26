// Meinen zwei Texte dasselbe? Für alle Stellen, die merken, wozu eine Antwort gehört (Anschrift, Krankenkasse, Schule, Amt): Eine andere Schreibweise ist kein Umzug und kein Wechsel. Rein, ohne Abhängigkeiten, ohne DOM.
// Laden: vor den Rechenteilen src/<x>-antrag.js und den Tabellen src/fragen/*.js (global Gleich, in Node require('./gleich.js')).
// Gleich ist: Groß- und Kleinschreibung, „Str.“, „Strasse“, „Straße“, Leerzeichen, Punkte, Kommas, Bindestriche, „12 a“ und „12a“, ß und ss, ä und ae.
// Verschieden bleibt: andere Hausnummer („1-2“ ist nicht „12“, „12a“ nicht „12“), Postleitzahl, Ort, Land, jedes andere Wort („TK“ ist nicht „Techniker Krankenkasse“: das weiß nur der Mensch).
// Nicht für Prüfungen, bei denen es auf den genauen Text ankommt (Eintrag im Vordruck, Kontoinhaber).
var Gleich = (function () {
  'use strict';
  var UML = { 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' };
  function roh(v) { var t = v == null || typeof v === 'object' ? '' : String(v); return (t.normalize ? t.normalize('NFC') : t).toLowerCase(); }
  // Vergleichsform eines Textes; nie anzeigen oder eintragen
  function text(v) {
    return roh(v).replace(/[äöüß]/g, function (c) { return UML[c]; }).replace(/strasse/g, 'str').replace(/[.,;:"'„“”‚‘’`´()\u00ad]/g, ' ')
      .replace(/(\d)[\s\-\u2010-\u2015]+(?=\d)/g, '$1|').replace(/[\s\-\u2010-\u2015]+/g, ''); // Grenze zwischen zwei Zahlen bleibt: „1-2“, „Weg 1, 10115“
  }
  // Anschrift { str, nr, plz, ort, land } → Vergleichsform zum Merken. Hausnummer darf in „str“ stehen
  function schluessel(o) { o = o || {}; var z = [text((o.str == null ? '' : o.str) + ' ' + (o.nr == null ? '' : o.nr)), text(o.plz), text(o.ort), text(o.land)]; return z.join('') ? z.join('/') : ''; }
  // Zwei Anschriften, beide als Objekt oder beide als Text
  function anschrift(x, y) { var f = x && typeof x === 'object' ? schluessel : text; return f(x) === (y && typeof y === 'object' ? schluessel : text)(y); }
  // Namen von Kasse, Schule, Amt, Person
  function name(x, y) { return text(x) === text(y); }
  return { text: text, schluessel: schluessel, anschrift: anschrift, name: name };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Gleich;
