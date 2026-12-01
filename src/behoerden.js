// Zuständige Stelle mit Anschrift (Bayern). Läuft in der App (Daten fest eingebaut, offline) und in Node (Tests).
// Daten: content/behoerden-bayern.json, erzeugt von tools/build-behoerden.js (jede Anschrift mit Quelle und Abrufdatum).
// Schlüssel ist der amtliche Kreisschlüssel (z. B. 09572), den src/plz.js aus der Postleitzahl ermittelt.
// Die ersten drei Ziffern sind der Regierungsbezirk (091 Oberbayern ... 097 Schwaben).
// Bundesweit (D.pvog, content/behoerden-pvog.json aus tools/build-behoerden-pvog.js): Stelle je Gemeinde aus dem amtlichen Portalverbund
// (PVOG). Schlüssel dann der 12-stellige Regionalschlüssel der Gemeinde (ARS, z. B. 095720121121); ein 5-stelliger Kreisschlüssel reicht,
// wenn alle Gemeinden des Kreises dieselbe Stelle haben. Mehrdeutige Einträge fehlen in den Daten (dann keine Angabe).
const Behoerden = (function () {
  var D = null;
  function init(data) { D = data && data.kreise ? data : null; return !!D; }
  function available() { return !!D; }
  var has = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };

  // Welche Stelle ist für welche Leistung zuständig (Bayern). abt: Fachbereich, wie er im Anschreiben steht.
  //  kreis:   Landratsamt oder kreisfreie Stadt
  //           - Wohngeld (Bayerisches Staatsministerium für Wohnen, Bau und Verkehr)
  //           - Grundsicherung im Alter und bei Erwerbsminderung: örtlicher Träger der Sozialhilfe
  //           - Unterhaltsvorschuss: Jugendamt (in Bayern bei Landkreisen und kreisfreien Städten)
  //           - Bildung und Teilhabe bei Wohngeld oder Kinderzuschlag (§ 6b BKGG)
  //           - Wohnberechtigungsschein (wbs): Wohnungsamt der kreisfreien Stadt; Bayern: Landratsamt, aber nur in Landkreisen ohne Große Kreisstadt
  //             oder Große Delegationsgemeinde (D.wbsAusnahme, BayernPortal), sonst keine Anschrift. Andere Länder: nur kreisfreie Städte
  //             (Landkreise ohne Anschrift). Berlin/Hamburg: Bezirksämter, keine Angabe.
  //  jobcenter: Grundsicherungsgeld (SGB II), Jobcenter des Wohnorts
  //  zbfs:    Zentrum Bayern Familie und Soziales, Regionalstelle des Regierungsbezirks (Blindengeld, Schwerbehindertenrecht)
  //  bezirk:  Bezirk als überörtlicher Träger der Eingliederungshilfe (Art. 66a AGSG)
  //  fk:      Familienkasse Bayern Nord oder Süd nach Wohnort (§ 13 BKGG, § 72 EStG)
  //  fest:    eine Anschrift für alle (Rundfunkbeitrag; Bayerisches Landespflegegeld: Landesamt für Pflege, nurBY = nicht für Wohnorte außerhalb Bayerns)
  var ZUST = {
    wohngeld: { typ: 'kreis', abt: 'Wohngeldstelle' },
    gsa: { typ: 'kreis', abt: 'Sozialamt, Grundsicherung im Alter und bei Erwerbsminderung' },
    // Hilfe zum Lebensunterhalt außerhalb von Einrichtungen: örtlicher Träger der Sozialhilfe wie bei der Grundsicherung (§ 97 Abs. 1 SGB XII;
    // in Bayern die Landkreise und kreisfreien Städte als örtliche Träger; in Einrichtungen kann der Bezirk zuständig sein)
    hlu: { typ: 'kreis', abt: 'Sozialamt, Hilfe zum Lebensunterhalt' },
    uvg: { typ: 'kreis', abt: 'Jugendamt, Unterhaltsvorschussstelle' },
    but: { typ: 'kreis', abt: 'Bildung und Teilhabe' },
    wbs: { typ: 'kreis', abt: 'Wohnungsamt', wbs: true },
    ggeld: { typ: 'jobcenter', abt: '' },
    blindengeld: { typ: 'zbfs', abt: 'Blindengeld' },
    ausweis: { typ: 'zbfs', abt: 'Schwerbehindertenrecht' },
    eingl: { typ: 'bezirk', abt: 'Eingliederungshilfe' },
    arbeit: { typ: 'bezirk', abt: 'Eingliederungshilfe, Budget für Arbeit' },
    kindergeld: { typ: 'fk', abt: '' },
    kiz: { typ: 'fk', abt: 'Kinderzuschlag' },
    kgBeh: { typ: 'fk', abt: '' },
    elterngeld: { typ: 'zbfs', abt: 'Elterngeldstelle' },
    hzp: { typ: 'bezirk', abt: 'Hilfe zur Pflege' },
    blh: { typ: 'bezirk', abt: 'Blindenhilfe' },
    asylblg: { typ: 'kreis', abt: 'Leistungen nach dem Asylbewerberleistungsgesetz' },
    rundfunk: { typ: 'fest', key: 'beitragsservice' },
    lpg: { typ: 'fest', key: 'landesamtPflege', nurBY: true }
  };

  function stelle(e, abt) {
    if (!e) return null;
    // anschrift: für Briefe (Postanschrift, wenn vorhanden); haus: Hausanschrift für Besuche, nur wenn sie abweicht
    var haus = e.haus && e.anschrift && e.haus.join('|') !== e.anschrift.join('|') ? e.haus : null;
    return { name: e.name, abt: abt || e.abt || '', anschrift: e.anschrift || null, haus: haus, web: e.web || '', quelle: e.quelle || '', stand: e.stand || '' };
  }

  // Ergebnis: { name, abt, anschrift: [Zeilen] | null, web, quelle, stand } oder null (keine Angabe, unbekannter Ort oder nicht Bayern)
  // Stelle aus dem Portalverbund: ars 12-stellig (Gemeinde) oder 5-stellig (Kreis, nur wenn im Kreis einheitlich)
  var PV_ID = { arbeit: 'eingl' }; // Budget für Arbeit: Träger der Eingliederungshilfe (§ 61 SGB IX)
  // Daten erst bei Bedarf: In der Web-Datei liegen sie als gepackter Datenblock (id solo-daten-behoerden, scripts/build.js), der beim Start
  // nicht geparst wird. In Node (Tests) kommen sie direkt als D.pvog.
  var PV_BLOCK = 'solo-daten-behoerden';
  // App (Android/iOS): eigene Datei im Paket, angekündigt per <meta name="solo-behoerden-pvog">; einmalig synchron aus dem Paket gelesen
  // (lokal, ohne Netz; die Abfrage der Stelle ist synchron).
  function pvBlock() { return typeof document !== 'undefined' && document.getElementById ? document.getElementById(PV_BLOCK) : null; }
  function pvMeta() { return typeof document !== 'undefined' && document.querySelector ? document.querySelector('meta[name="solo-behoerden-pvog"]') : null; }
  function pvDatei(m) {
    var url = m && m.getAttribute('content');
    if (!url || !/^daten\/[a-z-]+\.json$/.test(url) || typeof XMLHttpRequest === 'undefined') return null;
    try { var x = new XMLHttpRequest(); x.open('GET', url, false); x.send(null); return x.status === 200 || x.status === 0 ? JSON.parse(x.responseText) : null; } catch (e) { return null; }
  }
  // Web-Datei: Datenblock solo-daten-behoerden deflate-komprimiert und Base64-kodiert, spart rund 70 % der Dateigröße.
  // Kleines Entpacken nach RFC 1951 (synchron, ohne Bibliothek; Huffman-Dekodierung wie zlib „puff“).
  var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  var LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  var DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  function inflate(inp) {
    var pos = 0, buf = 0, cnt = 0, out = new Uint8Array(inp.length * 6), n = 0;
    function bits(k) { while (cnt < k) { if (pos >= inp.length) throw new Error('Ende'); buf |= inp[pos++] << cnt; cnt += 8; } var v = buf & ((1 << k) - 1); buf >>>= k; cnt -= k; return v; }
    function put(b) { if (n >= out.length) { var o2 = new Uint8Array(out.length * 2); o2.set(out); out = o2; } out[n++] = b; }
    function baue(len, m) {
      var h = { c: new Array(16).fill(0), s: [] }, offs = [0, 0], i;
      for (i = 0; i < m; i++) h.c[len[i]]++;
      h.c[0] = 0;
      for (i = 1; i < 16; i++) offs[i + 1] = offs[i] + h.c[i];
      for (i = 0; i < m; i++) if (len[i]) h.s[offs[len[i]]++] = i;
      return h;
    }
    function dek(h) {
      var code = 0, first = 0, index = 0;
      for (var l = 1; l < 16; l++) { code |= bits(1); var c = h.c[l]; if (code - c < first) return h.s[index + (code - first)]; index += c; first += c; first <<= 1; code <<= 1; }
      throw new Error('Code');
    }
    function block(lh, dh) {
      for (;;) {
        var sym = dek(lh);
        if (sym < 256) put(sym);
        else if (sym === 256) return;
        else {
          sym -= 257; var len = LB[sym] + bits(LE[sym]), d = dek(dh), dist = DB[d] + bits(DE[d]);
          if (dist > n) throw new Error('Abstand');
          for (var j = 0; j < len; j++) put(out[n - dist]);
        }
      }
    }
    var fest = null, last;
    do {
      last = bits(1); var typ = bits(2), i;
      if (typ === 0) {
        buf = 0; cnt = 0; var L = inp[pos] | (inp[pos + 1] << 8); pos += 4;
        for (i = 0; i < L; i++) put(inp[pos++]);
      } else if (typ === 1) {
        if (!fest) { var fl = []; for (i = 0; i < 288; i++) fl[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8; var fd = []; for (i = 0; i < 30; i++) fd[i] = 5; fest = [baue(fl, 288), baue(fd, 30)]; }
        block(fest[0], fest[1]);
      } else if (typ === 2) {
        var nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15], cl = new Array(19).fill(0);
        for (i = 0; i < nc; i++) cl[ORD[i]] = bits(3);
        var ch = baue(cl, 19), lens = [];
        while (lens.length < nl + nd) {
          var sy = dek(ch);
          if (sy < 16) lens.push(sy);
          else { var rep = sy === 16 ? 3 + bits(2) : sy === 17 ? 3 + bits(3) : 11 + bits(7), val = sy === 16 ? lens[lens.length - 1] : 0; while (rep--) lens.push(val); }
        }
        block(baue(lens.slice(0, nl), nl), baue(lens.slice(nl), nd));
      } else throw new Error('Typ');
    } while (!last);
    return out.subarray(0, n);
  }
  function ausBase64(t) {
    var b = atob(String(t).replace(/\s+/g, '')), u = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return u;
  }
  // Block: ["deflate-raw", Länge, Base64] (wie die gepackten Sprachblöcke) oder unkomprimiertes JSON
  function ausBlock(el) {
    var j = JSON.parse(el.textContent);
    if (!Array.isArray(j)) return j;
    if (j[0] !== 'deflate-raw' || typeof j[2] !== 'string') return null;
    var roh = inflate(ausBase64(j[2]));
    if (roh.length !== j[1]) throw new Error('Länge');
    return JSON.parse(new TextDecoder('utf-8').decode(roh));
  }
  function pvDaten() {
    if (!D) return null;
    if (D.pvog === undefined) {
      var el = pvBlock();
      try { D.pvog = el ? ausBlock(el) : pvDatei(pvMeta()); } catch (e) { D.pvog = null; }
      if (el && el.parentNode) el.parentNode.removeChild(el); // Text liegt jetzt in D.pvog
    }
    return D.pvog && D.pvog.k ? D.pvog : null;
  }
  function pvog(id, ars) {
    var P = pvDaten(), l = has(PV_ID, id) ? PV_ID[id] : id, a = String(ars || '');
    if (!P || !P.k || !/^\d{5}(\d{7})?$/.test(a)) return null;
    var K = P.k[a.slice(0, 5)], v;
    if (!K || !K.d) return null;
    if (a.length === 12) v = K.g && has(K.g, a.slice(5)) && has(K.g[a.slice(5)], l) ? K.g[a.slice(5)][l] : K.d[l];
    else {
      // nur Kreis bekannt: Angabe nur, wenn keine Gemeinde des Kreises abweicht
      if (K.g) for (var g in K.g) if (has(K.g, g) && has(K.g[g], l)) return null;
      v = K.d[l];
    }
    // -2: Portalverbund zeigt, dass der Kreis hier nicht sicher zuständig ist (tools/build-behoerden-pvog.js) → kein Rückfall auf den Kreis
    if (v === -2) return { kein: true };
    var e = typeof v === 'number' && v >= 0 ? P.o[v] : null;
    if (!e) return null;
    return { name: e[0], abt: ZUST[id].abt, anschrift: e[1], haus: e[2] || null, web: e[3] || '', quelle: 'https://servicesuche.bund.de', quelleArt: 'pvog', stand: P.stand && P.stand.abgerufen || '' };
  }
  // Gemeinde (ARS) zu PLZ und Ort aus der PLZ-Liste (Plz.lookup: label, ags = Kreis); null, wenn nicht nötig oder nicht eindeutig
  function gemeinde(plz, ort, kreis) {
    var P = pvDaten(), m = P && P.p && has(P.p, String(plz)) ? P.p[String(plz)] : null, v = null;
    if (!m) return null;
    if (has(m, '*')) v = m['*']; else if (ort != null && has(m, String(ort))) v = m[String(ort)];
    if (!v) return null;
    if (v.length === 12) return !kreis || v.slice(0, 5) === kreis ? v : null;
    return kreis && /^\d{5}$/.test(kreis) ? kreis + v : null;
  }
  // Ergebnis wie fuerKreis; ags darf auch der 12-stellige Gemeindeschlüssel sein. Bayern: geprüfte Landesdaten zuerst, Portalverbund
  // nur für Lücken. Andere Länder: Portalverbund zuerst (genauer, je Gemeinde), sonst die bisherigen Kreisangaben.
  function fuer(id, ags) {
    if (!D || !has(ZUST, id)) return null;
    var a = ags == null ? '' : String(ags), kreis = a.length === 12 ? a.slice(0, 5) : a;
    if (ZUST[id].typ === 'fest' || ZUST[id].typ === 'fk') return fuerKreis(id, kreis || ags);
    var pv;
    if (kreis.slice(0, 2) === '09') { pv = fuerKreis(id, kreis) || pvog(id, a); return pv && pv.kein ? null : pv; }
    pv = pvog(id, a);
    if (pv) return pv.kein ? null : pv;
    return fuerKreis(id, kreis || ags);
  }
  function fuerKreis(id, ags) {
    if (!D || !has(ZUST, id)) return null;
    var z = ZUST[id];
    if (z.typ === 'fest') return z.nurBY && ags && String(ags).slice(0, 2) !== '09' ? null : stelle(D.fest && D.fest[z.key], '');
    // Jobcenter außerhalb Bayerns: nur einzeln belegte Fälle (D.jobcenterDE), sonst keine Angabe
    if (z.typ === 'jobcenter' && ags && !has(D.kreise, ags)) return D.jobcenterDE && has(D.jobcenterDE, ags) ? stelle(D.jobcenterDE[ags], z.abt) : null;
    // Familienkasse außerhalb Bayerns: nur Länder mit genau einer Familienkasse (D.fkLand, Quelle arbeitsagentur.de); sonst keine Angabe
    if (z.typ === 'fk' && ags && !has(D.kreise, ags)) {
      var fl = D.fkLand && D.fkLand[String(ags).slice(0, 2)];
      return fl && D.familienkasseDE && has(D.familienkasseDE, fl) ? stelle(D.familienkasseDE[fl], z.abt) : null;
    }
    // Außerhalb Bayerns (Daten „de“): kreisfreie Städte für alle Leistungen der Kreisebene, Landkreise für die Grundsicherung
    // im Alter und für Wohngeld. Wohngeld liegt in manchen Ländern bei Städten oder Gemeinden; dann gilt der Antrag beim Kreis
    // trotzdem als gestellt und wird weitergeleitet (§ 16 Abs. 2 SGB I) – daher Anschrift des Kreises mit Hinweis (weiter).
    // Jugendamt (Unterhaltsvorschuss) und Bildung und Teilhabe bleiben ohne Anschrift (teils eigene Ämter großer Städte).
    if (ags && !has(D.kreise, ags) && D.de && has(D.de.kreise, ags)) {
      var e = D.de.kreise[ags];
      if (z.typ !== 'kreis' || (e.typ !== 'stadt' && id !== 'gsa' && id !== 'hlu' && id !== 'wohngeld')) return null;
      // Anschrift nur aus amtlicher Quelle (Impressum der Behörde). Aus Wikipedia übernommene Anschriften zeigt die App nicht (Projektregel: jede
      // Anschrift braucht eine amtliche Quelle; Prüfung Richtigkeit 21.11.2026) – dann nur Name und Website der Behörde (beh.ohneAdr).
      // Am 21.11.2026 wurden die 60 früheren Wikipedia-Anschriften gegen die Website der Behörde geprüft: 47 mit Impressum/Kontaktseite als
      // Quelle (bestätigt oder korrigiert), 13 weiter ohne Anschrift (Website nicht abrufbar). Liste: docs/PRUEFLISTE.md, Zeile beh-de.
      // Großkunden-PLZ oder Postfach (z. B. „48127 Münster“) erscheinen so, wie die Behörde sie als Postanschrift nennt (auch einzeilig).
      var amtlich = e.quelleArt === 'impressum';
      return { name: e.name, abt: z.abt, anschrift: amtlich && e.anschrift || null, haus: null, web: e.web || '', quelle: amtlich ? e.quelle || '' : 'Wikidata', quelleArt: amtlich ? 'impressum' : '', stand: amtlich ? e.stand || '' : '',
        weiter: id === 'wohngeld' && e.typ !== 'stadt' };
    }
    if (!ags || !has(D.kreise, ags)) return null;
    var rb = String(ags).slice(0, 3);
    if (z.wbs && Number(String(ags).slice(3)) > 70) {
      // Landkreis (Kreisschlüssel ab 71): Landratsamt nur, wenn die Liste der Ausnahmen vorliegt und der Kreis nicht darin steht
      return D.wbsAusnahme && D.wbsAusnahme.kreise && !has(D.wbsAusnahme.kreise, ags) ? stelle(D.kreise[ags], 'Wohnberechtigungsschein') : null;
    }
    if (z.typ === 'kreis') return stelle(D.kreise[ags], z.abt);
    if (z.typ === 'jobcenter') return has(D.jobcenter, ags) ? stelle(D.jobcenter[ags], z.abt) : null;
    if (z.typ === 'zbfs') return has(D.zbfs, rb) ? stelle(D.zbfs[rb], z.abt) : null;
    if (z.typ === 'bezirk') return has(D.bezirke, rb) ? stelle(D.bezirke[rb], z.abt) : null;
    if (z.typ === 'fk') { var fk = D.fkZuordnung && D.fkZuordnung[ags]; return fk && has(D.familienkasse, fk) ? stelle(D.familienkasse[fk], z.abt) : null; }
    return null;
  }
  // Hinweis statt Anschrift, wenn die Quelle keine eindeutige Stelle nennt: { key, p } oder null
  function hinweis(id, ags) {
    if (!D || !has(ZUST, id) || ZUST[id].typ !== 'fk' || !ags) return null;
    if (String(ags).length === 12) ags = String(ags).slice(0, 5);
    if ((D.fkUnklar || []).indexOf(ags) < 0) return null;
    var n = D.familienkasse || {};
    return { key: 'beh.fkUnklar', p: { nord: n.nord ? n.nord.anschrift.join(', ') : '', sued: n.sued ? n.sued.anschrift.join(', ') : '', tel: D.fkTelefon || '' } };
  }
  // Braucht die Leistung den Wohnort (Kreis), um eine Stelle zu nennen?
  function brauchtKreis(id) { return has(ZUST, id) && ZUST[id].typ !== 'fest'; }
  function ids() { return Object.keys(ZUST); }
  function info() { return D ? D.stand : null; }
  function bundesweit() { return !!(D && (D.pvog === undefined ? pvBlock() || pvMeta() : D.pvog && D.pvog.k)); }
  return { _inflate: inflate, init: init, available: available, fuer: fuer, hinweis: hinweis, gemeinde: gemeinde, bundesweit: bundesweit, ids: ids, brauchtKreis: brauchtKreis, info: info };
})();
if (typeof module !== 'undefined') module.exports = Behoerden;
