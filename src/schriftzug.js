// Buchstaben, die die Schrift im amtlichen PDF nicht kennt (ı ş ł č, kyrillisch …), als Umrisse zeichnen. Fund 25.12.2026 (Prüfer): „Yılmaz-Şahin“ erschien als „Ylmaz-ahin“.
// Umrisse brauchen keine Schrift in der Datei, sehen in jedem Programm gleich aus und gehen auch in geschützt gespeicherten Vordrucken.
// Der Text selbst steht weiter als Wert im Feld. Benutzt von src/wohngeld-antrag.js (fuellen) über das reparierte pdf.js (scripts/pdfjs-xfa.js).
var Schriftzug = (function () {
  'use strict';
  function z(n) { return String(Math.round(n * 100) / 100); }
  // Umrisse einer Zeile ab (x, y) in Größe g
  function zeile(font, v, g, x, y) {
    var s = g / font.unitsPerEm, l = font.layout(v), aus = [], ab = x, px = 0, py = 0, X = function (a) { return z(ab + a * s); }, Y = function (b) { return z(y + b * s); };
    l.glyphs.forEach(function (gl, i) {
      var p = l.positions[i], grund = ab; ab += p.xOffset * s;
      gl.path.commands.forEach(function (c) {
        var a = c.args;
        if (c.command === 'moveTo') aus.push(X(a[0]) + ' ' + Y(a[1]) + ' m'); else if (c.command === 'lineTo') aus.push(X(a[0]) + ' ' + Y(a[1]) + ' l');
        else if (c.command === 'quadraticCurveTo') aus.push([X(px + 2 / 3 * (a[0] - px)), Y(py + 2 / 3 * (a[1] - py)), X(a[2] + 2 / 3 * (a[0] - a[2])), Y(a[3] + 2 / 3 * (a[1] - a[3])), X(a[2]), Y(a[3]), 'c'].join(' '));
        else if (c.command === 'bezierCurveTo') aus.push([X(a[0]), Y(a[1]), X(a[2]), Y(a[3]), X(a[4]), Y(a[5]), 'c'].join(' ')); else aus.push('h');
        if (a.length) { px = a[a.length - 2]; py = a[a.length - 1]; }
      });
      ab = grund + p.xAdvance * s;
    });
    return aus.length ? aus.join(' ') + ' f' : '';
  }
  function breite(font, v, g) { return font.layout(v).positions.reduce(function (b, p) { return b + p.xAdvance; }, 0) * g / font.unitsPerEm; }
  function umbrechen(font, v, g, platz) { var l = [], akt = ''; v.split(' ').forEach(function (w) { var n = akt ? akt + ' ' + w : w; if (akt && breite(font, n, g) > platz) { l.push(akt); akt = w; } else akt = n; }); l.push(akt); return l; }
  // feld: { breite, hoehe, groesse (0 = frei), mehr (mehrzeilig) } → Zeichenbefehle | null (passt nicht oder Zeichen fehlt auch in dieser Schrift)
  function zeichnen(font, v, feld) {
    v = String(v).normalize('NFC'); if (font.layout(v).glyphs.some(function (g) { return g.id === 0; })) return null;
    var platz = feld.breite - 4, g = feld.groesse || (feld.mehr ? 10 : Math.min(12, feld.hoehe * 0.72)), l, unten = feld.groesse ? feld.groesse : 6;
    for (; g >= unten - 0.01; g -= 0.5) {
      l = feld.mehr ? umbrechen(font, v, g, platz) : [v];
      if (l.every(function (x) { return breite(font, x, g) <= platz; }) && (!feld.mehr || l.length * g * 1.2 <= feld.hoehe + 2)) return l.map(function (x, i) { return zeile(font, x, g, 2, feld.mehr ? feld.hoehe - 2 - g * 0.95 - i * g * 1.2 : (feld.hoehe - g) / 2 + g * 0.24); }).join(' ');
    }
    return null;
  }
  // → Funktion für WohngeldAntrag.fuellen(…, zeichner). schrift: Bytes von NotoSans-Regular.ttf
  function zeichner(fontkit, schrift) { var font = fontkit.create(schrift); return function (v, feld) { return zeichnen(font, v, feld); }; }
  return { zeichner: zeichner };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Schriftzug;
