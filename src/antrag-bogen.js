// Gemeinsamer Rechenteil für Anträge, deren Fragen als Tabelle vorliegen (src/uvg-antrag.js, src/but-antrag.js). Auftrag David 25.12.2026.
// Aus derselben Tabelle entstehen Einträge, fehlende Angaben, Von-Hand-Liste und Datenblatt. Dadurch kann keine Frage still verloren gehen:
//   gültig beantwortet → Eintrag; Pflichtfrage offen oder ungültig → fehlende(); „sofern bekannt“ offen → vonHand() als „offen:<k>“.
// Frage: { o: Bereich, id, gruppe, art, name, wenn(c), frei, wahl, vor }   k = Schlüssel der Antwort (vor + id)
//   art: t Text | d Datum bis heute | da Datum beliebig | dz Datum in der Zukunft | b Betrag | jn ja/nein | w eine Wahl | l mehrere (eine davon kann „keine“ heißen)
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
    if (f.art === 'dz') return K.datumLage(v, 'nach', tag); // geplanter Termin: ein vergangener wird neu gefragt
    if (f.art === 'd') return K.datumLage(v, 'vor', tag); if (f.art === 'da') return K.datum(v); if (f.art === 'b') return K.betrag(v);
    return txt(v);
  }
  var leer = function (w) { return Array.isArray(w) ? !w.length : !w; }, roh = function (v) { return Array.isArray(v) ? v.length > 0 : !!txt(v); };
  // c: Antworten je Bereich (c[f.o]) und alles, was wenn() braucht → [{ f, wert, lage: ok | fehlt | offen }]; nicht zutreffende Fragen kommen nicht vor
  function sammeln(fragen, c, tag) {
    return fragen.filter(function (f) { return !f.wenn || f.wenn(c); }).map(function (f) {
      var v = (c[f.o] || {})[f.id], w = wert(f, v, tag); return { f: f, wert: w, lage: !leer(w) ? 'ok' : (typeof f.frei === 'function' ? f.frei(c) : f.frei) && !roh(v) ? 'offen' : 'fehlt' }; // ungültig eingegeben: immer noch einmal fragen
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
  function anschrift(p) { var K = A(); if (((p || {}).jn || {}).keinWohnsitz === 'ja') return { str: '', ort: '' }; return { str: txt(p.str) && txt(p.nr) ? txt(p.str) + ' ' + txt(p.nr) : '', ort: K.plz(p.plz) && txt(p.ort) ? K.plz(p.plz) + ' ' + txt(p.ort) : '' }; }
  function deutsch(p) { return /^deutsch/i.test(txt(p.staat)); }

  // Manche amtliche Datei nennt für ihre Textfelder eine Schrift, die in ihr fehlt (Unterhaltsvorschuss Göppingen, „HeBo“), oder gar keine (Bildung und Teilhabe Heilbronn). Der Text stünde dann im Feld, wäre aber
  // in vielen Anzeigeprogrammen und beim Drucken unsichtbar. Vor dem Füllen: fehlende Schrift ergänzen (L = pdf-lib). Nichts fehlt → Datei unverändert
  // leeren: Felder, in die eine Stelle schon etwas gedruckt hat (Esslingen); merke: Liste, in die der alte Inhalt kommt
  function schriften(L, bytes, leeren, merke) {
    var N = L.PDFName;
    return L.PDFDocument.load(new Uint8Array(bytes).slice(), { updateMetadata: false }).then(function (doc) {
      var af = doc.catalog.lookupMaybe(N.of('AcroForm'), L.PDFDict); if (!af) return bytes;
      var dr = af.lookupMaybe(N.of('DR'), L.PDFDict); if (!dr) { dr = doc.context.obj({}); af.set(N.of('DR'), dr); } var fo = dr.lookupMaybe(N.of('Font'), L.PDFDict); if (!fo) { fo = doc.context.obj({}); dr.set(N.of('Font'), fo); }
      var fehlt = {}, da0 = af.get(N.of('DA')); if (!da0) { af.set(N.of('DA'), L.PDFString.of('/Helv 0 Tf 0 g')); if (!fo.has(N.of('Helv'))) fehlt.Helv = 1; }
      doc.context.enumerateIndirectObjects().forEach(function (x) { var d = x[1]; if (!(d instanceof L.PDFDict)) return; var da = d.get(N.of('DA')), m = da && da.decodeText && /\/([^\s/]+)\s+[\d.]+\s+Tf/.exec(da.decodeText()); if (m && !fo.has(N.of(m[1]))) fehlt[m[1]] = 1; });
      var geleert = 0;
      doc.context.enumerateIndirectObjects().forEach(function (x) { var d = x[1], t = d instanceof L.PDFDict && d.get(N.of('T')), v = t && d.get(N.of('V')); if (!v || !t.decodeText || !v.decodeText || (leeren || []).indexOf(t.decodeText()) < 0 || !txt(v.decodeText())) return; geleert++; if (merke) merke.push({ name: t.decodeText(), wert: txt(v.decodeText()) }); d.delete(N.of('V')); d.delete(N.of('AP')); });
      if (!Object.keys(fehlt).length && da0 && !geleert) return bytes;
      return Object.keys(fehlt).reduce(function (pr, k) { return pr.then(function () { return doc.embedFont(/Bo/.test(k) ? L.StandardFonts.HelveticaBold : L.StandardFonts.Helvetica); }).then(function (f) { fo.set(N.of(k), f.ref); }); }, Promise.resolve()).then(function () { return doc.save({ updateFieldAppearances: false }); });
    });
  }
  // Veränderliche Angaben gelten nur im Kalendermonat ihrer Bestätigung (wie src/kinderzuschlag-antrag.js)
  function frisch(stand, tag) { var s = String(stand || ''), t = String(tag || ''), r = /^\d{4}-\d{2}-\d{2}$/; return r.test(s) && r.test(t) && s <= t && s.slice(0, 7) === t.slice(0, 7); }
  function nur(o, fest) { var n = {}; fest.forEach(function (k) { if (o && o[k] !== undefined) n[k] = o[k]; }); return n; }
  // Prüfung nach dem Füllen (Tests): Schriften, die ein Feldtext nennt, die aber nicht in der Datei liegen → der Text wäre unsichtbar
  function ohneSchrift(L, bytes) {
    var N = L.PDFName;
    return L.PDFDocument.load(new Uint8Array(bytes).slice(), { updateMetadata: false }).then(function (doc) {
      var aus = [];
      doc.context.enumerateIndirectObjects().forEach(function (x) {
        var s = x[1]; if (!s.dict || s.dict.get(N.of('Subtype')) !== N.of('Form')) return; var t = ''; L.decodePDFRawStream(s).decode().forEach(function (c) { t += String.fromCharCode(c); }); if (!/^\/Tx BMC/.test(t)) return;
        var m = /\/(\S+) [\d.]+ Tf/.exec(t), r = s.dict.lookupMaybe(N.of('Resources'), L.PDFDict), f = r && r.lookupMaybe(N.of('Font'), L.PDFDict); if (m && !(f && f.has(N.of(m[1])))) aus.push(m[1]);
      });
      return aus;
    });
  }
  // Prüfung (Tests): Wie viele Feldtexte sind als Umrisse gezeichnet?
  function umrisse(L, bytes) {
    return L.PDFDocument.load(new Uint8Array(bytes).slice(), { updateMetadata: false }).then(function (doc) {
      return doc.context.enumerateIndirectObjects().filter(function (x) { var s = x[1]; if (!s.dict || s.dict.get(L.PDFName.of('Subtype')) !== L.PDFName.of('Form')) return false; var t = ''; L.decodePDFRawStream(s).decode().forEach(function (c) { t += String.fromCharCode(c); }); return /^\/Tx BMC/.test(t) && !/ Tj/.test(t) && (t.match(/ [cl](?= )/g) || []).length > 20; }).length;
    });
  }
  // Immer so füllen: P = pdf.js, L = pdf-lib, W = WohngeldAntrag (erkennt die Fassung und trägt ein).
  // liste.blatt: Namen, ohne die das Blatt wertlos ist → passt einer nicht, bleibt alles leer. liste.gruppen: Angaben, die nur zusammen gelten → ganz oder gar nicht.
  // Ergebnis wie W.fuellen, dazu geleert [{ name, wert }] und schriftUngeprueft. Unbekannte Datei: Fehler mit datenblatt = true
  // zeichner: Schriftzug.zeichner(…) für ı, ş, ł, Kyrillisch; die Schrift wird vorher ergänzt, die gezeichneten Umrisse entstehen danach und bleiben
  function fuellen(P, L, W, bytes, liste, fassungen, zeichner) {
    var merke = [], offen = false, leeren = fassungen.reduce(function (l, f) { return l.concat(f.vorbelegt || []); }, []);
    var teil = function (l) { l.art = liste.art; return l; };
    return Promise.resolve().then(function () { return schriften(L, bytes, leeren, merke); }).catch(function () { offen = true; merke = []; return bytes; }).then(function (b) {
      var lauf = function (l, weg) {
        return W.fuellen(P, b, l, fassungen, zeichner).then(function (r) {
          var blatt = liste.blatt && r.zuLang.some(function (k) { return liste.blatt.test(k); }), raus = blatt ? /^/ : null;
          var neu = l.filter(function (e) { return raus || (liste.gruppen || []).some(function (g) { return g.test(e.k) && r.zuLang.some(function (k) { return g.test(k); }); }); }).map(function (e) { return e.k; });
          if (neu.length) return lauf(teil(l.filter(function (e) { return neu.indexOf(e.k) < 0; })), weg.concat(neu));
          r.zuLang = weg.concat(r.zuLang); r.blattLeer = !l.length; r.geleert = merke; r.schriftUngeprueft = offen; return r;
        });
      };
      return lauf(liste, []);
    }).catch(function (e) { if (e && /^(fassung|land|kaputt|nichtLeer|feld|nurApp)$/.test(e.code)) e.datenblatt = true; throw e; });
  }
  // Aus dem Füll-Ergebnis für vonHand()
  function nachFuellen(r) { return r ? (r.zuLang || []).map(function (k) { return 'zuLang:' + k; }).concat((r.ohneFeld || []).map(function (k) { return 'feld:' + k; }), r.blattLeer ? ['datenblatt'] : [], r.geleert && r.geleert.length ? ['geleert'] : [], r.schriftUngeprueft ? ['druckPruefen'] : []) : []; }

  var GEHEIM = 'bleibt leer: geheim, erst mit dem Jugendamt klären';
  return { GEHEIM: GEHEIM, schriften: schriften, ohneSchrift: ohneSchrift, umrisse: umrisse, frisch: frisch, nur: nur, nachFuellen: nachFuellen, fuellen: fuellen, txt: txt, frage: frage, wert: wert, sammeln: sammeln, eintraege: eintraege, klartext: klartext, zeilen: zeilen, gleicherName: gleicherName, konto: konto, anschrift: anschrift, deutsch: deutsch };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AntragBogen;
