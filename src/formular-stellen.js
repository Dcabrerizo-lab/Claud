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
    // Zweiter Durchgang für Fragen ohne Feld: Manches Feld entsteht erst mit mehreren Antworten zusammen (Vor- und Nachname). Alle offenen Fragen derselben Person beantworten, dann noch einmal ohne diese eine: Der Unterschied gehört zu ihr
    var erste = function (e1, y) { var q = P().frage(r.T, y.x, r.tabellen), w = q && q.setz ? moeglich(q, P().kontext(e1, y.x)) : [], vor = JSON.stringify([e1.a, e1.privat]); for (var j = 0; j < Math.min(w.length, 3); j++) { try { P().antworten(r, e1, y.x, w[j]); if (geht(r, e1)) return; } catch (_) { /* nächste Antwort */ } var alt = JSON.parse(vor); e1.a = alt[0]; e1.privat = alt[1]; } };
    var zusammen = function (y) {
      if (istStand(y.x) || Object.keys(y.felder).length) return; var gr = aus.filter(function (z) { return z !== y && z.x.person === y.x.person && z.x.wer === y.x.wer && z.x.bei === y.x.bei && !istStand(z.x); }).slice(0, 24), ohne = mit(es); if (!gr.length) return;
      gr.forEach(function (z) { erste(ohne, z); }); var ganz = mit(ohne), a, b; try { erste(ganz, y); a = P().eintraege(r, ohne); b = P().eintraege(r, ganz); } catch (_) { return; }
      Object.keys(basis).forEach(function (f) { if (!a[f] || !b[f]) return; var t = Object.keys(b[f].feld).filter(function (k) { return a[f].feld[k] !== b[f].feld[k] && !(direkt[f] || {})[k]; }); if (t.length) y.felder[f] = t; }); // Felder, die eine andere Frage allein füllt, gehören dieser
    };
    var direkt = {}; aufgaben.push(function () { aus.forEach(function (y) { Object.keys(y.felder).forEach(function (f) { y.felder[f].forEach(function (k) { (direkt[f] = direkt[f] || {})[k] = true; }); }); }); });
    aus.forEach(function (y) { aufgaben.push(function () { zusammen(y); }); });
    return { offen: aus, schritt: function () { if (nr >= aufgaben.length) return true; aufgaben[nr++](); return false; } };
  }
  // Schon beantwortete Fragen (o.fragen: [{ key, x }]): Welche Felder ändern sich, wenn die Antwort anders lautet oder fehlt? Zum Antippen und Ändern (Auftrag David 28.12.2026, Stufe 3). Eingetragen wird auch hier nichts
  // Ein Text gehört nur zu der Frage, deren andere Antwort einen anderen Text hineinschreibt; dass er verschwindet, beweist nichts (Vorfragen). Konto, Nummern und Geschlecht kommen nie von einer Frage hier: ohne Tipp (Prüfer-Fund 30.12.2026)
  // Andere Fassungen einer Liste: in jeder Zeile je Angabe ein anderer Wert
  function zeilenAnders(q, k, v) {
    var l = []; if (q.art !== 'liste' || !Array.isArray(v)) return l; v.slice(0, 4).forEach(function (z, i) { Object.keys(q.felder || {}).forEach(function (f) { if (!da(z[f])) return; var kk = Object.assign({}, k, { eintrag: z }), m; try { m = /^(ag)?plz$/i.test(f) ? ['91054', '80331'] : moeglich(q.felder[f], kk); } catch (_) { return; } m.filter(function (x) { return JSON.stringify(x) !== JSON.stringify(z[f]); }).slice(0, 3).forEach(function (x) { var n = v.map(function (y) { return Object.assign({}, y); }); n[i][f] = x; l.push(n); }); }); }); return l;
  }
  function beantwortete(o) {
    var r = { T: o.T, N: o.N || V().fuer(o.T), tabellen: o.tabellen || [] }, e = mit(o.e), nr = 0, aufgaben = []; P().offen(r, e); var basis = P().eintraege(r, e), ohne = P().eintraege(r, Object.assign(mit(e), { privat: { personen: {} } })), eigen = function (f, k) { return !ohne[f] || ohne[f].feld[k] !== basis[f].feld[k]; }, aus = o.fragen.map(function (y) { return { key: y.key, x: y.x, felder: {} }; });
    aus.forEach(function (y) {
      var q = P().frage(r.T, y.x, r.tabellen), w = []; if (!q || !q.setz || !q.lies || q.art === 'stand') return; try { var k = P().kontext(mit(e), y.x), v = q.lies(k); w = [Array.isArray(v) ? [] : ''].concat(moeglich(q, k), zeilenAnders(q, k, v), q.art === 'text' && da(v) ? [v + ' Zzyx'] : []).filter(function (z) { return JSON.stringify(z) !== JSON.stringify(v); }); } catch (_) { return; }
      var ja = /^(jn|mehr|person)$/.test(q.art); // Ja/Nein und Ankreuzen schreiben keine Texte; sie verschieben höchstens, wer in welcher Zeile steht
      w.forEach(function (v) { aufgaben.push(function () {
        var e1 = mit(e), neu; try { P().antworten(r, e1, y.x, v); if (!geht(r, e1)) return; neu = P().eintraege(r, e1); } catch (_) { return; }
        Object.keys(basis).forEach(function (f) { if (!neu[f]) return; var b = basis[f].feld, n = neu[f].feld, t = y.felder[f] || []; Object.keys(b).forEach(function (k) { if (b[k] !== n[k] && t.indexOf(k) < 0 && !eigen(f, k) && (b[k] === 'X' || (!ja && da(n[k])))) t.push(k); }); if (t.length) y.felder[f] = t; });
      }); });
    });
    return { offen: aus, schritt: function () { if (nr >= aufgaben.length) return true; aufgaben[nr++](); return false; } };
  }
  function rechnen(o) { var l = o.fragen ? beantwortete(o) : beginnen(o); while (!l.schritt()) { /* in einem Zug (Tests) */ } return l.offen; }
  function uhr() { return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now(); }
  // In Stücken, damit das Handy dazwischen reagiert; gilt() false = verworfen (null)
  function langsam(o, gilt) { return new Promise(function (gut, schlecht) { var l = null, los = function () { if (!gilt()) { gut(null); return; } try { l = l || (o.fragen ? beantwortete(o) : beginnen(o)); var t = uhr(); while (uhr() - t < 24) if (l.schritt()) { gut(l.offen); return; } } catch (f) { schlecht(f); return; } setTimeout(los, 0); }; los(); }); }
  return { rechnen: rechnen, langsam: langsam };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FormularStellen;
