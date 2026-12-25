// Gemeinsamer Rechenteil für Anträge, deren Fragen als Tabelle vorliegen (src/uvg-antrag.js, src/but-antrag.js). Auftrag David 25.12.2026.
// Aus derselben Tabelle entstehen Einträge, fehlende Angaben, Von-Hand-Liste und Datenblatt. Dadurch kann keine Frage still verloren gehen:
//   gültig beantwortet → Eintrag; Pflichtfrage offen oder ungültig → fehlende(); „sofern bekannt“ offen → vonHand() als „offen:<k>“.
// Frage: { o: Bereich, id, gruppe, art, name, wenn(c), frei, wahl, vor }   k = Schlüssel der Antwort (vor + id)
//   art: t Text | d Datum bis heute | da Datum beliebig | b Betrag | jn ja/nein | w eine Wahl | l mehrere (eine davon kann „keine“ heißen)
//   wahl: { wert: Text }. Kreuz-Schlüssel: <k>_ja, <k>_nein, <k>_<wert>
var AntragBogen = (function () {
  'use strict';
  /* global Akte */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  var JN = { ja: 'ja', nein: 'nein' }, ALLEIN = /^(keine|weissnicht|unbekannt)$/; // schließt jede andere Antwort aus
  function frage(o, id, gruppe, art, name, mehr) { var f = { o: o, id: id, gruppe: gruppe, art: art, name: name }; Object.keys(mehr || {}).forEach(function (x) { f[x] = mehr[x]; }); f.k = (f.vor || '') + id; return f; }

  // Gültige Antwort oder '' bzw. [] (nichts wird geraten oder still korrigiert)
  function wert(f, v, tag) {
    var K = A();
    if (f.art === 'jn') return JN[v] || '';
    if (f.art === 'w') return typeof v === 'string' && Object.prototype.hasOwnProperty.call(f.wahl, v) ? v : '';
    if (f.art === 'l') { var l = Array.isArray(v) ? v : [], g = Object.keys(f.wahl).filter(function (x) { return l.indexOf(x) >= 0; }); return g.length === l.length && !(g.length > 1 && g.some(function (x) { return ALLEIN.test(x); })) ? g : []; }
    if (f.art === 'd') return K.datumLage(v, 'vor', tag); if (f.art === 'da') return K.datum(v); if (f.art === 'b') return K.betrag(v);
    return txt(v);
  }
  var leer = function (w) { return Array.isArray(w) ? !w.length : !w; }, roh = function (v) { return Array.isArray(v) ? v.length > 0 : !!txt(v); };
  // c: Antworten je Bereich (c[f.o]) und alles, was wenn() braucht → [{ f, wert, lage: ok | fehlt | offen }]; nicht zutreffende Fragen kommen nicht vor
  function sammeln(fragen, c, tag) {
    return fragen.filter(function (f) { return !f.wenn || f.wenn(c); }).map(function (f) {
      var v = (c[f.o] || {})[f.id], w = wert(f, v, tag); return { f: f, wert: w, lage: !leer(w) ? 'ok' : f.frei && !roh(v) ? 'offen' : 'fehlt' }; // ungültig eingegeben: immer noch einmal fragen
    });
  }
  function eintraege(l) {
    var aus = [];
    l.forEach(function (x) { if (x.lage !== 'ok') return; if (/^(jn|w)$/.test(x.f.art)) { if (!(x.f.ohneKreuz || []).some(function (y) { return y === x.wert; })) aus.push({ k: x.f.k + '_' + x.wert }); } else if (x.f.art === 'l') x.wert.forEach(function (y) { if ((x.f.ohneKreuz || []).indexOf(y) < 0) aus.push({ k: x.f.k + '_' + y }); }); else aus.push({ k: x.f.k, wert: x.wert }); });
    return aus;
  }
  function klartext(x) { if (x.lage !== 'ok') return ''; if (x.f.art === 'jn') return x.wert; if (x.f.art === 'w') return x.f.wahl[x.wert]; if (x.f.art === 'l') return x.wert.map(function (y) { return x.f.wahl[y]; }).join('; '); return x.wert + (x.f.art === 'b' ? ' €' : ''); }
  function zeilen(l, gruppen) { return l.map(function (x) { var z = { gruppe: gruppen[x.f.gruppe] || x.f.gruppe, name: x.f.name, wert: klartext(x) }; if (x.lage === 'fehlt') z.fehlt = true; if (x.lage === 'offen') z.offen = true; return z; }); }
  // Name im Vergleich ohne Reihenfolge und Komma: „Müller, Jan“ = „Jan Müller“
  function gleicherName(i, p) { var t = function (s) { return txt(s).toLowerCase().split(/[\s,]+/).filter(Boolean).sort().join(' '); }; return !!t(i) && t(i) === t(txt(p.vor) + ' ' + txt(p.nach)); }
  // Konto → { iban, eigen, inhaber (Person im Haushalt mit genau diesem Namen), name }; null = kein gültiges Konto
  function konto(a, pr) { var n = A().iban((pr || {}).iban), i = txt((pr || {}).inhaber), l = a.personen || []; if (!n) return null; var eigen = !i || gleicherName(i, l[0] || {}), t = l.filter(function (p) { return gleicherName(i, p); }); return { iban: n, eigen: eigen, name: i, inhaber: !eigen && t.length === 1 ? t[0] : null }; }
  function anschrift(p) { var K = A(); return { str: txt(p.str) && txt(p.nr) ? txt(p.str) + ' ' + txt(p.nr) : '', ort: K.plz(p.plz) && txt(p.ort) ? K.plz(p.plz) + ' ' + txt(p.ort) : '' }; }
  function deutsch(p) { return /^deutsch/i.test(txt(p.staat)); }

  // Manche amtliche Datei nennt für ihre Textfelder eine Schrift, die in ihr fehlt (Unterhaltsvorschuss Göppingen, „HeBo“). Der Text stünde dann im Feld, wäre aber
  // in vielen Anzeigeprogrammen und beim Drucken unsichtbar. Vor dem Füllen: fehlende Schrift ergänzen (L = pdf-lib). Nichts fehlt → Datei unverändert
  function schriften(L, bytes) {
    var N = L.PDFName;
    return L.PDFDocument.load(new Uint8Array(bytes).slice(), { updateMetadata: false }).then(function (doc) {
      var af = doc.catalog.lookupMaybe(N.of('AcroForm'), L.PDFDict); if (!af) return bytes;
      var dr = af.lookupMaybe(N.of('DR'), L.PDFDict); if (!dr) { dr = doc.context.obj({}); af.set(N.of('DR'), dr); } var fo = dr.lookupMaybe(N.of('Font'), L.PDFDict); if (!fo) { fo = doc.context.obj({}); dr.set(N.of('Font'), fo); }
      var fehlt = {};
      doc.context.enumerateIndirectObjects().forEach(function (x) { var d = x[1]; if (!(d instanceof L.PDFDict)) return; var da = d.get(N.of('DA')), m = da && da.decodeText && /\/([^\s/]+)\s+[\d.]+\s+Tf/.exec(da.decodeText()); if (m && !fo.has(N.of(m[1]))) fehlt[m[1]] = 1; });
      if (!Object.keys(fehlt).length) return bytes;
      return Object.keys(fehlt).reduce(function (pr, k) { return pr.then(function () { return doc.embedFont(/Bo/.test(k) ? L.StandardFonts.HelveticaBold : L.StandardFonts.Helvetica); }).then(function (f) { fo.set(N.of(k), f.ref); }); }, Promise.resolve()).then(function () { return doc.save({ updateFieldAppearances: false }); });
    });
  }
  // Immer so füllen: P = pdf.js, L = pdf-lib, W = WohngeldAntrag (erkennt die Fassung und trägt ein)
  function fuellen(P, L, W, bytes, liste, fassungen) { return schriften(L, bytes).then(function (b) { return W.fuellen(P, b, liste, fassungen); }, function () { return W.fuellen(P, bytes, liste, fassungen); }); }

  return { schriften: schriften, fuellen: fuellen, txt: txt, frage: frage, wert: wert, sammeln: sammeln, eintraege: eintraege, klartext: klartext, zeilen: zeilen, gleicherName: gleicherName, konto: konto, anschrift: anschrift, deutsch: deutsch };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AntragBogen;
