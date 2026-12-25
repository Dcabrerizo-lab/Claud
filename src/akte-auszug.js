// Auszug der Haushaltsakte (lotse.akte) für eine Weitergabe. Auftrag David 25.12.2026. Rein, ohne DOM, ohne Abhängigkeiten.
// Aufenthalt: Ohne eigenen Haken fehlt alles, was etwas darüber sagt, in allen Anträgen, auch „Asylbewerberleistungen“ als Einkommen oder Nachweis. Rekursiv nach Schlüsselnamen, damit ein neuer Antrag nicht durchrutscht.
//   Fragen, die jede Person ohne deutschen Pass bekommt (Schlüssel wie aufenthalt, duldung, asylblg), fallen unabhängig von der Antwort weg: Dass sie offen sind, verrät nichts.
//   Verrät dagegen erst die ANTWORT etwas (rf.leistung = 'asylblg', freier Text „Ausländerbehörde“), fällt der ganze Abschnitt dieses Antrags weg. Sonst zeigte die Lücke genau das Weggelassene.
var AkteAuszug = (function () {
  'use strict';
  var AUF_FELD = /asyl|aufenthalt|duldung|gestattung|einreise|kostenzusage|dritterzahlt|aussiedler|^seit15$|^asl$/i;
  var AUF_WERT = /asyl|duldung|geduldet|gestattung|aufenthalts(erlaubnis|titel|status|recht)|niederlassungserlaubnis|ausl(ä|ae)nder(beh|amt)|abschieb|fiktionsbesch|ankunftsnachweis|fl(ü|ue)chtling|aussiedler|bleiberecht|grenz(ü|ue)bertritt|ausweisersatz|25\s*\(?(abs(atz|\.)?\s*)?[45]\)?\s*aufenth|§\s*2[2-5]\s*(abs|a\b)|\bbamf\b/i;
  var MERKER = /^(personenStand|gefragt|gesehen)$/;
  function istObj(o) { return !!o && typeof o === 'object'; }
  function kopie(o) { return JSON.parse(JSON.stringify(o)); }
  // Alle Felder; tun(Objekt, Schlüssel, Wert, Weg) → true = Feld weg. Von hinten, damit Listen stimmen. → Zahl der entfernten Felder
  function gehe(o, weg, tun) {
    var n = 0; Object.keys(o).reverse().forEach(function (k) { var v = o[k], w = weg.concat(k); if (tun(o, k, v, w)) { if (Array.isArray(o)) o.splice(+k, 1); else delete o[k]; n++; } else if (istObj(v)) n += gehe(v, w, tun); }); return n;
  }
  // Abschnitt, zu dem ein Weg gehört: a.rf …, personen[2].but …
  function abschnitt(w) { return w[0] === 'personen' ? w.slice(0, 3) : w.slice(0, 1); }
  function aufenthalt(a) {
    var n = 0, ab = {}, rest = function (w) { return !MERKER.test(w[0]); }; delete a.fragenEntwurf;
    ['personenStand', 'gefragt', 'gesehen'].forEach(function (t) { if (istObj(a[t])) gehe(a[t], [t], function (o, k, v) { var id = istObj(v) ? String(v.id || '') : typeof v === 'string' ? v : ''; return (!Array.isArray(o) && AUF_FELD.test(k)) || AUF_FELD.test(id) || AUF_WERT.test(id); }); }); // welche Frage beantwortet ist
    n += gehe(a, [], function (o, k, v, w) { return rest(w) && !Array.isArray(o) && AUF_FELD.test(k); });
    gehe(a, [], function (o, k, v, w) { if (rest(w) && typeof v === 'string' && AUF_WERT.test(v)) ab[JSON.stringify(abschnitt(w))] = true; return false; });
    Object.keys(ab).forEach(function (s) { var w = JSON.parse(s), o = a; w.slice(0, -1).forEach(function (k) { o = o[k]; }); delete o[w[w.length - 1]]; n++; }); return n;
  }
  return { ohneAufenthalt: function (a) { var b = kopie(a); if (istObj(b)) delete b.erzeugt; /* Prüfzahlen der Formulare gehören zu diesem Gerät */ aufenthalt(b); return b; }, hatAufenthalt: function (a) { return istObj(a) && aufenthalt(kopie(a)) > 0; }, AUF_FELD: AUF_FELD, AUF_WERT: AUF_WERT };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AkteAuszug;
