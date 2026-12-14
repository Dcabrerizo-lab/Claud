/* Ergänzung für ältere WebViews (Store-App, js/s0.js – läuft vor allen anderen Skripten).
 * Anlass: Issue #356 (14.12.2026) – auf Android 7 und 9 mit WebView Chrome 69 stürzten Check, Mein Ordner und Weitergabe ab
 * („Object.fromEntries is not a function“, „globalThis is not defined“).
 * Kleinste unterstützte Umgebung: Android minSdk 24 (app/android/variables.gradle) mit WebView ab Chrome 69 (so im Emulator-Abbild
 * API 24 und 28, android-alt.yml), iOS 15 (Safari 15). Syntax schreibt esbuild für diese Ziele um (scripts/build-app.js, ZIEL_ALT);
 * fehlende Laufzeit-Funktionen ergänzt diese Datei. Nur setzen, was fehlt; vorhandene Funktionen bleiben unberührt.
 * Welche Funktionen der Code nutzen darf, prüft test/test-alt-webview.js (Marke [alt-webview]) an den gebauten Dateien.
 * Bewusst ES5-Syntax: muss auch dann laufen, wenn die Umgebung noch älter ist. */
(function () {
  'use strict';
  var G = typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : Function('return this')();
  function setze(obj, name, fn) {
    if (!obj || typeof obj[name] === 'function') return;
    try { Object.defineProperty(obj, name, { value: fn, writable: true, configurable: true, enumerable: false }); } catch (e) { obj[name] = fn; }
  }
  // globalThis (Chrome 71, Safari 12.1)
  if (typeof G.globalThis === 'undefined') {
    try { Object.defineProperty(G, 'globalThis', { value: G, writable: true, configurable: true, enumerable: false }); } catch (e) { G.globalThis = G; }
  }
  // Object.fromEntries (Chrome 73)
  setze(Object, 'fromEntries', function fromEntries(liste) {
    if (liste == null) throw new TypeError('Object.fromEntries: kein iterierbarer Wert');
    var o = {};
    var setzeEintrag = function (e) {
      if (Object(e) !== e) throw new TypeError('Object.fromEntries: Eintrag ist kein Objekt');
      // wie CreateDataPropertyOrThrow: auch Schlüssel wie „__proto__“ werden eigene Eigenschaften
      Object.defineProperty(o, e[0], { value: e[1], writable: true, enumerable: true, configurable: true });
    };
    if (typeof Symbol === 'function' && typeof liste[Symbol.iterator] === 'function') {
      var it = liste[Symbol.iterator](), s;
      while (!(s = it.next()).done) setzeEintrag(s.value);
    } else {
      for (var i = 0; i < liste.length; i++) setzeEintrag(liste[i]);
    }
    return o;
  });
  // Object.hasOwn (Chrome 93, Safari 15.4)
  setze(Object, 'hasOwn', function hasOwn(o, k) {
    if (o == null) throw new TypeError('Object.hasOwn: kein Objekt');
    return Object.prototype.hasOwnProperty.call(Object(o), k);
  });
  // String.prototype.matchAll (Chrome 73): wie im Standard nur mit g-Flag bei regulären Ausdrücken
  setze(String.prototype, 'matchAll', function matchAll(re) {
    if (this == null) throw new TypeError('String.prototype.matchAll: kein Text');
    var s = String(this), r;
    if (re instanceof RegExp) {
      if (re.flags.indexOf('g') < 0) throw new TypeError('String.prototype.matchAll: regulärer Ausdruck ohne g-Flag');
      r = new RegExp(re.source, re.flags);
      r.lastIndex = re.lastIndex;
    } else {
      r = new RegExp(re == null ? 'undefined' : re, 'g');
    }
    var fertig = false;
    var it = {
      next: function () {
        if (fertig) return { value: undefined, done: true };
        var m = r.exec(s);
        if (m === null) { fertig = true; return { value: undefined, done: true }; }
        if (m[0] === '') {
          // leerer Treffer: eine Stelle weiter, bei u-Flag um ein ganzes Zeichen (Ersatzpaar), wie AdvanceStringIndex
          var li = r.lastIndex, c = s.charCodeAt(li);
          r.lastIndex = li + (r.unicode && c >= 0xD800 && c <= 0xDBFF && li + 1 < s.length && s.charCodeAt(li + 1) >= 0xDC00 && s.charCodeAt(li + 1) <= 0xDFFF ? 2 : 1);
        }
        return { value: m, done: false };
      }
    };
    if (typeof Symbol === 'function' && Symbol.iterator) it[Symbol.iterator] = function () { return this; };
    return it;
  });
  // String.prototype.replaceAll (Chrome 85, Safari 13.1)
  setze(String.prototype, 'replaceAll', function replaceAll(suche, ersatz) {
    if (this == null) throw new TypeError('String.prototype.replaceAll: kein Text');
    if (suche instanceof RegExp) {
      if (suche.flags.indexOf('g') < 0) throw new TypeError('String.prototype.replaceAll: regulärer Ausdruck ohne g-Flag');
      return String(this).replace(suche, ersatz);
    }
    // wie im Standard: alle Fundstellen (leerer Suchtext: vor jedem Zeichen und am Ende), Ersatzmuster $$ $& $` $'
    var s = String(this), t = String(suche), fn = typeof ersatz === 'function', e = fn ? '' : String(ersatz);
    var schritt = Math.max(t.length, 1), stellen = [], k = s.indexOf(t, 0);
    while (k !== -1) { stellen.push(k); k = k + schritt > s.length ? -1 : s.indexOf(t, k + schritt); }
    var out = '', ende = 0;
    for (var i = 0; i < stellen.length; i++) {
      var p = stellen[i];
      out += s.slice(ende, p) + (fn ? String(ersatz(t, p, s)) : e.replace(/\$([$&`'])/g, function (x, c) { return c === '$' ? '$' : c === '&' ? t : c === '`' ? s.slice(0, p) : s.slice(p + t.length); }));
      ende = p + t.length;
    }
    return out + s.slice(ende);
  });
  // Array.prototype.at, String.prototype.at (Chrome 92, Safari 15.4)
  function at(n) {
    var o = Object(this), len = o.length >>> 0, k = Math.trunc(Number(n)) || 0;
    if (k < 0) k += len;
    if (k < 0 || k >= len) return undefined;
    return typeof this === 'string' || this instanceof String ? String(this).charAt(k) : o[k];
  }
  setze(Array.prototype, 'at', at);
  setze(String.prototype, 'at', at);
  // Array.prototype.findLast / findLastIndex (Chrome 97, Safari 15.4)
  setze(Array.prototype, 'findLastIndex', function findLastIndex(fn, dies) {
    var o = Object(this);
    for (var i = (o.length >>> 0) - 1; i >= 0; i--) if (fn.call(dies, o[i], i, o)) return i;
    return -1;
  });
  setze(Array.prototype, 'findLast', function findLast(fn, dies) {
    var o = Object(this);
    for (var i = (o.length >>> 0) - 1; i >= 0; i--) if (fn.call(dies, o[i], i, o)) return o[i];
    return undefined;
  });
  // Promise.allSettled (Chrome 76, Safari 13)
  if (typeof Promise === 'function') {
    setze(Promise, 'allSettled', function allSettled(liste) {
      var P = this;
      return P.all(Array.prototype.map.call(Array.from(liste), function (p) {
        return P.resolve(p).then(function (v) { return { status: 'fulfilled', value: v }; }, function (g) { return { status: 'rejected', reason: g }; });
      }));
    });
  }
  // queueMicrotask (Chrome 71)
  if (typeof G.queueMicrotask !== 'function' && typeof Promise === 'function') {
    G.queueMicrotask = function (fn) { Promise.resolve().then(fn).catch(function (e) { setTimeout(function () { throw e; }); }); };
  }
  // Blob.prototype.text / arrayBuffer (Chrome 76, Safari 14): über FileReader
  if (typeof Blob === 'function' && typeof FileReader === 'function') {
    var lies = function (blob, art) {
      return new Promise(function (ok, fehler) {
        var r = new FileReader();
        r.onload = function () { ok(r.result); };
        r.onerror = function () { fehler(r.error); };
        if (art === 'text') r.readAsText(blob, 'utf-8'); else r.readAsArrayBuffer(blob);
      });
    };
    setze(Blob.prototype, 'text', function text() { return lies(this, 'text'); });
    setze(Blob.prototype, 'arrayBuffer', function arrayBuffer() { return lies(this, 'buffer'); });
  }
  // replaceChildren (Chrome 86, Safari 14) für Element, Document, DocumentFragment
  // wie im Standard: erst alle Argumente in ein Fragment (Knoten, sonst Text), dann die alten Kinder entfernen, dann einfügen
  var ersetzeKinder = function replaceChildren() {
    var knoten = this, doc = knoten.ownerDocument || knoten, frag = doc.createDocumentFragment();
    for (var i = 0; i < arguments.length; i++) {
      var k = arguments[i];
      frag.appendChild(k !== null && typeof k === 'object' && typeof k.nodeType === 'number' ? k : doc.createTextNode(String(k)));
    }
    while (knoten.lastChild) knoten.removeChild(knoten.lastChild);
    knoten.appendChild(frag);
  };
  if (typeof Element === 'function') setze(Element.prototype, 'replaceChildren', ersetzeKinder);
  if (typeof Document === 'function') setze(Document.prototype, 'replaceChildren', ersetzeKinder);
  if (typeof DocumentFragment === 'function') setze(DocumentFragment.prototype, 'replaceChildren', ersetzeKinder);
  // Intl.NumberFormat mit currencyDisplay 'narrowSymbol' (Chrome 77, Safari 14.1): vorher RangeError. Dann 'symbol' und bei Euro
  // „EUR“ im Ergebnis zu „€“ (so schreibt narrowSymbol; geprüft für alle 13 Sprachen aus src/fmt.js, test/test-alt-webview.js).
  if (typeof Intl === 'object' && typeof Intl.NumberFormat === 'function') {
    var NF = Intl.NumberFormat, schmal = true;
    try { new NF('de-DE', { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol' }); } catch (e) { schmal = false; }
    if (!schmal) {
      var Huelle = function NumberFormat(orte, opt) {
        var euro = false;
        if (opt && opt.currencyDisplay === 'narrowSymbol') {
          var o = {};
          for (var k in opt) if (Object.prototype.hasOwnProperty.call(opt, k)) o[k] = opt[k];
          o.currencyDisplay = 'symbol';
          euro = /^eur$/i.test(String(o.currency));
          opt = o;
        }
        var nf = new NF(orte, opt);
        // Einige Sprachen (z. B. uk, ro) schreiben bei 'symbol' „EUR“ statt „€“; narrowSymbol hätte „€“ an derselben Stelle
        if (euro) {
          var fmt = nf.format, teile = typeof nf.formatToParts === 'function' ? nf.formatToParts.bind(nf) : null;
          Object.defineProperty(nf, 'format', { configurable: true, value: function (x) { return String(fmt(x)).replace(/EUR/g, '\u20AC'); } });
          if (teile) Object.defineProperty(nf, 'formatToParts', { configurable: true, value: function (x) { return teile(x).map(function (t) { return t.type === 'currency' ? { type: t.type, value: String(t.value).replace(/EUR/g, '\u20AC') } : t; }); } });
        }
        return nf;
      };
      Huelle.prototype = NF.prototype;
      Huelle.supportedLocalesOf = NF.supportedLocalesOf;
      try { Object.defineProperty(Intl, 'NumberFormat', { value: Huelle, writable: true, configurable: true, enumerable: false }); } catch (e) { Intl.NumberFormat = Huelle; }
    }
  }
  // Erkennungsklassen am <html> für das Rückfall-CSS (scripts/css-alt.js); moderne Browser bekommen keine davon
  if (typeof document !== 'undefined' && document.documentElement) {
    var wurzel = document.documentElement, klassen = [];
    var kann = function (p, w) { try { return !!(window.CSS && CSS.supports && CSS.supports(p, w)); } catch (e) { return false; } };
    if (!kann('inset-inline-start', '0')) klassen.push('css-ohne-logisch');
    if (!kann('width', 'max(1px, 2px)')) klassen.push('css-ohne-mathe');
    if (!kann('color', 'color-mix(in srgb, red 50%, blue)')) klassen.push('css-ohne-colormix');
    try { document.querySelector(':focus-visible'); } catch (e) { klassen.push('css-ohne-fv'); }
    try { document.querySelector(':not(a b)'); } catch (e) { klassen.push('css-ohne-notkomplex'); } // komplexes :not() ab Chrome 88
    try { document.querySelector(':has(a)'); } catch (e) { klassen.push('css-ohne-has'); } // :has() ab Chrome 105, Safari 15.4
    // Flex-gap lässt sich nicht abfragen: messen (zwei leere Kinder, 1 px Abstand)
    try {
      var f = document.createElement('div');
      f.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';
      f.appendChild(document.createElement('div')); f.appendChild(document.createElement('div'));
      wurzel.appendChild(f);
      if (f.scrollHeight !== 1) klassen.push('css-ohne-flexgap');
      wurzel.removeChild(f);
    } catch (e) { /* ohne Messung keine Klasse */ }
    for (var ki = 0; ki < klassen.length; ki++) wurzel.classList.add(klassen[ki]);
    // Markierungen für das Rückfall-CSS, beim Laden, bei Änderungen im DOM und bei Größenänderung:
    //  - komplexes :not(X): Regeln „html.css-ohne-notkomplex X { --solo-nx: N }“ → Elemente, auf die X passt, bekommen data-nx-N
    //  - ohne Flex-gap: Container der Rückfall-Regeln (… [data-fg="z|s|u"] > …) nach berechneter Richtung: z Zeile, s Spalte, u Umbruch
    var markieren = function () {
      var mitNx = wurzel.classList.contains('css-ohne-notkomplex'), mitFg = wurzel.classList.contains('css-ohne-flexgap'), mitHas = wurzel.classList.contains('css-ohne-has');
      if (!mitNx && !mitFg && !mitHas) return;
      var basis = [], gesehen = {}, nx = [], has = [];
      var teileSel = function (t) { var o = [], tief = 0, ab = 0; for (var i = 0; i < t.length; i++) { var c = t.charAt(i); if (c === '(' || c === '[') tief++; else if (c === ')' || c === ']') tief--; else if (c === ',' && !tief) { o.push(t.slice(ab, i)); ab = i + 1; } } o.push(t.slice(ab)); return o; };
      var sammle = function (regeln) {
        for (var i = 0; i < regeln.length; i++) {
          var r = regeln[i];
          if (r.type !== 1) { try { if (r.cssRules) sammle(r.cssRules); } catch (e) { /* fremd */ } continue; }
          var nr = mitNx && r.selectorText.indexOf('css-ohne-notkomplex') >= 0 ? String(r.style.getPropertyValue('--solo-nx')).trim() : '';
          if (nr) { nx.push({ sel: r.selectorText.replace('.css-ohne-notkomplex', ''), attr: 'data-nx-' + nr }); continue; }
          var hn = mitHas && r.selectorText.indexOf('css-ohne-has') >= 0 ? String(r.style.getPropertyValue('--solo-has')).trim() : '';
          if (hn) {
            var arg = String(r.style.getPropertyValue('--solo-has-arg')).trim().replace(/^'|'$/g, '').replace(/\\(.)/g, '$1');
            has.push({ sel: r.selectorText.replace('.css-ohne-has', ''), attr: 'data-has-' + hn, args: teileSel(arg) });
            continue;
          }
          if (!mitFg || r.selectorText.indexOf('data-fg') < 0) continue;
          var liste = teileSel(r.selectorText);
          for (var j = 0; j < liste.length; j++) {
            var m = /^\s*(.*?)\[data-fg=["']?[zsu]["']?\]\s*>\s*\*(?:\s*\+\s*\*)?\s*$/.exec(liste[j]);
            if (!m) continue;
            var b = m[1].replace('.css-ohne-flexgap', '');
            if (!gesehen[b]) { gesehen[b] = 1; basis.push(b); }
          }
        }
      };
      for (var si = 0; si < document.styleSheets.length; si++) { try { sammle(document.styleSheets[si].cssRules); } catch (e) { /* fremd */ } }
      var lauf = function () {
        for (var ni = 0; ni < nx.length; ni++) {
          var alte = document.querySelectorAll('[' + nx[ni].attr + ']'), neue;
          try { neue = document.querySelectorAll(nx[ni].sel); } catch (e) { continue; }
          for (var ai = 0; ai < alte.length; ai++) { var passt = false; try { passt = alte[ai].matches(nx[ni].sel); } catch (e) { /* bleibt */ } if (!passt) alte[ai].removeAttribute(nx[ni].attr); }
          for (var ui = 0; ui < neue.length; ui++) if (!neue[ui].hasAttribute(nx[ni].attr)) neue[ui].setAttribute(nx[ni].attr, '');
        }
        for (var hi = 0; hi < has.length; hi++) {
          var h = has[hi], kand, weg = document.querySelectorAll('[' + h.attr + ']');
          for (var wi = 0; wi < weg.length; wi++) { var bleibt = false; try { bleibt = weg[wi].matches(h.sel); } catch (e) { /* weg */ } if (!bleibt) weg[wi].removeAttribute(h.attr); }
          try { kand = document.querySelectorAll(h.sel); } catch (e) { continue; }
          for (var ki2 = 0; ki2 < kand.length; ki2++) {
            var el2 = kand[ki2], treffer = false;
            for (var gi = 0; gi < h.args.length && !treffer; gi++) {
              var a2 = h.args[gi].trim();
              try { treffer = !!el2.querySelector(/^>/.test(a2) ? ':scope ' + a2 : a2); } catch (e) { /* ungültig */ }
            }
            if (treffer && !el2.hasAttribute(h.attr)) el2.setAttribute(h.attr, ''); else if (!treffer && el2.hasAttribute(h.attr)) el2.removeAttribute(h.attr);
          }
        }
        for (var bi = 0; bi < basis.length; bi++) {
          var els; try { els = document.querySelectorAll(basis[bi]); } catch (e) { continue; }
          for (var ei = 0; ei < els.length; ei++) {
            var el = els[ei], cs = getComputedStyle(el), v = '';
            if (cs.display === 'flex' || cs.display === 'inline-flex') v = /column/.test(cs.flexDirection) ? 's' : /wrap/.test(cs.flexWrap) && mehrzeilig(el) ? 'u' : 'z';
            if (!v) { if (el.hasAttribute('data-fg')) el.removeAttribute('data-fg'); } else if (el.getAttribute('data-fg') !== v) el.setAttribute('data-fg', v);
          }
        }
      };
      // Umbruch-Container, die in eine Zeile passen, wie Zeilen behandeln (sonst verschöbe der Zeilenabstand die Kinder)
      var mehrzeilig = function (el) {
        var unten = -1e9, zeilen = 0;
        for (var i = 0; i < el.children.length; i++) {
          var r = el.children[i].getBoundingClientRect();
          if (!r.width && !r.height) continue;
          if (r.top >= unten - 0.5) { zeilen++; if (zeilen > 1) return true; }
          unten = Math.max(unten, r.bottom);
        }
        return false;
      };
      var wartet = 0;
      var bald = function () { if (!wartet) wartet = setTimeout(function () { wartet = 0; lauf(); }, 30); };
      lauf();
      if (typeof MutationObserver === 'function') new MutationObserver(bald).observe(wurzel, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style', 'data-ansicht', 'open', 'dir'] });
      window.addEventListener('resize', bald);
      document.addEventListener('change', bald, true); // angehakte Felder (:has(input:checked)) ändern kein Attribut
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', markieren); else markieren();
  }
  // Stabiles Sortieren: Array.prototype.sort ist erst ab Chrome 70 stabil (vorher Quicksort ab 11 Einträgen). Gleich bewertete
  // Einträge müssen ihre Reihenfolge behalten (z. B. Ergebnis-Karten gleicher Stufe, Fristen am selben Tag). Nur wo nötig ersetzt.
  var stabil = (function () {
    var a = [];
    for (var i = 0; i < 200; i++) a.push({ k: i % 4, i: i });
    a.sort(function (x, y) { return x.k - y.k; });
    for (var j = 1; j < a.length; j++) if (a[j - 1].k === a[j].k && a[j - 1].i > a[j].i) return false;
    return true;
  })();
  if (!stabil) {
    var vergleicheText = function (x, y) { var a = String(x), b = String(y); return a < b ? -1 : a > b ? 1 : 0; };
    var mischen = function (liste, cmp) {
      if (liste.length < 2) return liste;
      var mitte = liste.length >> 1, l = mischen(liste.slice(0, mitte), cmp), r = mischen(liste.slice(mitte), cmp), out = [], i = 0, j = 0;
      while (i < l.length && j < r.length) out.push(cmp(r[j], l[i]) < 0 ? r[j++] : l[i++]);
      while (i < l.length) out.push(l[i++]);
      while (j < r.length) out.push(r[j++]);
      return out;
    };
    Object.defineProperty(Array.prototype, 'sort', {
      writable: true, configurable: true, enumerable: false,
      value: function sort(cmp) {
        if (cmp !== undefined && typeof cmp !== 'function') throw new TypeError('Array.prototype.sort: Vergleich ist keine Funktion');
        var o = Object(this), len = o.length >>> 0, werte = [], leer = 0, i;
        for (i = 0; i < len; i++) {
          if (!(i in o)) continue;
          if (o[i] === undefined) leer++; else werte.push(o[i]);
        }
        var f = cmp ? function (x, y) { var v = +cmp(x, y); return v !== v ? 0 : v; } : vergleicheText;
        werte = mischen(werte, f);
        for (i = 0; i < werte.length; i++) o[i] = werte[i];
        for (var u = 0; u < leer; u++) o[i++] = undefined;
        for (; i < len; i++) delete o[i];
        return o;
      }
    });
  }
})();
