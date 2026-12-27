// Baukasten für Fragen-Tabellen, deren Rechenteil seine Fragen als Liste FRAGEN führt (src/antrag-bogen.js): Landespflegegeld, Beratungs- und Prozesskostenhilfe, Änderung beim Jobcenter. Auftrag David 27.12.2026.
// Aus Liste und Wortlaut entstehen die Fragen (Form: docs/ANTRAGSFRAGEN.md), „Stimmen diese Angaben noch?“ und die Namen für „selbst eintragen“. Rechnet und speichert nichts selbst.
// Wortlaut: { Kürzel: [Frage an dich, Frage zu einer anderen Person ('' = gleich), Hilfe, { Wert: Text | [Text, Erklärung] }] }. {n} = Name der Person
var FrageBau = (function () {
  'use strict';
  /* global AntragBogen, WohngeldAntrag */
  var node = typeof module !== 'undefined' && typeof require === 'function', B = function () { return typeof AntragBogen !== 'undefined' ? AntragBogen : node ? require('./antrag-bogen.js') : null; }, W = function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('./wohngeld-antrag.js') : null; };
  var ART = { jn: 'jn', w: 'wahl', l: 'mehr', t: 'text', d: 'datum', da: 'datum', dz: 'datum', b: 'betrag', z: 'liste' };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  function mitName(t, n) { return n && n !== 'Diese Person' ? t.replace(/\{n\}/g, n) : t.replace(/(von|bei|mit|zu) \{n\}/g, '$1 dieser Person').replace(/\{n\}/g, function (m, stelle) { return stelle ? 'diese Person' : 'Diese Person'; }); }
  function du(ich, andere) { return function (k) { return k.i && andere ? mitName(andere, txt(k.name)) : ich; }; }
  function wahl(q, t) { return function (k) { var w = typeof q.wahl === 'function' ? q.wahl(k) : q.wahl, b = (t || [])[3] || {}; return Object.keys(w).map(function (x) { var y = b[x] || w[x]; return Array.isArray(y) ? [x].concat(y) : [x, y]; }); }; }
  // ort(k, q): das Objekt, in dem die Antwort liegt
  function frage(q, t, ort) {
    var f = { art: ART[q.art], text: du(t[0], t[1]), hilfe: t[2] || '', lies: function (k) { return ort(k, q)[q.id]; }, setz: function (k, v) { ort(k, q)[q.id] = v; } };
    if (q.wahl) f.wahl = wahl(q, t); if (q.felder) { f.felder = q.felder; f.neu = q.neu; f.max = q.max; } if (q.frei) f.frei = true; return f;
  }
  // → { fragen, freiwillig } zu M.FRAGEN
  function fragen(M, T, ort) {
    var aus = { fragen: {}, freiwillig: {} };
    M.FRAGEN.forEach(function (q) { if (!T[q.k]) return; var f = frage(q, T[q.k], ort); aus.fragen[q.k] = f; if (q.frei) aus.freiwillig[q.k] = Object.assign({ seite: q.gruppe, bereich: '', id: q.k }, f); });
    return aus;
  }
  // „Stimmen diese Angaben noch?“: zeilen(k) → [{ gruppe, name, wert }] aus dem Blatt, damit nichts fehlt, was im Antrag steht
  function stand(o) {
    return { art: 'stand', text: 'Stimmen diese Angaben noch?', hilfe: 'Hat sich etwas geändert, ändere es zuerst.', ersteMalStill: true, lies: function (k) { return !!o.lies(k); }, setz: o.setz, aendern: o.aendern,
      zeigt: function (k) { var da = {}; return o.zeilen(k).filter(function (z) { return txt(z.wert); }).map(function (z) { return [z.name, txt(z.wert)]; }).filter(function (z) { var s = z.join('|'); if (da[s]) return false; da[s] = true; return true; }); } };
  }
  // Bezeichnung eines Eintrags („zu lang“, „kein Feld“)
  function heisst(M, namen) { return function (k) { var s = txt(k); if (namen[s]) return namen[s]; var q = M.FRAGEN.filter(function (x) { return s === x.k || s.indexOf(x.k + '_') === 0; })[0]; return q ? q.name : 'Eine Angabe im Vordruck'; }; }
  // Füllen wie in src/fragen/verzeichnis.js bogen(): w = { P: pdf.js, L: pdf-lib, zeichner }
  function fuellen(M) { return function (w, bytes, liste) { return B().fuellen(w.P, w.L, W(), bytes, liste, M.FASSUNGEN, w.zeichner); }; }
  return { fuellen: fuellen, frage: frage, fragen: fragen, stand: stand, heisst: heisst, mitName: mitName, du: du, txt: txt };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FrageBau;
