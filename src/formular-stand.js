// Passt ein schon erzeugtes Formular noch zu den Angaben? (K4, 25.12.2026) Rein, ohne DOM. Test: test/test-formular-stand.js
// Gespeichert wird je Formular nur eine Prüfzahl, nie der Inhalt. In den Text fließen auch IBAN und Steuer-ID ein. Damit niemand sie durch Ausprobieren aus der Prüfzahl erraten kann,
// rechnet die App einen Zufallswert je Vorgang ein (salz). Er liegt getrennt in lotse.akte-privat und darf bei einer Weitergabe nie mitgehen. Ohne ihn gibt es kein Urteil: a.erzeugt = { <Antrag>: { f: { <Formular>: [Tag, Prüfzahl] }, o: [Formulare, die damals nicht erzeugt wurden], alt: true } }
// teile(tag) → { <Formular>: Text aller Einträge }, gerechnet mit den Regeln dieses Tages. Schlüssel „blatt“ und „brief“ für gedruckte Blätter
var FormularStand = (function () {
  'use strict';
  function zahl(s) { // cyrb53: 53 Bit, reicht zum Vergleichen, ist aber keine Verschlüsselung: nur zusammen mit dem Zufallswert speichern
    var a = 0xdeadbeef, b = 0x41c6ce57, i, c; s = String(s);
    for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  var blatt = function (k) { return k === 'blatt' || k === 'brief'; }, hat = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  // namen: die eben erzeugten Formulare. Andere, früher erzeugte bleiben, wie sie sind (sie können weiter veraltet sein)
  function merken(a, id, tag, m, namen, salz, ich) { // ich: wer den Antrag stellt (Kennung und laufende Nummer des Menschen), für src/leistungen-bekannt.js
    a.erzeugt = a.erzeugt || {}; var r = a.erzeugt[id] = a.erzeugt[id] || { f: {} }; namen.forEach(function (k) { if (hat(m, k)) r.f[k] = [tag, zahl(salz + '|' + m[k])]; });
    Object.keys(r.f).forEach(function (k) { if (!hat(m, k)) delete r.f[k]; }); r.o = Object.keys(m).filter(function (k) { return !blatt(k) && !hat(r.f, k); }); if (ich && ich.id) r.wer = ich.id + '#' + (ich.mensch || ''); if (!Object.keys(r.f).length) delete a.erzeugt[id]; return a;
  }
  // Im neuen Monat ruhen Angaben bis „Stimmt noch“. Das allein ist keine Änderung: Es genügt, wenn das Formular mit den Regeln von damals oder von heute noch gleich aussieht
  function veraltet(a, id, heute, teile, salz) {
    var r = (a.erzeugt || {})[id], merk = {}; if (!r || !r.f || !salz) return false; var m = function (tag) { return merk[tag] = merk[tag] || teile(tag); }, l = Object.keys(r.f);
    if (l.some(function (k) { return [r.f[k][0], heute].every(function (tag) { var x = m(tag); return !hat(x, k) || zahl(salz + '|' + x[k]) !== r.f[k][1]; }); })) return true;
    if (l.every(blatt)) return false; // nur ein Blatt gedruckt: neue Formulare sind keine Änderung daran
    return Object.keys(m(heute)).some(function (k) { return !blatt(k) && !hat(r.f, k) && (r.o || []).indexOf(k) < 0; }); // neues Formular, zum Beispiel für ein weiteres Kind
  }
  return { merken: merken, veraltet: veraltet, zahl: zahl };
})();
if (typeof module !== 'undefined') module.exports = FormularStand;
