// PLZ -> Bundesland und Mietenstufe. Läuft in der App (offline, Daten sind fest eingebaut) und in Node (Tests).
// Daten: content/plz-data.json, erzeugt von tools/build-plz-data.js (Mietenstufen: Anlage WoGV; PLZ -> Ort/Kreis: GeoNames).
const Plz = (function () {
  var D = null;
  // Web-Datei (scripts/build.js): Die große PLZ-Liste (plz, kreise) liegt als gepackter Datenblock (id solo-daten-plz, ["deflate-raw", Länge, Base64])
  // in derselben Datei, wie Sprachen und Portalverbund. Beim Start kommt nur der kleine Teil (stand, bl, blNamen, gepackt: true); entpackt wird
  // synchron und ohne Netz bei der ersten Abfrage einer PLZ (Startgröße, Entscheidung David: Startgrenze 3 MB bleibt). App: ebenso gepackter Datenblock in index.html (seit 06.12.2026, Startgröße App-Paket). Tests in Node: volle Daten.
  var BLOCK = 'solo-daten-plz';
  function init(data) { D = data && (data.plz || data.gepackt) ? data : null; return !!D; }
  function available() { return !!D; }
  function entpackeBlock(text) {
    var j = JSON.parse(text);
    if (!Array.isArray(j)) return j;
    if (j[0] !== 'deflate-raw' || typeof j[2] !== 'string') return null;
    var bin = atob(j[2]), z = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) z[i] = bin.charCodeAt(i);
    /* global SprachLaden, Behoerden */
    var roh = typeof SprachLaden !== 'undefined' && SprachLaden.entpacke ? SprachLaden.entpacke(z, j[1]) : Behoerden._inflate(z);
    if (roh.length !== j[1]) throw new Error('Länge');
    return JSON.parse(new TextDecoder('utf-8').decode(roh));
  }
  // Spaltenform der Liste im Datenblock (Startgröße, 19.12.2026): gleiche Arten von Werten stehen beieinander und packen viel kleiner
  // (etwa 160 statt 224 KB). spalten() läuft nur beim Bau, ausSpalten() in der App; beides zusammen ergibt genau dieselben Daten (Test [plz-block]).
  function spalten(d) {
    var P = Object.keys(d.plz).sort(), s = { p: [], c: [], n: [], k: [], s: '', e: '', b: [], d: '', kreise: d.kreise, kreise27: d.stufen27.kreise }, v = 0, q = 0;
    P.forEach(function (p) {
      var diff = {}; (d.stufen27.plz[p] || []).forEach(function (x) { diff[x[0]] = x; });
      s.p.push(+p - v); v = +p; s.c.push(d.plz[p].length);
      d.plz[p].forEach(function (e, i) {
        s.n.push(e[0]); s.k.push(e[1] - q); q = e[1]; s.s += e[2] || 0; s.e += e[3]; s.b.push(e[4]);
        s.d += diff[i] ? String.fromCharCode(97 + (diff[i][1] || 0) * 2 + diff[i][2]) : '.';
      });
    });
    s.n = s.n.join('\n');
    return s;
  }
  function ausSpalten(s) {
    var plz = {}, d27 = {}, n = s.n.split('\n'), v = 0, q = 0, j = 0;
    s.p.forEach(function (dp, x) {
      v += dp; var p = ('0000' + v).slice(-5), l = plz[p] = [];
      for (var i = 0; i < s.c[x]; i++, j++) {
        q += s.k[j]; l.push([n[j], q, +s.s[j] || null, +s.e[j], s.b[j]]);
        if (s.d[j] !== '.') { var w = s.d.charCodeAt(j) - 97; (d27[p] = d27[p] || []).push([i, (w >> 1) || null, w & 1]); }
      }
    });
    return { plz: plz, kreise: s.kreise, stufen27: { plz: d27, kreise: s.kreise27 } };
  }
  function daten() {
    if (D && !D.plz && D.gepackt) {
      var el = typeof document !== 'undefined' && document.getElementById ? document.getElementById(BLOCK) : null, voll = null;
      try { voll = el ? entpackeBlock(el.textContent) : null; } catch (e) { voll = null; }
      if (voll && voll.kreise27) voll = ausSpalten(voll);
      if (voll && voll.plz && voll.kreise) {
        D.plz = voll.plz; D.kreise = voll.kreise; D.stufen27 = voll.stufen27;
        if (el.parentNode) el.parentNode.removeChild(el); // Inhalt liegt jetzt in D; Block nicht doppelt im Speicher halten
      }
    }
    return D && D.plz ? D : null;
  }
  function stufeLabel(s) { return s; }
  function short(name) { return String(name).split(',')[0]; }

  // Ergebnis für eine PLZ:
  //  null                       PLZ unbekannt oder keine 5 Ziffern
  //  { plz, bl, states, candidates: [{label, kreis, ags, stufe|null}], alternatives: [{label, kreis, stufe}], stufe, sure, ags }
  //  ags: amtlicher Kreisschlüssel (nur Bayern), wenn alle Orte der PLZ im selben Kreis liegen; sonst null
  //  candidates: Orte dieser PLZ. sure = true: alle haben dieselbe Mietenstufe, die App setzt sie selbst.
  //  Sonst fragt die App nach dem Wohnort. alternatives: größere Gemeinden desselben Kreises mit anderer Stufe, falls der Ort ein Ortsteil sein könnte (optionale Auswahl).
  //  orte: alle Gemeinden dieser Kreise (auch mit gleicher Stufe), um eine gewählte Alternative 2027 wiederzufinden
  //  ab27: true = Mietenstufen ab 1.1.2027 (Anlage zur WoGV in der Fassung der Wohngeldreform, BR-Drs. 738/26; D.stufen27 enthält nur die
  //  Unterschiede); ohne Angabe entscheidet neu27() nach dem heutigen Tag und dem Schalter in src/rules.js (Rules.wg27)
  function neu27(ab27) {
    if (ab27 !== undefined) return !!ab27;
    /* global Rules */
    var d = new Date();
    return typeof Rules !== 'undefined' && !!Rules.wg27 && Rules.wg27(d.getFullYear() + d.getMonth() / 12);
  }
  function lookup(plz, ab27) {
    var D = daten();
    if (!D) return null;
    var N = neu27(ab27) && D.stufen27 || null;
    var p = String(plz == null ? '' : plz).replace(/\s/g, '');
    if (!/^\d{5}$/.test(p) || !D.plz[p]) return null;
    var seen = {}, cands = [], alts = [], seenAlt = {}, states = [], orte = [];
    function add(label, kreis, stufe, ags) {
      var key = label + '|' + kreis + '|' + stufe;
      if (seen[key]) return; seen[key] = 1;
      cands.push({ label: label, kreis: kreis, ags: ags || null, stufe: stufe || null });
    }
    var diff = {}; (N && N.plz[p] || []).forEach(function (x) { diff[x[0]] = x; });
    D.plz[p].forEach(function (e0, nr) {
      var e = diff[nr] ? [e0[0], e0[1], diff[nr][1], diff[nr][2], e0[4]] : e0;
      var bl = D.bl[e[4]]; if (states.indexOf(bl) < 0) states.push(bl);
      var k = e[1] >= 0 ? D.kreise[e[1]] : null;
      add(e[0], k ? k.n : '', e[2], k ? k.ags : null);
      // Ort steht nicht einzeln in der Verordnung (kann Ortsteil einer größeren Gemeinde sein): Gemeinden des Kreises mit anderer Stufe als Alternativen
      if (!e[3] && k) (N && N.kreise[e[1]] || k.g).forEach(function (g) {
        var key = short(g[0]) + '|' + g[1];
        orte.push({ label: short(g[0]), kreis: k.n, stufe: g[1] });
        if (g[1] !== e[2] && !seenAlt[key]) { seenAlt[key] = 1; alts.push({ label: short(g[0]), kreis: k.n, stufe: g[1] }); }
      });
    });
    var stufen = [];
    cands.forEach(function (c) { if (stufen.indexOf(c.stufe) < 0) stufen.push(c.stufe); });
    var sure = stufen.length === 1 && stufen[0] !== null;
    var agsAll = []; cands.forEach(function (c) { if (agsAll.indexOf(c.ags) < 0) agsAll.push(c.ags); });
    return { plz: p, bl: states.length === 1 ? states[0] : '', states: states, candidates: cands, alternatives: alts, orte: orte, stufe: sure ? stufen[0] : null, sure: sure, ags: agsAll.length === 1 ? agsAll[0] : null };
  }
  // Gespeicherte Mietenstufe aus der Zeit vor 2027 (Vorgang, letzter Stand): Entspricht sie genau der alten Stufe des Orts, gilt ab 2027 die neue.
  // Eine selbst gewählte andere Stufe bleibt. Rückgabe { stufe, pick } oder null (nichts zu ändern). pick: Auswahl „Ort|Kreis|Stufe“ oder ''
  function umstellen27(plz, pick, stufe, ab27) {
    if (!stufe || !neu27(ab27) || (pick && marke27(plz, pick, ab27) === pick)) return null; // schon umgestellt oder 2027 selbst gewählt
    var a = lookup(plz, false), n = lookup(plz, true);
    if (!a || !n) return null;
    var key = function (c) { return c.label + '|' + c.kreis + '|' + c.stufe; };
    // Unter „größere Gemeinde“ gewählter Ort (Prüfrunde 9, A3, Test [r9-ort]): neue Stufe dieses Orts; nicht eindeutig → leer, neu fragen
    if (pick && a.orte.some(function (c) { return key(c) === pick; }) && !a.candidates.some(function (c) { return key(c) === pick; })) {
      var teil = pick.split('|'); if (teil[2] !== String(stufe)) return null; // Stufe danach selbst geändert
      var neu = []; n.orte.forEach(function (c) { if (c.label === teil[0] && c.kreis === teil[1] && neu.indexOf(c.stufe) < 0) neu.push(c.stufe); });
      var s = neu.length === 1 && neu[0] ? String(neu[0]) : '';
      return s === String(stufe) ? null : { stufe: s, pick: s ? teil[0] + '|' + teil[1] + '|' + s : '' };
    }
    var i = -1;
    a.candidates.forEach(function (c, k) { if (pick && key(c) === pick) i = k; });
    var ortA = a.sure ? a.candidates[0] : a.candidates[i]; if (!ortA) return null;
    var ortN = n.candidates.filter(function (c) { return c.label === ortA.label && c.kreis === ortA.kreis; })[0];
    if (a.sure && !n.sure) ortN = null; // bisher eine Stufe für die ganze PLZ, jetzt mehrere: neu fragen
    if (a.sure && n.sure) ortN = n.candidates[0];
    if (String(ortA.stufe) !== String(stufe) || (ortN && String(ortN.stufe) === String(stufe))) return null;
    return { stufe: ortN && ortN.stufe ? String(ortN.stufe) : '', pick: ortN && !n.sure ? key(ortN) : '' };
  }
  // Merker im Feld plzPick: '27' = Stufe ist schon nach der Anlage ab 2027 eingetragen (umgestellt, aus der PLZ oder selbst gewählt). Ohne ihn würde
  // jedes Laden die Stufe erneut „umstellen“ und eine eigene Wahl löschen (Opus-Prüfung 19.12.2026, Fund 1). Ein gültiger Ort ab 2027 bleibt stehen.
  function marke27(plz, pick, ab27) {
    if (!neu27(ab27)) return pick;
    var n = lookup(plz, true);
    return n && n.candidates.concat(n.orte).some(function (c) { return c.label + '|' + c.kreis + '|' + c.stufe === pick; }) ? pick : '27';
  }
  // Mietenstufe bis 31.12.2026 zur heutigen Stufe des Orts (für Wohngeld-Bescheide mit Datum vor 2027: § 41 Abs. 2 WoGG, Fund F3 der
  // Fable-Rechtsprüfung 19.12.2026). '' = nicht sicher bekannt (andere Stufe selbst gewählt oder Ort nicht eindeutig)
  function stufeAlt(plz, pick, stufe) {
    if (!stufe || !neu27()) return stufe ? String(stufe) : '';
    if (pick === '27') pick = '';
    var a = lookup(plz, false), n = lookup(plz);
    if (!a || !n) return '';
    var pass = function (c) { return (n.sure || !pick || c.label + '|' + c.kreis + '|' + c.stufe === pick) && String(c.stufe) === String(stufe); };
    var alt = [];
    var ort = pick && !n.candidates.some(function (c) { return c.label + '|' + c.kreis + '|' + c.stufe === pick; }) ? pick.split('|') : null;
    if (ort && n.orte.some(function (c) { return c.label + '|' + c.kreis + '|' + c.stufe === pick; })) { // Ort unter „größere Gemeinde“ gewählt
      if (ort[2] !== String(stufe)) return '';
      a.orte.forEach(function (c) { if (c.label === ort[0] && c.kreis === ort[1] && alt.indexOf(c.stufe) < 0) alt.push(c.stufe); });
      return alt.length === 1 && alt[0] ? String(alt[0]) : '';
    }
    n.candidates.filter(pass).forEach(function (c) { a.candidates.forEach(function (d) { if (d.label === c.label && d.kreis === c.kreis && alt.indexOf(d.stufe) < 0) alt.push(d.stufe); }); });
    return alt.length === 1 && alt[0] ? String(alt[0]) : '';
  }
  function blName(code) { if (!D) return ''; var i = D.bl.indexOf(code); return i >= 0 ? D.blNamen[i] : ''; }
  function blList() { return D ? D.bl.map(function (c, i) { return [c, D.blNamen[i]]; }) : []; }
  function info(ab27) {
    if (!D) return null;
    var w = neu27(ab27) && D.stand.wogv27;
    return w ? Object.assign({}, D.stand, { wogv: w }) : D.stand;
  }
  return { init: init, available: available, lookup: lookup, umstellen27: umstellen27, stufeAlt: stufeAlt, marke27: marke27, spalten: spalten, ausSpalten: ausSpalten, blName: blName, blList: blList, info: info };
})();
if (typeof module !== 'undefined') module.exports = Plz;
