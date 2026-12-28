// Welche offene Frage gehört zu welchem Feld im Formular? Nur für die Nummern in „Formular ansehen“ (src/formular-ansicht.js). Rein, ohne DOM, ohne Speicher.
// NIE zum Eintragen: Was ins Formular darf, sagt allein src/formulare-paket.js. Hier wird je offener Frage jede mögliche Antwort auf einer Kopie ausprobiert; die Felder, die sich dabei ändern, gehören zu ihr.
// Findet das für eine Frage kein Feld, steht sie ohne Nummer in der Liste. Test: test/test-formular-ansicht.js
var FormularStellen = (function () {
  'use strict';
  /* global FormularePaket, FragenVerzeichnis */
  var node = typeof module !== 'undefined' && typeof require === 'function', WAHL = 14; // Antworten je Frage
  function P() { return typeof FormularePaket !== 'undefined' ? FormularePaket : node ? require('./formulare-paket.js') : null; }
  function V() { return typeof FragenVerzeichnis !== 'undefined' ? FragenVerzeichnis : node ? require('./fragen/verzeichnis.js') : null; }
  function mit(e) { return Object.assign({}, e, { a: JSON.parse(JSON.stringify(e.a)), privat: JSON.parse(JSON.stringify(e.privat || { personen: {} })) }); }
  function wert(v, k) { return typeof v === 'function' ? v(k) : v; }
  function da(v) { return String(v == null ? '' : v).trim() !== ''; }

  // Mögliche Antworten auf eine Frage; bei Text, Zahl und Datum genügen Beispiele
  function moeglich(q, k) {
    var w = [], a = q.art, jahr = +String(k.tag).slice(0, 4), wahlen = function () { return (wert(q.wahl, k) || []).map(function (y) { return y[0]; }); };
    if (a === 'jn') w = ['ja', 'nein']; else if (a === 'stand') w = [true]; else if (a === 'wahl' || a === 'person') w = wahlen(); else if (a === 'mehr') w = wahlen().map(function (x) { return [x]; });
    else if (a === 'datum') w = ['03.02.' + (jahr - 36), '03.02.' + (jahr - 8), '03.02.' + (jahr - 1), '03.02.' + (jahr - 70), '03.02.' + (jahr + 1)]; else if (a === 'monat') w = ['02.' + (jahr - 1), '11.' + (jahr + 1)];
    else if (a === 'betrag') w = ['417,38', '0']; else if (a === 'zahl') w = ['7', '1', '43']; else if (a === 'text') w = ['Zzyx', '91054', 'deutsch', 'türkisch']; else if (a === 'liste') w = [[zeile(q, k, false)], [zeile(q, k, true)]];
    return w.length > WAHL ? w.slice(0, 8).concat(w.slice(8 - WAHL)) : w;
  }
  // Eine Zeile einer Liste. Was schon dasteht, bleibt
  function zeile(q, k, letzte) {
    var o = {}; try { o = Object.assign({}, (q.lies(k) || [])[0]); } catch (_) { o = {}; }
    Object.keys(q.felder || {}).forEach(function (f) { var u = q.felder[f], kk = Object.assign({}, k, { eintrag: o }), l; if (da(o[f]) || (u.wenn && !u.wenn(kk))) return; l = /^(ag)?plz$/i.test(f) ? ['91054'] : moeglich(u, kk); if (l.length) o[f] = l[letzte ? l.length - 1 : 0]; }); return o;
  }
  function geht(r, e) { return !P().passtNicht(e) && !P().offen(r, e).some(function (y) { return P().NICHT.test(y.grund || ''); }); }

  // → { offen: [{ x, felder: { Formular: [Kennung] } }], schritt() bis true }
  function beginnen(o) {
    var r = { T: o.T, N: o.N || V().fuer(o.T), tabellen: o.tabellen || [] }, e = mit(o.e), l = P().offen(r, e), aus = l.map(function (x) { return { x: x, felder: {} }; }), aufgaben = [], nr = 0;
    if (l.some(function (x) { return x.id === 'keinKind' || P().NICHT.test(x.grund || ''); })) return { offen: aus, schritt: function () { return true; } };
    // „Stimmt das noch?“ offen: Der Rechenteil trägt dann nur Festes ein. Ausprobiert wird mit bestätigten Angaben
    var istStand = function (x) { return (P().frage(r.T, x, r.tabellen) || {}).art === 'stand'; }, es = mit(e); for (var i = 0; i < 6; i++) { var st = P().offen(r, es).filter(istStand); if (!st.length) break; st.forEach(function (x) { try { P().antworten(r, es, x, true); } catch (_) { /* bleibt offen */ } }); } if (!geht(r, es)) es = mit(e);
    var basis = P().eintraege(r, es); aus.forEach(function (y) {
      if (istStand(y.x)) return; var q = P().frage(r.T, y.x, r.tabellen), w = []; try { w = q && q.setz ? moeglich(q, P().kontext(mit(es), y.x)) : []; } catch (_) { w = []; }
      w.forEach(function (v) { aufgaben.push(function () {
        var e1 = mit(es), neu; try { P().antworten(r, e1, y.x, v); if (!geht(r, e1)) return; neu = P().eintraege(r, e1); } catch (_) { return; }
        Object.keys(basis).forEach(function (f) { if (!neu[f]) return; var b = basis[f].feld, n = neu[f].feld, t = y.felder[f] || []; Object.keys(b).concat(Object.keys(n)).forEach(function (k) { if (b[k] !== n[k] && t.indexOf(k) < 0) t.push(k); }); if (t.length) y.felder[f] = t; });
      }); });
    });
    return { offen: aus, schritt: function () { if (nr >= aufgaben.length) return true; aufgaben[nr++](); return false; } };
  }
  function rechnen(o) { var l = beginnen(o); while (!l.schritt()) { /* in einem Zug (Tests) */ } return l.offen; }
  function uhr() { return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now(); }
  // In Stücken, damit das Handy dazwischen reagiert; gilt() false = verworfen (null)
  function langsam(o, gilt) { return new Promise(function (gut, schlecht) { var l = null, los = function () { if (!gilt()) { gut(null); return; } try { l = l || beginnen(o); var t = uhr(); while (uhr() - t < 24) if (l.schritt()) { gut(l.offen); return; } } catch (f) { schlecht(f); return; } setTimeout(los, 0); }; los(); }); }
  return { rechnen: rechnen, langsam: langsam };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FormularStellen;
