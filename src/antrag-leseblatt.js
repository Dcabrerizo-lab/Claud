// Zweisprachiges Lese-Blatt zu jedem Antrag (Auftrag David 25.12.2026): „Nur zum Lesen, nicht abgeben“. Frage und Antwort auf Deutsch und in der Sprache
// der Person, danach „Was noch zu tun ist“ (Fehlendes, selbst eintragen, Unterlagen, Unterschrift, Stelle). Inhalt kommt vom fertigen Bildschirm
// (gleicher Wortlaut, keine zweite Liste): Fragen-Bildschirm über uebersicht(), Jobcenter-Antrag Seite für Seite. Übersetzt wird mit src/antrag-sprache.js;
// was fehlt, steht nur auf Deutsch da. Eingaben der Person werden nie übersetzt. Konto, Steuer-ID und Rentennummer kommen nicht auf das Blatt.
// Drucken: Browser über ctx.drucken; App als PDF aus gezeichneten Seiten (Zeichenfläche: Arabisch, Persisch und Paschtu setzt nur das Gerät selbst richtig).
/* global AntragSprache */
/* exported AntragLeseblatt */
var AntragLeseblatt = (function () {
  'use strict';
  var AS = function () { return typeof AntragSprache !== 'undefined' ? AntragSprache : require('./antrag-sprache.js'); };
  var ERLEDIGEN = ['lesen', 'hand', 'beilegen', 'falls'], GEHEIM = /IBAN|Steuer-ID|Rentenversicherungsnummer|Kontoinhaber|Konto gehört/;
  var NUR = 'Nur zum Lesen, nicht abgeben', HILFT = 'Dieses Blatt hilft dir, den Antrag zu verstehen. Für das Amt gilt nur der deutsche Antrag.';
  var AB = 'Blatt zum Abschreiben', ABTEXT = 'Trag diese Antworten in die leeren Formulare ein. Dieses Blatt gibst du nicht ab.', SCHUTZ = 'IBAN, Steuer-ID und Rentenversicherungsnummer stehen zu deinem Schutz nicht auf diesem Blatt.';
  // Wo der Antrag abgegeben wird: aus dem Wortlaut der Fragen-Tabelle („beim Jobcenter“). Nie die Stelle, von der das leere Formular kommt
  var STELLEN = { 'beim Jobcenter oder bei der Stadt oder dem Landkreis': 'Jobcenter, Stadt oder Landkreis', 'beim Bayerischen Landesamt für Pflege': 'Bayerisches Landesamt für Pflege' };
  function abgabe(t) { return STELLEN[t] || txt(t).replace(/(^| oder )(?:beim|bei der) /g, '$1'); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function txt(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function deutsch(e) { return txt(AS().deutsch(e)); }

  // ---------- Inhalt einsammeln: { name, gruppen: [{ titel, zeilen: [[Frage, Antwort]] }], tun: [{ titel, punkte: [Text] }], stelle } ----------
  function karte(k) { // Karte des Schluss-Bildschirms → Überschrift und Punkte; Zwischenüberschrift (für wen) vor ihre Punkte
    var h = k.querySelector('h3, summary'), punkte = [], fuer = ''; [].forEach.call(k.querySelectorAll('p, li, .aw-luecke'), function (x) { var t = deutsch(x); if (!t) return; if (x.classList.contains('aw-fett')) { fuer = t; return; } if (x.tagName === 'P') return; punkte.push(fuer ? fuer + ': ' + t : t); });
    return { titel: h ? deutsch(h).replace(/ \(\d+\)$/, '') : '', punkte: punkte };
  }
  function tunVonSchluss(box) {
    var l = []; [].forEach.call(box.querySelectorAll('.aw-offen'), function (k) { if (k.getAttribute('data-af-teil')) return; var x = karte(k); if (x.punkte.length) l.push({ titel: 'Diese Angaben fehlen noch', punkte: x.punkte }); });
    ERLEDIGEN.forEach(function (t) { [].forEach.call(box.querySelectorAll('[data-af-teil="' + t + '"]'), function (k) { var x = karte(k); if (x.punkte.length) l.push(x); }); }); return l;
  }
  // Jobcenter-Antrag: die beantworteten Fragen einer Seite, so wie sie dastehen
  // Je Frage steht da, für wen Ja, für wen Nein und was offen ist (Prüfer-Fund 28.12.2026: Verneintes und Offenes fehlten; gleiche Angaben zweier Kinder standen nur einmal da)
  function seiteLesen(box, m, fest) {
    var z = [], OFFEN = 'Noch offen', wert = function (f, a, person) { if (!GEHEIM.test(f)) z.push([person && f ? /[?.] /.test(f) ? person + ': ' + f : f + ' (' + person + ')' : f || person, a]); }; // zwei Sätze: Name davor, so ist beides übersetzt
    var person = function (x) { var k = x.closest('.aw-karte'), h = k && k.querySelector('h3'); return h ? deutsch(h) : ''; };
    [].forEach.call(box.querySelectorAll('.aw-feld, fieldset'), function (x) {
      if (x.tagName === 'FIELDSET') { var l = x.querySelector('legend'), kn = [].filter.call(x.querySelectorAll('[aria-pressed]'), function (b) { return b.closest('fieldset') === x; }), an = kn.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }), rest = kn.filter(function (b) { return an.indexOf(b) < 0; }), t = function (l1) { return l1.map(deutsch).join(', '); }, id = kn[0] ? kn[0].getAttribute('data-aw-id') || '' : '', f = l ? deutsch(l) : '';
        if (x.hasAttribute('data-aw-frage') && x.getAttribute('data-aw-frage') !== 'personGewechselt') { // Namen zum Antippen, bei „-1“ ein „Ja“ für den ganzen Haushalt
          var sagt = function (b) { return fest && m.gesagt(b.getAttribute('data-aw-id')); }, nein = rest.filter(sagt), offen = rest.filter(function (b) { return !sagt(b); }); if (/:-1$/.test(id)) { wert(f, an.length ? 'Ja' : nein.length ? 'Nein' : OFFEN); return; }
          wert(f, [[an, 'Ja'], [nein, 'Nein'], [offen, OFFEN]].filter(function (y) { return y[0].length; }).map(function (y) { return y[1] + ': ' + t(y[0]); })); return;
        }
        if (/^versicherungen:/.test(id) && fest && m.gesagt(id)) { wert(f, [t(an), rest.length ? 'Nicht angekreuzt: ' + t(rest) : ''].filter(Boolean)); return; }
        wert(f, t(an) || OFFEN, person(x)); return; }
      var lab = x.querySelector('label'), n = x.querySelector('input, textarea'); if (!lab || !n) return; var v = txt(n.value), text = deutsch(lab); if (v && m.istVorschlag(n.getAttribute('data-aw'), n.value)) v = ''; wert(text, v ? v + (x.querySelector('.aw-euro') ? ' €' : '') : /freiwillig|wenn /.test(text) ? 'keine Angabe' : OFFEN, person(x));
    }); return z;
  }
  function sammeln(o) { // o: { box, modul, tabelle (oder null), name, stelle }
    var m = o.modul, aus = { name: o.name, gruppen: [], tun: [], stelle: abgabe(o.stelle), abschreiben: !!o.abschreiben };
    if (o.tabelle) { aus.gruppen = m.uebersicht(o.tabelle).map(function (g) { return { titel: g.titel, zeilen: g.zeilen.filter(function (z) { return !GEHEIM.test(z[0]); }).map(function (z) { return z.length > 2 ? [z[0], z.slice(1).filter(Boolean)] : z; }) }; }); aus.tun = tunVonSchluss(o.box); }
    else {
      var liste = [].slice.call(o.box.querySelectorAll('.aw-form li')).map(deutsch).filter(function (t, i, l) { return l.indexOf(t) === i; }), offen = [].slice.call(o.box.querySelectorAll('.aw-offen .aw-luecke')).map(deutsch);
      var x = m.leseDaten(), un = []; m.sichtbar().forEach(function (s) { m.gehe(s); if (m.seite() !== s) return; /* erst klären, wer auf der Karte steht */ var h = o.box.querySelector('h2'), fest = x.unbestaetigt.indexOf(s) < 0, z = s === 'haushalt' ? x.haushalt : seiteLesen(o.box, m, fest); if (!fest && h) un.push(deutsch(h)); if (z.length) aus.gruppen.push({ titel: h ? deutsch(h) : '', zeilen: z }); }); m.gehe('paket'); if (x.geschlecht.length) aus.gruppen.push({ titel: 'Geschlecht', zeilen: x.geschlecht });
      if (un.length) aus.tun.push({ titel: un.length === 1 ? 'Eine Seite ist noch nicht bestätigt' : un.length + ' Seiten sind noch nicht bestätigt', punkte: un });
      if (offen.length) aus.tun.push({ titel: 'Diese Angaben fehlen noch', punkte: offen }); if (o.abschreiben) x.hand.forEach(function (y) { aus.tun.push({ titel: 'Das trägst du selbst ein: ' + y.titel, punkte: y.punkte }); }); else if (liste.length) aus.tun.push({ titel: 'Das trägst du selbst ein', punkte: liste });
    }
    return aus;
  }

  // ---------- Blatt bauen ----------
  // Deutsch links (oben am Handy), Übersetzung daneben; gleiche Texte (Namen, Zahlen) nur einmal
  function paar(tag, cls, de, l, eigen) {
    var w = el('div', 'aw-lese-paar' + (cls ? ' ' + cls : '')), a = el(tag, 'aw-lese-de', de), u = AS().uebersetze(l, de, eigen); a.lang = 'de'; a.dir = 'ltr'; w.appendChild(a);
    if (u && txt(u) !== txt(de)) { var b = el(tag, 'aw-lese-uz', txt(u)); b.lang = l; b.dir = AS().rtl(l) ? 'rtl' : 'ltr'; w.appendChild(b); } return w;
  }
  function blatt(d, l, eigen) {
    var p = el('div', 'aw-blatt aw-lese'); p.appendChild(paar('p', 'aw-fett', d.abschreiben ? AB : NUR, l, eigen)); p.appendChild(paar('p', 'aw-fett', d.name, l, eigen)); p.appendChild(paar('p', 'aw-klein', d.abschreiben ? ABTEXT : HILFT, l, eigen)); p.appendChild(paar('p', 'aw-klein', SCHUTZ, l, eigen));
    d.gruppen.forEach(function (g) { if (!g.zeilen.length) return; p.appendChild(paar('h3', '', g.titel, l, eigen)); g.zeilen.forEach(function (z) { var w = el('div', 'aw-lese-zeile'); w.appendChild(paar('p', '', z[0], l, eigen)); [].concat(z[1]).forEach(function (t) { w.appendChild(paar('p', 'aw-fett', t, l, eigen)); }); p.appendChild(w); }); });
    p.appendChild(paar('h3', 'aw-lese-tun', 'Was noch zu tun ist', l, eigen));
    var liste = function (titel, punkte) { p.appendChild(paar('p', 'aw-fett', titel, l, eigen)); punkte.forEach(function (t) { var w = paar('p', 'aw-lese-punkt', t, l, eigen); p.appendChild(w); }); };
    d.tun.forEach(function (x) { liste(x.titel, x.punkte); });
    liste('Unterschrift', ['Lies den deutschen Antrag durch, bevor du ihn unterschreibst.', 'Datum und Unterschrift fehlen noch. Unterschreibe selbst.']); if (d.stelle) liste('Hier gibst du den Antrag ab', [d.stelle]); return p;
  }
  // o: { box, sprachen: [[Kürzel, Name]], sprache (Vorschlag), daten, eigen, drucken(element, titel, sprache), laden(sprache, fertig) }
  function zeigen(o) {
    var box = o.box, l = o.sprache, nr = 0; box.textContent = ''; box.className = 'aw af'; var ab = o.daten.abschreiben, h = el('h2', '', ab ? AB : 'Lese-Blatt'); h.tabIndex = -1; box.appendChild(h); box.appendChild(el('p', '', ab ? ABTEXT : HILFT));
    var w = el('div', 'aw-feld'), lab = el('label', '', 'Sprache des Blatts'), s = el('select', 'aw-lese-wahl'); s.id = 'awLeseSprache'; lab.htmlFor = s.id; o.sprachen.forEach(function (x) { var q = el('option', '', x[1]); q.value = x[0]; q.lang = x[0]; if (x[0] === l) q.selected = true; s.appendChild(q); }); s.setAttribute('data-schon', ''); w.appendChild(lab); w.appendChild(s); box.appendChild(w);
    var platz = el('div'), m = el('p', 'aw-meldung'), u = el('div', 'aw-unten'), los = el('button', 'aw-weiter', 'Drucken'); m.setAttribute('role', 'status'); los.type = 'button'; box.appendChild(platz); box.appendChild(m); u.appendChild(los); box.appendChild(u);
    var neu = function () { var n = ++nr; platz.textContent = ''; los.disabled = true; m.textContent = 'Einen Moment, die Sprache wird geladen …'; o.laden(l, function (ok) { if (n !== nr || !platz.isConnected) return; m.textContent = ok ? '' : 'Diese Sprache ließ sich nicht laden. Versuch es noch einmal.'; if (!ok) return; platz.appendChild(blatt(o.daten, l, o.eigen)); los.disabled = false; }); };
    s.addEventListener('change', function () { l = s.value; neu(); });
    los.addEventListener('click', function () { var b = platz.firstChild, r; if (!b) return; var schief = function () { m.textContent = 'Drucken geht hier nicht. Du kannst das Blatt vom Bildschirm abschreiben.'; }; try { r = o.drucken(b, (ab ? AB : 'Lese-Blatt') + ': ' + o.daten.name, l); if (r && r.then) r.then(null, schief); } catch (_) { schief(); } });
    neu(); try { h.focus({ preventScroll: true }); window.scrollTo(0, 0); } catch (_) { /* alte WebView */ }
  }

  // ---------- App: Blatt auf Zeichenflächen, je Seite ein Bild im PDF ----------
  var B = 1240, H = 1754, RAND = 90; // A4 mit 150 Punkten je Zoll
  function umbruch(g, text, breite) { var w = text.split(' '), z = [], x = ''; w.forEach(function (t) { var p = x ? x + ' ' + t : t; if (x && g.measureText(p).width > breite) { z.push(x); x = t; } else x = p; }); if (x) z.push(x); return z; }
  function alsPdf(L, b, titel) {
    var seiten = [], c, g, y, neu = function () { c = document.createElement('canvas'); c.width = B; c.height = H; g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, B, H); g.fillStyle = '#111'; g.textBaseline = 'top'; y = RAND; seiten.push(c); }; neu();
    var spalte = (B - 2 * RAND - 40) / 2;
    [].forEach.call(b.querySelectorAll('.aw-lese-paar'), function (p) {
      var h3 = !!p.querySelector('h3'), fett = h3 || p.classList.contains('aw-fett'), gr = h3 ? 30 : 24, teile = [].map.call(p.children, function (e, i) { g.font = (fett ? 'bold ' : '') + gr + 'px sans-serif'; return { z: umbruch(g, txt(e.textContent), spalte), rtl: e.dir === 'rtl', i: i }; }), n = Math.max.apply(null, teile.map(function (t) { return t.z.length; })), hoehe = n * gr * 1.4 + (h3 ? 34 : 10);
      if (y + hoehe > H - RAND) neu(); if (h3) y += 22; g.font = (fett ? 'bold ' : '') + gr + 'px sans-serif';
      teile.forEach(function (t) { var x0 = RAND + (t.i ? spalte + 40 : 0); g.direction = t.rtl ? 'rtl' : 'ltr'; g.textAlign = t.rtl ? 'right' : 'left'; t.z.forEach(function (s, j) { g.fillText(s, t.rtl ? x0 + spalte : x0, y + j * gr * 1.4); }); }); y += n * gr * 1.4 + 10;
    });
    return L.PDFDocument.create().then(function (pdf) {
      pdf.setTitle(titel); return seiten.reduce(function (vor, x) { return vor.then(function () { return pdf.embedJpg(x.toDataURL('image/jpeg', 0.85)); }).then(function (bild) { pdf.addPage([595.28, 841.89]).drawImage(bild, { x: 0, y: 0, width: 595.28, height: 841.89 }); }); }, Promise.resolve()).then(function () { return pdf.save(); });
    });
  }
  return { abgabe: abgabe, sammeln: sammeln, blatt: blatt, zeigen: zeigen, alsPdf: alsPdf };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AntragLeseblatt;
