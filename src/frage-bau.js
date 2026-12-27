// Baukasten für Fragen-Tabellen, deren Rechenteil seine Fragen als Liste FRAGEN führt (src/antrag-bogen.js): Landespflegegeld, Beratungs- und Prozesskostenhilfe, Änderung beim Jobcenter. Auftrag David 27.12.2026.
// Aus Liste und Wortlaut entstehen die Fragen (Form: docs/ANTRAGSFRAGEN.md), „Stimmen diese Angaben noch?“ und die Namen für „selbst eintragen“. Rechnet und speichert nichts selbst.
// Wortlaut: { Kürzel: [Frage an dich, Frage zu einer anderen Person ('' = gleich), Hilfe, { Wert: Text | [Text, Erklärung] }] }. {n} = Name der Person
var FrageBau = (function () {
  'use strict';
  /* global AntragBogen, FragenGemeinsam, WohngeldAntrag */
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
  // „Stimmen diese Angaben noch?“: jede beantwortete Frage mit ihrem eigenen Wortlaut (so gibt es keinen zweiten Text für dieselbe Sache). aendern(k) → [{ id, seite, person? }], fragen: eigene Tabelle; sonst die gemeinsame
  function stand(o) {
    var G = function () { return typeof FragenGemeinsam !== 'undefined' ? FragenGemeinsam : node ? require('./fragen/gemeinsam.js') : null; }, w = function (v, k) { return typeof v === 'function' ? v(k) : v; };
    var klar = function (q, k, v) {
      if (v === undefined || v === null || v === '') return ''; if (q.art === 'betrag') return txt(v) + ' €'; if (q.art === 'liste') return v.map(function (z) { var kk = Object.assign({}, k, { eintrag: z }); return Object.keys(q.felder).filter(function (f) { return !q.felder[f].wenn || q.felder[f].wenn(kk); }).map(function (f) { return klar(q.felder[f], kk, z[f]); }).filter(Boolean).join(', '); }).join('; ');
      return q.wahl ? [].concat(v).map(function (x) { var t = w(q.wahl, k).filter(function (y) { return y[0] === x; })[0]; return t ? t[1] : txt(x); }).join(', ') : txt(v);
    };
    return { art: 'stand', text: 'Stimmen diese Angaben noch?', hilfe: 'Hat sich etwas geändert, ändere es zuerst.', ersteMalStill: true, lies: function (k) { return !!o.lies(k); }, setz: o.setz, aendern: o.aendern,
      zeigt: function (k) { return o.aendern(k).map(function (x) { var q = o.fragen()[x.id] || G().fragen[x.id], p = x.person == null ? null : k.a.personen[x.person], kk = Object.assign({}, k, { x: x, i: x.person == null ? null : x.person, p: p, name: p ? txt(p.vor) || 'Diese Person' : '' }); return [w(q.text, kk), klar(q, kk, q.lies(kk))]; }).filter(function (z) { return z[1]; }); } };
  }
  // Bezeichnung eines Eintrags („zu lang“, „kein Feld“)
  function heisst(M, namen) { return function (k) { var s = txt(k); if (namen[s]) return namen[s]; var q = M.FRAGEN.filter(function (x) { return s === x.k || s.indexOf(x.k + '_') === 0; })[0]; return q ? q.name : 'Eine Angabe im Vordruck'; }; }
  // Zwei Fehler der amtlichen Dateien, die einen Eintrag im Ausdruck unlesbar machen, vor dem Füllen beheben (gefunden am Bild, 27.12.2026: Beratungshilfe Bayern, Erklärung für das Gericht):
  //  - Die Schrift der Felder ist nach MacRoman kodiert, eingetragen wird nach Windows-Art: „Müller“ stünde als „M¸ller“ da → Helvetica an dieser Stelle (die Schrift der Seite bleibt unberührt)
  //  - Feste Schriftgröße größer als das Feld: Der Text läge außerhalb → kleiner = { Feldname: Größe } an der Fassung
  function richten(L, bytes, fassung) {
    var N = L.PDFName, neu = 0; if (!fassung || !(fassung.kodierung || fassung.kleiner)) return Promise.resolve(bytes);
    return L.PDFDocument.load(new Uint8Array(bytes).slice(), { updateMetadata: false }).then(function (doc) {
      var af = doc.catalog.lookupMaybe(N.of('AcroForm'), L.PDFDict), dr = af && af.lookupMaybe(N.of('DR'), L.PDFDict), fo = dr && dr.lookupMaybe(N.of('Font'), L.PDFDict);
      if (fassung.kodierung && fo) fo.entries().forEach(function (x) { var f = fo.lookupMaybe(x[0], L.PDFDict), e = f && f.lookup(N.of('Encoding')); if (!(e instanceof L.PDFDict) || e.get(N.of('BaseEncoding')) !== N.of('MacRomanEncoding')) return; fo.set(x[0], doc.embedStandardFont(L.StandardFonts.Helvetica).ref); neu++; });
      if (fassung.kleiner) doc.context.enumerateIndirectObjects().forEach(function (x) { var d = x[1], t = d instanceof L.PDFDict && d.get(N.of('T')), da = t && d.get(N.of('DA')); if (!da || !t.decodeText || !da.decodeText || !Object.prototype.hasOwnProperty.call(fassung.kleiner, t.decodeText())) return; d.set(N.of('DA'), L.PDFString.of(da.decodeText().replace(/[\d.]+(\s+Tf)/, fassung.kleiner[t.decodeText()] + '$1'))); neu++; });
      return neu ? doc.save({ updateFieldAppearances: false }) : bytes;
    }, function () { return bytes; }); // nicht lesbar: Das Füllen meldet den Fehler
  }
  // Füllen wie in src/fragen/verzeichnis.js bogen(): w = { P: pdf.js, L: pdf-lib, zeichner }
  function fuellen(M) { return function (w, bytes, liste) { return richten(w.L, bytes, M.FASSUNGEN.filter(function (f) { return f.art === liste.art; })[0]).then(function (b) { return B().fuellen(w.P, w.L, W(), b, liste, M.FASSUNGEN, w.zeichner); }); }; }
  return { fuellen: fuellen, frage: frage, fragen: fragen, stand: stand, heisst: heisst, mitName: mitName, du: du, txt: txt };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FrageBau;
