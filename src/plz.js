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
  function daten() {
    if (D && !D.plz && D.gepackt) {
      var el = typeof document !== 'undefined' && document.getElementById ? document.getElementById(BLOCK) : null, voll = null;
      try { voll = el ? entpackeBlock(el.textContent) : null; } catch (e) { voll = null; }
      if (voll && voll.plz && voll.kreise) {
        D.plz = voll.plz; D.kreise = voll.kreise;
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
  function lookup(plz) {
    var D = daten();
    if (!D) return null;
    var p = String(plz == null ? '' : plz).replace(/\s/g, '');
    if (!/^\d{5}$/.test(p) || !D.plz[p]) return null;
    var seen = {}, cands = [], alts = [], seenAlt = {}, states = [];
    function add(label, kreis, stufe, ags) {
      var key = label + '|' + kreis + '|' + stufe;
      if (seen[key]) return; seen[key] = 1;
      cands.push({ label: label, kreis: kreis, ags: ags || null, stufe: stufe || null });
    }
    D.plz[p].forEach(function (e) {
      var bl = D.bl[e[4]]; if (states.indexOf(bl) < 0) states.push(bl);
      var k = e[1] >= 0 ? D.kreise[e[1]] : null;
      add(e[0], k ? k.n : '', e[2], k ? k.ags : null);
      // Ort steht nicht einzeln in der Verordnung (kann Ortsteil einer größeren Gemeinde sein): Gemeinden des Kreises mit anderer Stufe als Alternativen
      if (!e[3] && k) k.g.forEach(function (g) {
        var key = short(g[0]) + '|' + g[1];
        if (g[1] !== e[2] && !seenAlt[key]) { seenAlt[key] = 1; alts.push({ label: short(g[0]), kreis: k.n, stufe: g[1] }); }
      });
    });
    var stufen = [];
    cands.forEach(function (c) { if (stufen.indexOf(c.stufe) < 0) stufen.push(c.stufe); });
    var sure = stufen.length === 1 && stufen[0] !== null;
    var agsAll = []; cands.forEach(function (c) { if (agsAll.indexOf(c.ags) < 0) agsAll.push(c.ags); });
    return { plz: p, bl: states.length === 1 ? states[0] : '', states: states, candidates: cands, alternatives: alts, stufe: sure ? stufen[0] : null, sure: sure, ags: agsAll.length === 1 ? agsAll[0] : null };
  }
  function blName(code) { if (!D) return ''; var i = D.bl.indexOf(code); return i >= 0 ? D.blNamen[i] : ''; }
  function blList() { return D ? D.bl.map(function (c, i) { return [c, D.blNamen[i]]; }) : []; }
  function info() { return D ? D.stand : null; }
  return { init: init, available: available, lookup: lookup, blName: blName, blList: blList, info: info };
})();
if (typeof module !== 'undefined') module.exports = Plz;
