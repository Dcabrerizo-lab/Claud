// Formular am Bildschirm ansehen (Auftrag David 28.12.2026, Stufe 2): das ausgefüllte Formular, daneben bzw. darunter die offenen Stellen mit Nummern. Nur ansehen; geändert wird mit den Fragen („Fehlendes ergänzen“).
// Die Marken liegen über dem Bild, nie in der Datei. Welche Frage zu welchem Feld gehört, sagt src/formular-stellen.js; wo das Feld steht, sagt das PDF selbst.
// Abschalten: ANSICHT = false in src/antragsweg-app.js. Dann gibt es keinen Knopf, alles andere bleibt gleich. Test: test/test-formular-ansicht.js
var FormularAnsicht = (function () {
  'use strict';
  /* global FormularePaket */
  var node = typeof module !== 'undefined' && typeof require === 'function';
  function FP() { return typeof FormularePaket !== 'undefined' ? FormularePaket : node ? require('./formulare-paket.js') : null; }

  // ---------- Rechnen, ohne DOM ----------
  // Kennung eines Eintrags → [[Feldname, Wert des Kreuzes oder null]]. felder: Tabelle der Fassung; null = die Kennung ist der Feldname (Jobcenter)
  function namen(felder, k) {
    if (!felder) return [[k.replace(/=(ja|nein)$/, ''), null]]; var z = felder[k]; if (!z) return []; if (z.teile) return z.felder.map(function (n) { return [n, null]; }); return [Array.isArray(z) ? [z[0], z[1]] : [z, null]];
  }
  function orte(o, k) { var l = []; namen(o.felder, k).forEach(function (n) { o.widgets.forEach(function (w) { if (w.name === n[0] && (n[1] == null || w.aus === n[1])) l.push(w); }); }); return l; }
  // Konto und Nummern trägt niemand geraten ein: Kürzel aus vonHand() → Felder. Nur eindeutige Felder der antragstellenden Person
  var SELBST = { konto: ['iban', 'kIban', 'k1_iban', 'txtfKontoIBAN', 'inhaber', 'k1_inhaber', 'txtfKonto'], 'konto:A': ['A_iban'], steuer: ['steuer'], 'steuer:A': ['A_steuer'], nummern: ['numfStIDNr'], kindergeldnummer: ['kgnr'] };
  // o: { key (Formular), offen: [{ x, felder }], voll: [Kennung, schon eingetragen], felder, widgets: [{ name, aus, seite, x, y, b, h }] (Anteile der Seite, 0 bis 1), frage(x) → { key, text } | null, hand: [{ k, text }] }
  // → [{ art: 'frage' | 'selbst' | 'hand', key, text, felder: [Kennung], stellen: [Widget], nr, woanders: gehört zu einem anderen Formular }]. Mit Stelle zuerst, in Leserichtung nummeriert; ohne Stelle nr = 0
  function plan(o) {
    // Jobcenter: „=ja“ und „=nein“ sind dasselbe Feld. Sonst stünden dort die Nummern zweier Fragen (N5)
    var kern = function (k) { return o.felder ? k : k.replace(/=(ja|nein)$/, ''); }, voll = o.voll.map(kern), l = [], da = {}, wem = {}, fragen = o.offen.map(function (y) { return { x: y.x, x0: y, k: (y.felder[o.key] || []).map(kern).filter(function (k, i, z) { return voll.indexOf(k) < 0 && z.indexOf(k) === i; }) }; });
    // Ein Feld, das von mehreren Fragen abhängt, gehört zu der, die am wenigsten anderes ändert (Geburtsdatum des Kindes, nicht „Beantragst du für das Kind?“)
    fragen.forEach(function (y, i) { y.k.forEach(function (k) { if (wem[k] === undefined || fragen[wem[k]].k.length > y.k.length) wem[k] = i; }); });
    fragen.forEach(function (y, i) {
      var q = o.frage(y.x); if (!q) return; var e = da[q.key]; if (!e) { e = da[q.key] = { art: 'frage', key: q.key, x: y.x, text: q.text, felder: [], stellen: [] }; l.push(e); }
      if (Object.keys(y.x0.felder).some(function (f) { return f !== o.key && y.x0.felder[f].length; })) e.auch = true; if ((y.x0.felder[o.key] || []).length) e.hier = true;
      y.k.forEach(function (k) { if (wem[k] !== i) return; e.felder.push(k); orte(o, k).forEach(function (w) { if (e.stellen.indexOf(w) < 0) e.stellen.push(w); }); });
    });
    // Zwei Fragen für dasselbe Feld (Vorname und Nachname des Kindes): dieselbe Stelle, dieselbe Nummer
    fragen.forEach(function (y) { var q = o.frage(y.x), e = q && da[q.key]; if (!e || e.felder.length || !y.k.length) return; var w = wem[y.k[0]]; if (!y.k.every(function (k) { return wem[k] === w; }) || fragen[w].k.length !== y.k.length) return; var p = o.frage(fragen[w].x); if (p && da[p.key] !== e) e.mit = da[p.key]; });
    var belegt = []; l.forEach(function (e) { belegt = belegt.concat(e.stellen); });
    o.hand.forEach(function (h) { var m = /^(?:feld|zuLang):(.+)$/.exec(h.k), ich = (SELBST[h.k] || []).filter(function (k) { return voll.indexOf(k) < 0; }), s = m ? orte(o, m[1]) : h.k === 'unterschrift' ? o.widgets.filter(function (w) { return w.unterschrift; }) : ich.reduce(function (z, k) { return z.concat(orte(o, k)); }, []); l.push({ art: SELBST[h.k] ? 'selbst' : 'hand', key: h.k, text: h.text, felder: m ? [m[1]] : ich, stellen: s.filter(function (w) { return belegt.indexOf(w) < 0; }) }); });
    l.forEach(function (e) { e.stellen.sort(lage); }); var mit = l.filter(function (e) { return e.stellen.length; }).sort(function (a, b) { return lage(a.stellen[0], b.stellen[0]); }), ohne = l.filter(function (e) { return !e.stellen.length; });
    mit.forEach(function (e, i) { e.nr = i + 1; }); ohne.forEach(function (e) { e.nr = e.mit ? e.mit.nr || 0 : 0; e.woanders = !e.nr && !!e.auch && !e.hier; }); return mit.concat(ohne);
  }
  // Eingetragenes zum Antippen: o = { key, fragen: [{ key, text, felder }] (FormularStellen mit fragen), voll, felder, widgets, belegt: [Widget] } → [{ key, text, stellen }] in Leserichtung.
  // Hängt ein Feld an mehreren Antworten, gehört es zu der, die am wenigsten anderes ändert. Gleich viele: nur, wenn sie zusammen auf einer Seite stehen („Nachname, Vorname“), sonst bleibt das Feld ohne Tipp
  function aenderbar(o) {
    var kern = function (k) { return o.felder ? k : k.replace(/=(ja|nein)$/, ''); }, l = o.fragen.map(function (y) { return { key: y.key, text: y.text, seite: JSON.stringify([(y.x || {}).seite, (y.x || {}).person]), k: (y.felder[o.key] || []).map(kern).filter(function (k, i, z) { return z.indexOf(k) === i; }), stellen: [] }; });
    o.voll.map(kern).filter(function (k, i, z) { return z.indexOf(k) === i; }).forEach(function (k) {
      var da = l.filter(function (y) { return y.k.indexOf(k) >= 0; }).sort(function (a, b) { return a.k.length - b.k.length; }), y = da[0]; if (!y || da.some(function (z) { return z.k.length === y.k.length && z.seite !== y.seite; })) return;
      orte(o, k).forEach(function (w) { if (!w.unterschrift && o.belegt.indexOf(w) < 0 && !l.some(function (z) { return z.stellen.indexOf(w) >= 0; })) y.stellen.push(w); });
    });
    l.forEach(function (y) { y.stellen.sort(lage); }); return l.filter(function (y) { return y.stellen.length; }).sort(function (a, b) { return lage(a.stellen[0], b.stellen[0]); });
  }
  function lage(a, b) { return a.seite - b.seite || (Math.abs(a.y - b.y) > 0.008 ? a.y - b.y : a.x - b.x); }
  // Alle Felder der Datei mit ihrer Lage auf der Seite
  function felderVon(doc) {
    var l = [], n = []; for (var i = 1; i <= doc.numPages; i++) n.push(i);
    return n.reduce(function (vor, s) { return vor.then(function () { return doc.getPage(s); }).then(function (p) { var v = p.getViewport({ scale: 1 }); return p.getAnnotations().then(function (an) { an.forEach(function (w) {
      if (w.subtype !== 'Widget' || w.pushButton || !w.fieldName || w.hidden) return; var r = v.convertToViewportRectangle(w.rect), x = Math.min(r[0], r[2]), y = Math.min(r[1], r[3]);
      l.push({ name: w.fieldName, aus: String(w.exportValue || w.buttonValue || ''), unterschrift: w.fieldType === 'Sig' || /unterschrift/i.test(w.fieldName), seite: s, x: x / v.width, y: y / v.height, b: Math.abs(r[2] - r[0]) / v.width, h: Math.abs(r[3] - r[1]) / v.height });
    }); }); }); }, Promise.resolve()).then(function () { return l; });
  }

  // ---------- Bildschirm ----------
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var offen = null; // { doc, sieht, blaetter, gilt }
  function schliessen() { var a = offen; offen = null; if (!a) return; if (a.sieht) a.sieht.disconnect(); a.blaetter.forEach(leeren); try { a.doc.destroy(); } catch (e) { /* schon zu */ } }
  function leeren(b) { if (b.lauf) { try { b.lauf.cancel(); } catch (e) { /* schon fertig */ } b.lauf = null; } if (b.bild) { b.bild.width = b.bild.height = 0; b.bild.remove(); b.bild = null; } b.breit = 0; }
  // Ältere Handys: höchstens 1600 Punkte breit, und nur die Seiten in der Nähe liegen im Speicher
  function malen(a, b) {
    var zu = b.rahmen.closest('details'); if (zu && !zu.open) return;
    var breit = Math.min(1600, Math.round(b.rahmen.clientWidth * Math.min(window.devicePixelRatio || 1, 2))); if (!breit || b.breit === breit || a !== offen) return; leeren(b); b.breit = breit;
    a.doc.getPage(b.nr).then(function (p) {
      if (a !== offen || b.breit !== breit) return null; var v = p.getViewport({ scale: breit / p.getViewport({ scale: 1 }).width }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Seite ' + b.nr + ' von ' + a.doc.numPages);
      var x = c.getContext('2d', { alpha: false }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); b.bild = c; b.rahmen.insertBefore(c, b.rahmen.firstChild); b.lauf = p.render({ canvasContext: x, viewport: v, intent: 'print' }); return b.lauf.promise.then(function () { b.lauf = null; b.rahmen.setAttribute('data-fa-fertig', ''); });
    }).catch(function () { /* weitergeblättert */ });
  }
  // ziel: leerer Kasten. bytes: die ausgefüllte Datei. → Promise({ widgets, marken(plan), groesser(an) })
  function zeigen(ziel, P, bytes, gilt) {
    schliessen(); return P.getDocument({ data: new Uint8Array(bytes).slice(), isEvalSupported: false, verbosity: 0 }).promise.then(function (doc) {
      if (!gilt()) { doc.destroy(); return null; } var a = offen = { doc: doc, sieht: null, blaetter: [] }, n = []; for (var i = 1; i <= doc.numPages; i++) n.push(i);
      return n.reduce(function (vor, s) { return vor.then(function () { return doc.getPage(s); }).then(function (p) {
        var v = p.getViewport({ scale: 1 }), r = el('section', 'fa-blatt'), rollt = el('div', 'fa-rollt'), weite = el('div', 'fa-weite'), rahmen = el('div', 'fa-seite'), liste = el('div', 'fa-liste'); r.setAttribute('data-fa-seite', s); rahmen.style.paddingBottom = v.height / v.width * 100 + '%'; weite.appendChild(rahmen); rollt.appendChild(weite); /* Zwischenkasten: padding-bottom rechnet mit der Breite des Elternkastens, sonst verzerrt „Größer“ */ r.appendChild(rollt); r.appendChild(liste); ziel.appendChild(r); a.blaetter.push({ nr: s, rahmen: rahmen, kasten: r, liste: liste, bild: null, lauf: null, breit: 0 });
      }); }, Promise.resolve()).then(function () { return felderVon(doc); }).then(function (w) {
        if (a !== offen || !gilt()) return null;
        // Seiten ohne Felder sind Hinweise des Amts: zugeklappt, damit das Formular oben steht
        a.blaetter.forEach(function (b) { if (!w.length || w.some(function (y) { return y.seite === b.nr; })) return; var d = el('details', 'fs-mehr'); d.appendChild(el('summary', '', 'Seite ' + b.nr + ': Hinweise des Amts')); b.kasten.classList.add('fa-hinweis'); b.kasten.insertBefore(d, b.kasten.firstChild); d.appendChild(b.rahmen.parentNode.parentNode); d.addEventListener('toggle', function () { if (d.open) malen(a, b); }); });
        var alle = function () { a.blaetter.forEach(function (b) { if (b.nah || !a.sieht) malen(a, b); }); };
        if (typeof IntersectionObserver !== 'undefined') { a.sieht = new IntersectionObserver(function (l) { l.forEach(function (e) { var b = a.blaetter.filter(function (y) { return y.kasten === e.target; })[0]; b.nah = e.isIntersecting; if (b.nah) malen(a, b); else leeren(b); }); }, { rootMargin: '600px 0px' }); a.blaetter.forEach(function (b) { a.sieht.observe(b.kasten); }); } else alle();
        return { widgets: w, marken: function (l, gehe) { if (a === offen) marken(a, l, gehe); }, aendern: function (l, gehe) { if (a === offen) aendern(a, l, gehe); }, groesser: function (an) { ziel.classList.toggle('fa-gross', an); alle(); } };
      });
    });
  }
  function zeichen(e) { return (e.art === 'frage' ? '' : '✎ ') + e.nr; } // Stift: machst du selbst. Nicht nur an der Farbe zu erkennen
  function marken(a, l, gehe) {
    a.blaetter.forEach(function (b) {
      [].slice.call(b.rahmen.querySelectorAll('.fa-stelle')).forEach(function (e) { e.remove(); }); b.liste.textContent = ''; var hier = l.filter(function (e) { return e.nr && (e.mit || e).stellen.some(function (w) { return w.seite === b.nr; }); }).sort(function (x, y) { return x.nr - y.nr; });
      hier.forEach(function (e) { e.stellen.filter(function (w) { return w.seite === b.nr; }).forEach(function (w, i) { var s = el('span', 'fa-stelle fa-' + e.art + (w.b > 0.07 ? '' : ' fa-klein')); s.setAttribute('aria-hidden', 'true'); s.setAttribute('data-fa-nr', e.nr); if (gehe && e.art === 'frage') { s.classList.add('fa-tippt'); s.addEventListener('click', function () { gehe(e, b.nr); }); } s.style.left = w.x * 100 + '%'; s.style.top = w.y * 100 + '%'; s.style.width = w.b * 100 + '%'; s.style.height = w.h * 100 + '%'; if (!i) s.appendChild(el('b', '', zeichen(e))); b.rahmen.appendChild(s); }); });
      [['frage', 'Fehlt noch'], ['selbst', 'Das trägst du selbst ein'], ['hand', 'Das machst du von Hand']].forEach(function (g) { var t = hier.filter(function (e) { return e.art === g[0]; }); if (t.length) gruppe(b.liste, g[1], t, gehe && function (e) { gehe(e, b.nr); }); });
    });
  }
  // Eingetragenes: Tipp aufs Feld öffnet die Frage dazu. Für Tastatur und Vorleser steht dasselbe als zugeklappte Liste unter der Seite
  function aendern(a, l, gehe) {
    a.blaetter.forEach(function (b) {
      var hier = l.filter(function (e) { return e.stellen.some(function (w) { return w.seite === b.nr; }); }); if (!hier.length) return;
      hier.forEach(function (e) { e.stellen.filter(function (w) { return w.seite === b.nr; }).forEach(function (w) { var s = el('span', 'fa-da' + (w.b > 0.07 ? '' : ' fa-klein')); s.setAttribute('aria-hidden', 'true'); s.title = 'Ändern: ' + e.text; s.setAttribute('data-fa-da', e.key); s.addEventListener('click', function () { gehe(e, b.nr); }); s.style.left = w.x * 100 + '%'; s.style.top = w.y * 100 + '%'; s.style.width = w.b * 100 + '%'; s.style.height = w.h * 100 + '%'; b.rahmen.insertBefore(s, b.rahmen.querySelector('.fa-stelle')); }); });
      var d = el('details', 'fs-mehr fa-aendern'), u = el('ul', 'fa-punkte'); d.appendChild(el('summary', '', 'Eingetragenes ändern')); hier.forEach(function (e) { var z = el('li'), g = el('button', 'fa-wechsel', e.text); g.type = 'button'; g.setAttribute('data-fa-wechsel', e.key); g.addEventListener('click', function () { gehe(e, b.nr); }); z.appendChild(g); u.appendChild(z); }); d.appendChild(u); b.liste.appendChild(d);
    });
  }
  function gruppe(ziel, titel, l, gehe) { ziel.appendChild(el('p', 'fs-titel', titel)); var u = el('ul', 'fa-punkte'); l.forEach(function (e) { var z = el('li', 'fa-' + e.art); if (e.art === 'frage') z.setAttribute('data-fa-frage', e.key || e.text); if (e.nr) { z.setAttribute('data-fa-punkt', e.nr); z.appendChild(el('b', 'fa-nr', zeichen(e))); } if (gehe && e.art === 'frage') { var g = el('button', 'fa-gehe', e.text); g.type = 'button'; g.addEventListener('click', function () { gehe(e); }); z.appendChild(g); } else z.appendChild(el('span', '', e.text)); u.appendChild(z); }); ziel.appendChild(u); }
  return { plan: plan, aenderbar: aenderbar, felderVon: felderVon, zeigen: zeigen, gruppe: gruppe, schliessen: schliessen, feldVon: function (q) { return FP().feldVon(q); } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FormularAnsicht;
