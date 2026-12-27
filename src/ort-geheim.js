// Muss der Wohnort vor dem anderen Elternteil geheim bleiben? Entscheidung David 26.12.2026: Das gibt es NUR beim Unterhaltsvorschuss. Kein anderer Antrag, keine Mappe,
// keine Sachstandsanfrage und keine Weitergabe fragt danach oder weist darauf hin; andere Anträge nennen die Anschrift immer. Nur ein „ja“ geht bei der Weitergabe still mit.
// Gespeichert je Kind, für das beantragt wird (uvg.geheim in lotse.akte), gefragt nur im Antrag auf Unterhaltsvorschuss. Test [ort-geheim]
//   Im Antrag (Vordruck, Datenblatt, Antrag ohne Formular, kurzer Brief): „ja“ und „noch nicht beantwortet“ halten Anschrift, Ort und Telefon leer → lage().
//   Übrige Schreiben zum Unterhaltsvorschuss (Mappe, Sachstandsanfrage, Änderung mitteilen): nur ein ausdrückliches „ja“ zählt → fuer().
/* exported OrtGeheim */
var OrtGeheim = (function () {
  'use strict';
  var ctx = null;
  function istObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function kinder(a) { return (istObj(a) && Array.isArray(a.personen) ? a.personen : []).filter(function (p) { return istObj(p) && p.rolle === 'kind' && istObj(p.uvg); }).map(function (p) { return p.uvg; }); }
  function imAntrag(a) { return kinder(a).filter(function (u) { return u.status === 'beantragen' && u.eigen !== 'nein'; }); }
  function gewechselt(u) { return !!u.fuer && u.fuer !== u.elternteil; }
  // ortGeheim: Merker aus einer Weitergabe oder aus Fassungen vor dem 26.12.2026. Nur sein „ja“ zählt, bis uebernehmen() es zu den Kindern gelegt hat
  function ja(a) { return (istObj(a) && a.ortGeheim === 'ja') || kinder(a).some(function (u) { return u.geheim === 'ja'; }); }
  // Lage im Antrag: 'ja' | 'offen' | ''. Ein „nein“ gilt nur für den anderen Elternteil, zu dem es gesagt wurde
  function lage(a) { return ja(a) ? 'ja' : imAntrag(a).some(function (u) { return u.geheim !== 'nein' || gewechselt(u); }) ? 'offen' : ''; }
  // Eine Antwort für alle Kinder im Antrag (kurzer Brief, Antrag ohne Formular)
  function setzen(a, antwort) { imAntrag(a).forEach(function (u) { u.geheim = antwort; if (u.zu) delete u.zu.geheim; }); return a; }
  // Merker „ja“ wandert zu den Kindern im Antrag, bei denen „Bist du Mutter oder Vater?“ mit „ja“ beantwortet ist; gibt es noch keines, bleibt er stehen und gilt weiter. Sonst hinge er an einem Enkelkind, dort wird nicht gefragt, und niemand könnte ihn ändern. Alles andere entfällt
  function uebernehmen(a) {
    if (!istObj(a) || a.ortGeheim === undefined) return a;
    if (a.ortGeheim === 'ja') { var l = imAntrag(a).filter(function (u) { return u.eigen === 'ja'; }); if (!l.length) return a; l.forEach(function (u) { u.geheim = 'ja'; }); }
    delete a.ortGeheim; return a;
  }
  // Weitergabe (Entscheidung David 26.12.2026): Ein „ja“ geht immer still mit, auch ohne den Haken „Angaben für Anträge“. Empfang: Text der Akte oder null → Text der Akte mit „ja“
  function empfangen(text) {
    var a = null; try { a = JSON.parse(text || 'null'); } catch (e) { /* nicht lesbar: neu */ }
    if (!istObj(a) || !Array.isArray(a.personen)) a = { v: 1, zaehler: 1, personen: [{ id: 'p1', rolle: 'ich', jn: {} }], autos: [], vermoegen: {} }; // wie Akte.leer (Test vergleicht)
    if (!ja(a)) a.ortGeheim = 'ja'; return JSON.stringify(a);
  }
  // Absender [Name, Straße, PLZ und Ort] → nur der Name. Fehlt der Name, rückt die Straße nach vorn („Haus Sonnenhof“ hat keine Ziffer): dann nichts, das Schreiben zeigt eine Lücke
  // name: der Name eigens, wenn der Aufrufer ihn kennt; dann wird nichts aus den Zeilen geraten
  function nurName(zeilen, name) { if (String(name || '').trim()) return [String(name).trim()]; var z = Array.isArray(zeilen) ? zeilen.map(String) : [], i = z.findIndex(function (x) { return /^\s*(?:D-)?\d{5}(?!\d)/.test(x); }); return i >= 2 && !/\d/.test(z[0]) ? [z[0]] : []; }
  // Schreiben außerhalb des Antrags. id: Leistung → 'ja' | ''
  function fuer(id) { var a = null; if (!ctx || id !== 'uvg') return ''; try { a = JSON.parse(ctx.akte() || 'null'); } catch (e) { /* nicht lesbar */ } return ja(a) ? 'ja' : ''; }
  var TEXT = {
    weg: 'Gib die Schreiben am besten selbst ab und sag dort, wie das Amt dich erreicht. Kannst du nicht hingehen, ruf vorher an und frag, wie du deine Anschrift sicher mitteilst. Schreib sie nicht auf den Umschlag. Frag auch, ob das Amt den anderen Elternteil anschreibt: Am Absender kann er die Stadt erkennen.', aufbewahren: 'Bewahre den Brief so auf, dass der andere Elternteil ihn nicht findet.',
    satz: 'Meine Anschrift soll der andere Elternteil nicht erfahren. Ich teile sie Ihnen gesondert mit. Bitte geben Sie meine Anschrift nicht weiter.' // steht im Schreiben ans Amt, bleibt deutsch
  };
  function init(c) { ctx = c; }
  return { ja: ja, lage: lage, gewechselt: gewechselt, setzen: setzen, uebernehmen: uebernehmen, empfangen: empfangen, nurName: nurName, fuer: fuer, init: init, TEXT: TEXT };
})();
if (typeof module !== 'undefined') module.exports = OrtGeheim;
