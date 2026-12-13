// Sprachen nur bei Bedarf laden (Entscheidung David 21.11.2026, „A“). Beim Start ist nur Deutsch vollständig da; von den anderen
// Sprachen kennt die App nur Name und Schreibrichtung (Schlüssel meta.*), damit die Sprachauswahl alle Sprachen zeigt.
// Die Texte selbst baut scripts/build.js aus src/lang/ (Dateien dort bleiben unverändert) und legt sie je nach Ausgabe ab:
//  - Web (eine HTML-Datei): jede Sprache als JSON-Datenblock (Skript-Element vom Typ application/json, id solo-sprache-xx) in derselben Datei.
//    Datenblöcke führt der Browser nicht aus (auch für die CSP kein Skript); geparst wird erst beim Wechsel, synchron, ohne Netz.
//    Seit dem Leistungs-Benchmark (01.12.2026) komprimiert (Deflate, Base64: ["deflate-raw", Länge, "…"]) und am Ende der Datei, nach den
//    Skripten: Die Datei ist nur noch etwa halb so groß, und die Startseite steht, bevor die Sprachen geladen sind. Entpackt wird hier
//    (entpacke, ohne Netz, synchron). Die beim Start gewählte Sprache wartet, bis die Seite fertig gelesen ist (laden).
//  - App (Android/iOS): jede Sprache als eigene Datei lang/xx.js im App-Paket (script-src 'self', kein Netz nötig).
//    Die beim Start gewählte Sprache wird noch vor src/app.js eingebunden (document.write, nur eigene Datei mit geprüftem Kürzel).
// Lädt eine Sprache nicht, zeigt die App Deutsch und einen kurzen Hinweis (src/app.js, setLang).
// SPRACH_QUELLE setzt der Build: 'eingebettet' (Web) oder 'datei' (App).
/* exported SprachLaden */
var SprachLaden = (function () {
  var quelle = typeof SPRACH_QUELLE !== 'undefined' ? SPRACH_QUELLE : 'eingebettet';
  var LISTE = Object.keys(I18N), geladen = { de: true }, warten = {};
  function gueltig(l) { return typeof l === 'string' && LISTE.indexOf(l) >= 0; }
  // von lang/xx.js aufgerufen (App) bzw. nach dem Parsen eines Datenblocks (Web)
  function dazu(l, o) {
    if (!gueltig(l) || !o || typeof o !== 'object' || typeof o['meta.name'] !== 'string') return false;
    I18N[l] = o; geladen[l] = true; return true;
  }
  // Deflate (RFC 1951) entpacken: kleine, schnelle Fassung mit Nachschlagetabellen; z = Bytes, n = Länge des Ergebnisses
  var LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  var DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  var CO = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function tabelle(len) { // Huffman-Tabelle: Index = Bits in Lesereihenfolge, Wert = Zeichen * 16 + Codelänge
    var max = 0, i, cnt = [], nx = [], code = 0;
    for (i = 0; i < 16; i++) cnt[i] = 0;
    for (i = 0; i < len.length; i++) { cnt[len[i]]++; if (len[i] > max) max = len[i]; }
    cnt[0] = 0; for (i = 1; i < 16; i++) { code = (code + cnt[i - 1]) << 1; nx[i] = code; }
    var t = new Int32Array(1 << max);
    for (i = 0; i < len.length; i++) {
      var l = len[i]; if (!l) continue;
      var c = nx[l]++, r = 0; for (var j = 0; j < l; j++) { r = (r << 1) | (c & 1); c >>= 1; }
      for (var k = r; k < t.length; k += 1 << l) t[k] = (i << 4) | l;
    }
    return { t: t, b: max };
  }
  var FEST = null;
  function entpacke(z, n) {
    var o = new Uint8Array(n), op = 0, ip = 0, bb = 0, bc = 0, i, fin, typ, L, D;
    // beschädigte Daten (über das Ende hinaus lesen): Fehler statt Endlosschleife (Prüfung 05.12.2026)
    function bits(k) { while (bc < k) { if (ip > z.length + 4) throw new Error('Deflate'); bb |= (z[ip++] | 0) << bc; bc += 8; } var v = bb & ((1 << k) - 1); bb >>>= k; bc -= k; return v; }
    function sym(T) { while (bc < T.b) { if (ip > z.length + 4) throw new Error('Deflate'); bb |= (z[ip++] | 0) << bc; bc += 8; } var e = T.t[bb & ((1 << T.b) - 1)], l = e & 15; if (!l) throw new Error('Deflate'); bb >>>= l; bc -= l; return e >> 4; }
    do {
      fin = bits(1); typ = bits(2);
      if (typ === 0) {
        var weg = bc & 7; bb >>>= weg; bc -= weg;
        var m = bits(16); bits(16);
        while (m--) o[op++] = bits(8);
        continue;
      }
      if (typ === 1) {
        if (!FEST) { var fl = [], fd = []; for (i = 0; i < 288; i++) fl[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8; for (i = 0; i < 30; i++) fd[i] = 5; FEST = [tabelle(fl), tabelle(fd)]; }
        L = FEST[0]; D = FEST[1];
      } else if (typ === 2) {
        var hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = [], lens = [], x, r, p;
        for (i = 0; i < 19; i++) cl[i] = 0;
        for (i = 0; i < hc; i++) cl[CO[i]] = bits(3);
        var CT = tabelle(cl);
        for (i = 0; i < hl + hd;) {
          x = sym(CT);
          if (x < 16) lens[i++] = x;
          else { p = x === 16 ? lens[i - 1] : 0; r = x === 16 ? 3 + bits(2) : x === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) lens[i++] = p; }
        }
        L = tabelle(lens.slice(0, hl)); D = tabelle(lens.slice(hl));
      } else throw new Error('Deflate');
      for (;;) {
        var s = sym(L);
        if (s < 256) { o[op++] = s; continue; }
        if (s === 256) break;
        s -= 257; var len = LB[s] + bits(LX[s]), dc = sym(D), q = op - DB[dc] - bits(DX[dc]);
        while (len--) o[op++] = o[q++];
      }
    } while (!fin);
    if (op !== n) throw new Error('Deflate: Länge');
    return o;
  }
  function utf8(b) {
    if (typeof TextDecoder !== 'undefined') return new TextDecoder('utf-8').decode(b);
    var s = '', i = 0, c;
    while (i < b.length) {
      c = b[i++];
      if (c > 127) {
        if (c < 224) c = ((c & 31) << 6) | (b[i++] & 63);
        else if (c < 240) c = ((c & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
        else { c = ((c & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63); c -= 0x10000; s += String.fromCharCode(0xd800 + (c >> 10)); c = 0xdc00 + (c & 1023); }
      }
      s += String.fromCharCode(c);
    }
    return s;
  }
  // Inhalt eines Datenblocks: ["deflate-raw", Länge, Base64] (komprimiert) oder das Sprachobjekt selbst (ältere Fassung)
  function blockLesen(text) {
    var j = JSON.parse(text);
    if (!Array.isArray(j)) return j;
    if (j[0] !== 'deflate-raw' || typeof j[2] !== 'string') return null;
    var bin = atob(j[2]), z = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) z[i] = bin.charCodeAt(i);
    return JSON.parse(utf8(entpacke(z, j[1])));
  }
  function ausBlock(l) {
    var el = document.getElementById('solo-sprache-' + l);
    if (!el) return false;
    try { if (!dazu(l, blockLesen(el.textContent))) return false; } catch (e) { return false; }
    if (el.parentNode) el.parentNode.removeChild(el); // Text liegt jetzt in I18N; Block nicht doppelt im Speicher halten
    return true;
  }
  // Ist die Sprache sofort benutzbar? Web: parst den Datenblock beim ersten Aufruf (synchron)
  // Nur Kürzel aus der festen Liste (Unabhängige Prüfung 21.11.2026): sonst gälte z. B. „constructor“ als geladen, weil es das an jedem Objekt gibt
  // Browser mit DecompressionStream („deflate-raw“): komprimierte Blöcke im Hintergrund entpacken (schneller, blockiert nicht);
  // dann ist eine Sprache erst nach laden() da. Ohne (ältere Browser, Tests): hier synchron entpacken.
  function nebenbei() {
    if (typeof DecompressionStream !== 'function' || typeof Response !== 'function' || typeof Blob !== 'function') return false;
    try { new DecompressionStream('deflate-raw'); return true; } catch (e) { return false; }
  }
  var NEBENBEI = null;
  function blockGepackt(l) { var el = document.getElementById('solo-sprache-' + l); return !!el && el.textContent.charAt(0) === '['; }
  function ausBlockNebenbei(l, fertig) {
    var el = document.getElementById('solo-sprache-' + l), j = null;
    try { j = el && JSON.parse(el.textContent); } catch (e) { j = null; }
    if (!j || !Array.isArray(j) || j[0] !== 'deflate-raw') return fertig(ausBlock(l));
    var strom;
    try {
      var bin = atob(j[2]), z = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) z[i] = bin.charCodeAt(i);
      strom = new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    } catch (e) { return fertig(ausBlock(l)); }
    new Response(strom).text().then(function (txt) {
      if (geladen[l] !== true) {
        if (!dazu(l, JSON.parse(txt))) throw new Error('Sprache');
        if (el.parentNode) el.parentNode.removeChild(el);
      }
      fertig(true);
    }).catch(function () { fertig(ausBlock(l)); });
  }
  // Einfache Sprache (Web): Texte stehen gepackt im Datenblock solo-daten-einfach am Dateiende und kommen erst beim ersten Gebrauch nach
  // I18N_EINFACH (synchron). true = vollständig da. Liest der Browser die Seite noch, false; nachher() läuft dann einmal, wenn sie fertig ist.
  var einfachFertig = quelle !== 'eingebettet', einfachWarten = null;
  function einfach(nachher) {
    if (einfachFertig || typeof document === 'undefined') return true;
    var el = document.getElementById('solo-daten-einfach');
    if (el) {
      try { var o = blockLesen(el.textContent); if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { I18N_EINFACH[k] = o[k]; }); } catch (e) { /* bleibt Standardtext */ }
      if (el.parentNode) el.parentNode.removeChild(el);
      einfachFertig = true; return true;
    }
    if (document.readyState !== 'loading') { einfachFertig = true; return true; } // kein Block (ältere Fassung): Texte stehen schon im Skript
    if (nachher && !einfachWarten) { einfachWarten = nachher; document.addEventListener('DOMContentLoaded', function () { var f = einfachWarten; einfachWarten = null; einfach(); f(); }); }
    return false;
  }
  function da(l) {
    if (!gueltig(l)) return false;
    if (geladen[l] === true) return true;
    if (quelle !== 'eingebettet') return false;
    if (NEBENBEI === null) NEBENBEI = nebenbei();
    if (NEBENBEI && blockGepackt(l)) return false; // laden() entpackt im Hintergrund
    return ausBlock(l);
  }
  // Lädt die Sprache (App: Datei lang/xx.js aus dem Paket); fertig(true|false) kommt immer, höchstens nach 15 Sekunden
  function laden(l, fertig) {
    var spaeter = function (ok) { setTimeout(function () { fertig(ok); }, 0); };
    if (da(l)) return spaeter(true);
    // Web: Die Datenblöcke stehen am Ende der Datei. Liest der Browser die Seite noch, auf das Ende warten (Startsprache);
    // so lange bleibt die Seite unsichtbar, damit nicht kurz Deutsch erscheint. Danach gibt es den Block oder nicht (Hinweis).
    if (gueltig(l) && quelle === 'eingebettet' && typeof document !== 'undefined' && document.readyState === 'loading') {
      if (warten[l]) { warten[l].push(fertig); return; }
      warten[l] = [fertig];
      var de = document.documentElement, vorher = de.style.visibility, fertigE = false;
      de.style.visibility = 'hidden';
      var weiter = function () {
        if (fertigE) return; fertigE = true;
        var ende = function (ok) {
          de.style.visibility = vorher;
          var w = warten[l]; delete warten[l];
          w.forEach(function (f) { f(ok); });
        };
        if (da(l)) ende(true); else ausBlockNebenbei(l, ende);
      };
      document.addEventListener('DOMContentLoaded', weiter);
      setTimeout(weiter, 15000);
      return;
    }
    if (gueltig(l) && quelle === 'eingebettet' && typeof document !== 'undefined') {
      if (warten[l]) { warten[l].push(fertig); return; }
      warten[l] = [fertig];
      ausBlockNebenbei(l, function (ok) { var w = warten[l]; delete warten[l]; w.forEach(function (f) { f(ok); }); });
      return;
    }
    if (!gueltig(l) || quelle !== 'datei') return spaeter(false);
    if (warten[l]) { warten[l].push(fertig); return; }
    warten[l] = [fertig];
    var s = document.createElement('script'), zu = false, uhr = null;
    var ende = function (ok) {
      if (zu) return; zu = true; clearTimeout(uhr);
      var w = warten[l]; delete warten[l];
      if (!geladen[l] && s.parentNode) s.parentNode.removeChild(s);
      w.forEach(function (f) { f(ok && !!geladen[l]); });
    };
    uhr = setTimeout(function () { ende(false); }, 15000);
    s.onload = function () { ende(true); };
    s.onerror = function () { ende(false); };
    s.src = 'lang/' + l + '.js';
    (document.head || document.documentElement).appendChild(s);
  }
  // Kurzer Hinweis, wenn eine Sprache nicht geladen werden konnte (die App zeigt dann Deutsch)
  function hinweis(l) {
    hinweisWeg();
    var p = document.createElement('p'), vor = document.getElementById('transNotice');
    p.id = 'sprachFehler'; p.className = 'notice info'; p.setAttribute('role', 'status');
    var name = I18N[l] && I18N[l]['meta.name'];
    p.textContent = (name ? name + ': ' : '') + 'Diese Sprache konnte gerade nicht geladen werden. Die App zeigt Deutsch. Bitte später noch einmal wählen. (Language could not be loaded – showing German.)';
    if (vor && vor.parentNode) vor.parentNode.insertBefore(p, vor);
    else { var a = document.getElementById('app') || document.body; a.insertBefore(p, a.firstChild); }
  }
  function hinweisWeg() { var p = document.getElementById('sprachFehler'); if (p && p.parentNode) p.parentNode.removeChild(p); }
  // App: Startsprache (wie detect() in src/app.js) vor src/app.js einbinden, damit die App gleich in dieser Sprache startet
  function startSprache() {
    try { var s = localStorage.getItem('lotse-lang'); if (gueltig(s)) return s; } catch (e) {}
    var n = (typeof navigator !== 'undefined' && navigator.languages && navigator.languages.length) ? navigator.languages : [(typeof navigator !== 'undefined' && navigator.language) || 'de'];
    for (var i = 0; i < n.length; i++) {
      var voll = String(n[i]).toLowerCase(), exakt = LISTE.filter(function (x) { return x.toLowerCase() === voll; })[0];
      if (exakt) return exakt;
      if (gueltig(voll.slice(0, 2))) return voll.slice(0, 2);
    }
    return 'de';
  }
  if (quelle === 'datei' && typeof document !== 'undefined' && document.readyState === 'loading') {
    var start = startSprache();
    if (start !== 'de' && gueltig(start) && /^[a-zA-Z-]+$/.test(start)) document.write('<' + 'script src="lang/' + start + '.js"><' + '/script>'); // zerlegt: kein Skript-Tag im Quelltext (Build-Prüfungen)
  }
  return { da: da, laden: laden, dazu: dazu, hinweis: hinweis, hinweisWeg: hinweisWeg, entpacke: entpacke, utf8: utf8, einfach: einfach, quelle: function () { return quelle; } };
})();
