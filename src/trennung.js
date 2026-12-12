// Weiche Trennstellen in deutschen Überschriften (Prüfbibliothek Oberfläche 12.12.2026, 320 px: „Wohnberechtigungsschein“,
// „Grundsicherungsgeld“, „Vollstreckungsbescheid“ brachen mitten im Wort ohne Trennstrich).
// Lange deutsche Wörter in Überschriften, Kartentiteln, Aufklapp-Zeilen (summary) und Kacheln bekommen weiche Trennzeichen (U+00AD) an
// Wortfugen: „Grund­sicherungs­geld“. Unsichtbar, solange das Wort in die Zeile passt; sonst trennt der Browser dort mit Trennstrich.
// Warum nicht nur `hyphens: auto`: braucht ein Silbentrenn-Wörterbuch im Browser (Chrome Windows/Linux lädt es nach, Android-WebView
// nutzt das des Systems) – nicht auf allen Zielgeräten gleich. Weiche Trennzeichen beachten Chrome/Android-WebView, Safari/WKWebView und
// Firefox gleich (`hyphens: manual` oder `auto`; die Titel-Stile in src/template.html stehen darum auf manual statt none).
// Die Tabelle entsteht beim Bauen aus allen deutschen Texten (tools/trennstellen.js, Marke unten): nur Wortfugen und Vorsilben, nie zweideutige.
// Nur Text mit Sprache Deutsch (lang="de" am nächsten Element mit lang, auch deutsche Titel in Übersetzungen). Ein MutationObserver setzt die
// Zeichen nach jedem Zeichnen; Eingaben (input, textarea, [data-eingabe], contenteditable) bleiben unberührt.
// Texte zum Teilen, Kopieren oder als PDF: Trennung.ohne(s) entfernt die Zeichen wieder.
(function () {
  var T = /*TRENNSTELLEN*/'';
  var tab = null; // Wort -> Wort mit U+00AD
  var WORT = /[A-Za-zÄÖÜäöüß]{10,}/g;
  var TITEL = 'h1, h2, h3, h4, legend, summary, .ans-h, .zeile-txt > b, .k-t, .auf-titel, .kachel b, .sk-txt b, .uk-karte b';
  var NICHT = 'input, textarea, select, [data-eingabe], [contenteditable], script, style, .no-trenn';
  function tabelle() {
    if (tab) return tab;
    tab = Object.create(null);
    if (T) T.split(' ').forEach(function (x) { tab[x.split('·').join('')] = x.split('·').join('­'); });
    return tab;
  }
  // Zeichenkette mit weichen Trennstellen (nur Wörter aus der Tabelle; schon getrennte Wörter bleiben, da sie nicht mehr passen)
  function weich(s) {
    var t = tabelle();
    return String(s).replace(WORT, function (w) { return t[w] || w; });
  }
  function ohne(s) { return String(s).replace(/­/g, ''); }
  function deutsch(el) { var l = el.closest('[lang]'); return !l || /^de\b/i.test(l.getAttribute('lang') || ''); }
  function textKnoten(el) {
    if (!el || el.nodeType !== 1 || (el.closest && el.closest(NICHT)) || !deutsch(el)) return;
    var w = document.createTreeWalker(el, 4 /* NodeFilter.SHOW_TEXT */, null), n, liste = [];
    while ((n = w.nextNode())) liste.push(n);
    liste.forEach(function (k) {
      if (k.data.length < 10) return;
      var p = k.parentElement;
      if (!p || (p !== el && (p.closest(NICHT) || !deutsch(p)))) return;
      var neu = weich(k.data);
      if (neu !== k.data) k.data = neu;
    });
  }
  // Ein Bereich: alle Titel darin (und der Bereich selbst, wenn er ein Titel ist oder in einem liegt)
  function lauf(root) {
    if (!root) return;
    if (root.nodeType === 3) root = root.parentElement;
    if (!root || root.nodeType !== 1) return;
    var t = root.closest(TITEL);
    if (t) { textKnoten(t); return; }
    root.querySelectorAll(TITEL).forEach(textKnoten);
  }
  var obs = null;
  function beobachten(liste) {
    var ziele = [];
    liste.forEach(function (r) {
      if (r.type === 'childList') r.addedNodes.forEach(function (n) { if (ziele.indexOf(n) < 0) ziele.push(n); });
      else if (ziele.indexOf(r.target) < 0) ziele.push(r.target);
    });
    ziele.forEach(function (n) { if (n.isConnected) lauf(n); });
    if (obs) obs.takeRecords(); // eigene Änderungen nicht noch einmal ansehen
  }
  // Wann an: in jedem Browser und in der App. In JSDOM und automatisierten Browsern (navigator.webdriver, z. B. Playwright-Funktionstests,
  // die Texte vergleichen: innerText/textContent enthalten U+00AD) nur mit window.SOLO_TRENNUNG = true (addInitScript bzw. beforeParse):
  // Prüfbibliothek, tools/bildvergleich.js, test/e2e-klein.js, tools/freigabe/design.js, test/test-trennung-browser.js,
  // test/test-fallbibliothek-oberflaeche.js --trennung (vergleicht Texte ohne U+00AD).
  function aktiv() {
    if (typeof navigator === 'undefined') return false;
    if (/jsdom/i.test(navigator.userAgent || '') || navigator.webdriver) return window.SOLO_TRENNUNG === true;
    return true;
  }
  function init(root) {
    root = root || document.body;
    if (!aktiv() || !root || !tabelle() || !T) return;
    lauf(root);
    if (typeof MutationObserver !== 'undefined' && !obs) {
      obs = new MutationObserver(beobachten);
      obs.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['lang'] });
    }
  }
  window.Trennung = { weich: weich, ohne: ohne, init: init, lauf: lauf, aktiv: aktiv };
})();
