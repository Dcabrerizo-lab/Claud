// „Formulare jetzt ansehen“ (Auftrag David 28.12.2026): Übersicht → „Fehlendes ergänzen“ (Fragen für alle Anträge zusammen) → speichern. „So speichern“ geht sofort, mit dem, was feststeht.
// Rechnet nichts selbst: Was eingetragen wird, sagt src/formulare-paket.js; gefragt wird mit dem vorhandenen Fragen-Bildschirm (src/antragsfragen.js, eingebettet). Einbau und Vordrucke: src/antragsweg-app.js.
// h (src/antragsweg-app.js): { ids: [Leistung], moeglich: [Leistung], name(id), tabelle(id), umgebung(T) → e, vordruckName(id, n), fragen(ids) (öffnet den Fragen-Bildschirm neu), holen(liste, melde, weiter), fuellen(id, x, liste) → Promise<Bytes>, werk() → Promise<{ P, L, schrift }>,
//   netz: 'holt' | 'dabei' | 'selbst', ausgeben(bytes, name), drucken(element, titel), antrag(id) (den Antrag selbst öffnen), vorab(id) → Funktion | null, gilt(), abgleich(weiter), kiste (Merker des Vorgangs), erzeugt(T, formulare, e) }
var FormulareSeite = (function () {
  'use strict';
  /* global Antragsfragen, FormularePaket, AntragFertig, PdfAusfuellen, FragenVerzeichnis */
  var box = null, h = null, seite = '', lauf = 0, stand = {}, wahl = null, spaeter = {}, ergebnis = null, uhr = null, zusatz = {};
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function txt(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function wert(v, k) { return typeof v === 'function' ? v(k) : v; }
  function mehrzahl(n, eins, viele) { return n === 1 ? eins : n + ' ' + viele; }
  function oben() { try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ } }

  // ---------- Welche Anträge? Entweder-oder: nie beide Wege zugleich ohne Hinweis ----------
  var STATT = { ggeld: ['wohngeld', 'kiz'], gsa: ['wohngeld', 'kiz'], hlu: ['wohngeld', 'kiz'] };
  function schliesstAus(x, y) { return (STATT[x] || []).indexOf(y) >= 0 || (STATT[y] || []).indexOf(x) >= 0; }
  function vorwahl() { var l = []; h.ids.forEach(function (id) { if (!l.some(function (y) { return schliesstAus(id, y); })) l.push(id); }); return l; }
  function gewaehlt() { return h.ids.concat(h.moeglich).filter(function (id) { return wahl.indexOf(id) >= 0; }); }

  // ---------- Stand je Antrag ----------
  // Offene Fragen wie im Fragen-Bildschirm: jede Sache einmal, auch wenn mehrere Anträge sie brauchen
  function offene() { return Antragsfragen.offen().filter(function (e) { return !e.x.weiter && e.x.grund !== 'pruefen'; }); }
  function fuer(l, T) { return l.filter(function (e) { return e.fuer.some(function (t) { return t.antrag === T.antrag; }); }); }
  function haushaltFehlt(l) { return Antragsfragen.haushaltOffen() && !l.some(function (e) { return e.x.seite === 'person' || e.x.seite === 'haushalt'; }); } // „Wer lebt bei dir?“ zählt mit, solange es niemand bestätigt hat
  function rechnen() {
    clearTimeout(uhr); var n = ++lauf; stand = {}; var l = offene(), extra = haushaltFehlt(l) ? 1 : 0; stand.gesamt = l.length + extra; stand.antrag = {}; var arbeit = [];
    gewaehlt().forEach(function (id) {
      var T = h.tabelle(id), s = Antragsfragen.antragStand(T), o = { id: id, T: T, offen: fuer(l, T).length + extra, ende: s.ende, sperre: fuer(l, T).some(function (e) { return /^(widerspruch|sperre|haushaltNeu|personenwechsel)$/.test(e.x.grund || ''); }), r: null, fertig: null }; stand.antrag[id] = o; if (o.ende) return;
      try { o.ohne = Antragsfragen.ohneFormular(T); } catch (e) { o.ohne = null; } arbeit.push(o);
    });
    // Rechnen in kleinen Schritten, damit das Handy dazwischen reagiert
    var weiter = function () {
      if (n !== lauf || !h || !h.gilt()) return; var o = arbeit[0], t = Date.now(); if (!o) { stand.fertig = true; if (seite === 'uebersicht') zeilenNeu(); if (stand.dann) { var f = stand.dann; stand.dann = null; f(); } return; }
      try { if (!o.r) o.r = FormularePaket.beginnen({ T: o.T, e: h.umgebung(o.T), tabellen: h.hilfstabellen }); while (Date.now() - t < 24) if (o.r.schritt()) { o.fertig = o.r.ergebnis; break; } } catch (e) { o.fertig = { gesperrt: true, formulare: [], offen: [] }; }
      if (o.fertig) { arbeit.shift(); if (seite === 'uebersicht') zeilenNeu(); } uhr = setTimeout(weiter, 0);
    }; uhr = setTimeout(weiter, 0);
  }
  function wennFertig(fn) { if (stand.fertig) fn(); else stand.dann = fn; }

  // ---------- Übersicht ----------
  function kopfzeile(t, unter) { box.textContent = ''; box.className = 'aw fs'; var u = el('h2', '', t); u.tabIndex = -1; box.appendChild(u); if (unter) box.appendChild(el('p', 'aw-klein', unter)); return u; }
  function uebersicht(fokus) {
    seite = 'uebersicht'; var u = kopfzeile('Deine Formulare'); if (!wahl.length && !h.ids.length && !h.moeglich.length) { box.appendChild(el('p', '', 'Noch kein Antrag passt zu deinen Angaben.')); return; }
    var liste = el('div', 'fs-liste'); box.appendChild(liste); h.ids.forEach(function (id) { liste.appendChild(zeile(id)); });
    if (h.moeglich.length) { var d = el('details', 'aw-mehr'); d.open = h.moeglich.some(function (id) { return wahl.indexOf(id) >= 0; }); d.appendChild(el('summary', '', 'Auch möglich (' + h.moeglich.length + ')')); h.moeglich.forEach(function (id) { d.appendChild(zeile(id)); }); box.appendChild(d); }
    var m = el('p', 'aw-meldung'); m.setAttribute('role', 'status'); box.appendChild(m); var k = el('div', 'aw-unten'); k.setAttribute('data-fs', 'knoepfe'); box.appendChild(k);
    var f = el('p', 'aw-klein fs-netz', NETZ[h.netz]); box.appendChild(f); rechnen(); zeilenNeu(); if (fokus !== false) { u.focus({ preventScroll: true }); oben(); }
  }
  var NETZ = { holt: 'Beim Speichern holt SoLo die leeren Formulare beim Amt. Von deinen Angaben wird dabei nichts gesendet.', dabei: 'SoLo füllt die Formulare auf deinem Gerät aus. Deine Angaben werden nicht gesendet.', selbst: 'Die leeren Formulare lädst du beim Amt herunter. SoLo füllt sie auf deinem Gerät aus.' };
  function zeile(id) {
    var w = el('div', 'fs-zeile'); w.setAttribute('data-fs-antrag', id); var l = el('label', 'fs-wahl'), c = el('input'); c.type = 'checkbox'; c.checked = wahl.indexOf(id) >= 0; c.addEventListener('change', function () { wahl = c.checked ? wahl.concat(id) : wahl.filter(function (x) { return x !== id; }); h.kiste.wahl = wahl; spaeter = {}; h.fragen(gewaehlt()); rechnen(); zeilenNeu(); });
    l.appendChild(c); l.appendChild(el('b', '', h.name(id))); w.appendChild(l); var s = el('div', 'fs-stand'); w.appendChild(s); return w;
  }
  function zeilenNeu() {
    if (!box || seite !== 'uebersicht') return; [].slice.call(box.querySelectorAll('[data-fs-antrag]')).forEach(function (w) { var id = w.getAttribute('data-fs-antrag'), s = w.querySelector('.fs-stand'), d = s.querySelector('details'), auf = !!d && d.open; s.textContent = ''; standZeigen(s, id, auf); }); knoepfe();
  }
  function standText(o) { return o.ende ? 'Passt im Moment nicht' : o.sperre ? 'Erst eine Frage klären' : o.offen ? (o.offen === 1 ? 'Noch 1 Angabe offen' : 'Noch ' + o.offen + ' Angaben offen') : 'Alle Angaben sind da'; }
  function standZeigen(s, id, auf) {
    var o = (stand.antrag || {})[id]; var gegen = gewaehlt().filter(function (y) { return y !== id && schliesstAus(id, y); }); if (gegen.length) s.appendChild(el('p', 'aw-klein fs-gegen', 'Gibt es nicht gleichzeitig mit: ' + gegen.map(h.name).join(', '))); if (!o) return;
    s.appendChild(el('p', 'fs-offen' + (o.offen || o.ende || o.sperre ? '' : ' fs-voll'), standText(o))); if (o.ende) { s.appendChild(el('p', 'aw-klein', o.ende)); return; }
    var d = el('details', 'fs-mehr'); d.open = auf; d.appendChild(el('summary', '', 'Einzelheiten')); s.appendChild(d); var v = h.vorab && h.vorab(id);
    if (!o.fertig) d.appendChild(el('p', 'aw-klein', 'Einen Moment …')); else if (!o.sperre) {
      formulareVon(o).forEach(function (f) { var p = el('div', 'fs-form'); p.appendChild(el('b', '', f.name)); p.appendChild(el('p', 'aw-klein', f.ohne ? 'Brief mit deinen Angaben, ohne amtliches Formular' : mehrzahl(f.drin, 'Eine Stelle ist schon ausgefüllt', 'Stellen sind schon ausgefüllt'))); var l = luecken(o, f); if (l.length) { var u = el('ul', 'fs-luecken'); l.slice(0, 6).forEach(function (t) { u.appendChild(el('li', '', t)); }); if (l.length > 6) u.appendChild(el('li', '', 'und ' + (l.length - 6) + ' weitere')); p.appendChild(el('p', 'aw-klein', 'Es fehlt noch:')); p.appendChild(u); } d.appendChild(p); });
      (o.fertig.formulare || []).filter(function (x) { return x.x.nurFuer; }).forEach(function (x) { d.appendChild(stelleFrage(x.x)); });
    }
    if (v) { d.appendChild(el('p', 'aw-klein', 'Der Antrag zählt ab dem Tag, an dem er beim Amt ankommt.')); d.appendChild(knopf('aw-link', 'Heute schon Bescheid geben', v)); } d.appendChild(knopf('aw-link', 'Diesen Antrag einzeln öffnen', function () { h.antrag(id); }));
  }
  function stelleFrage(x) { var w = el('div', 'fs-stelle'), r = el('div', 'aw-reihe'); w.appendChild(el('p', '', 'Ist diese Stelle für dich zuständig: ' + x.nurFuer + '?')); [['ja', 'Ja'], ['nein', 'Nein']].forEach(function (y) { var b = knopf('aw-chip', y[1], function () { zusatz[x.nurFuer] = y[0]; zeilenNeu(); }); b.setAttribute('aria-pressed', String(zusatz[x.nurFuer] === y[0])); r.appendChild(b); }); w.appendChild(r); return w; }
  function knoepfe() {
    var k = box.querySelector('[data-fs="knoepfe"]'); if (!k) return; k.textContent = ''; var n = stand.gesamt || 0, l = gewaehlt(), geht = l.some(function (id) { var o = (stand.antrag || {})[id]; return o && !o.ende && !o.sperre; }); if (!l.length || !stand.antrag) return;
    if (n) k.appendChild(knopf('aw-weiter', 'Fehlendes ergänzen (' + n + ')', function () { spaeter = {}; ergaenzen(); }));
    if (geht) k.appendChild(knopf(n ? 'aw-chip aw-zwei' : 'aw-weiter', n ? 'So speichern' : 'Formulare speichern', function () { speichern(); }));
  }

  // ---------- Formulare eines Antrags, wie sie gespeichert werden ----------
  function brauchbar(x) { return !!x.x.vordruck && (!x.x.nurFuer || zusatz[x.x.nurFuer] === 'ja'); }
  function formulareVon(o) {
    var l = ((o.fertig || {}).formulare || []).filter(brauchbar).map(function (f) { return { o: o, f: f, name: formularName(o, f.x), drin: f.liste.length }; }); if (l.length) return l;
    return ((o.ohne || {}).liste || []).map(function (d) { return { o: o, ohne: d, name: o.T.name + ': Antrag ohne Formular' + ((o.ohne.liste.length > 1 && d.name) ? ' für ' + d.name : ''), drin: 0 }; });
  }
  function formularName(o, x) { var a = h.akte().personen, p = a[x.person || 0]; return (h.vordruckName(o.id, x.vordruck) || x.name || 'Formular') + (x.person && p && a.length > 1 ? ' für ' + (txt(p.vor) || (p.rolle === 'kind' ? 'ein Kind' : 'eine weitere Person')) : ''); }
  function frageText(o, x) { try { var e = h.umgebung(o.T), k = FormularePaket.kontext(e, x), q = FormularePaket.frage(o.T, x, h.hilfstabellen), t = q ? txt(wert(q.text, k)) : '', w = !x.person ? '' : k.name !== 'Diese Person' ? k.name : { kind: 'Kind', partner: 'Partnerin oder Partner' }[(k.p || {}).rolle] || 'weitere Person'; return t && w && t.indexOf(w) < 0 ? t + ' (' + w + ')' : t; } catch (e) { return ''; } }
  // Was fehlt in diesem Formular? Offene Fragen, dann was SoLo nicht fragt (Unterschrift, Konto …)
  function luecken(o, f) {
    var l = [], dazu = function (t) { if (t && l.indexOf(t) < 0) l.push(t); }; if (f.f) { f.f.fehlt.forEach(function (i) { dazu(frageText(o, o.fertig.offen[i].x)); }); } else if (o.fertig) o.fertig.offen.forEach(function (y) { dazu(frageText(o, y.x)); }); return l;
  }
  // Gewählte Anträge ohne Datei: nie still weglassen. → [{ id, name, text }]
  function ohneDatei(l) {
    return gewaehlt().filter(function (id) { return !l.some(function (f) { return f.o.id === id; }); }).map(function (id) { var o = (stand.antrag || {})[id] || {}; return { id: id, name: h.name(id), text: o.ende ? 'Passt im Moment nicht' : o.sperre ? 'Erst eine Frage klären, dann füllt SoLo aus.' : o.offen ? 'Noch keine Datei. Ergänze erst, was fehlt.' : 'Diesen Antrag öffnest du einzeln.' }; });
  }
  function vonHand(o, f, erg) { var l = [], T = o.T, N = FragenVerzeichnis.fuer(T), e = h.umgebung(T); if (!f.f) return ['Datum und Unterschrift']; try { N.vonHand(e, f.f.x, erg).forEach(function (k) { var t = Antragsfragen.handText(T, f.f.x, k, f.f.liste); if (!/^(hinweis|pruefen):/.test(k) && t && l.indexOf(t) < 0) l.push(t); }); } catch (_) { l = ['Datum und Unterschrift']; } return l; }

  // ---------- Fehlendes ergänzen: der Fragen-Bildschirm, eingebettet ----------
  function naechsteFrage() { if (Antragsfragen.haushaltOffen()) return { haushalt: true }; return Antragsfragen.zeilen().filter(function (z) { return z.offen && !z.hinweis && !spaeter[z.key]; })[0] || null; }
  var offenKey = '', platz = null;
  function ergaenzen() {
    var z = naechsteFrage(); if (!z) { uebersicht(); return; } seite = 'fragen'; box.textContent = ''; box.className = 'aw fs';
    var n = offene().length + (haushaltFehlt(offene()) ? 1 : 0), k = el('div', 'fs-kopf'); k.appendChild(el('span', 'fs-rest', 'noch ' + n)); k.appendChild(knopf('aw-link', 'Zu den Formularen', function () { Antragsfragen.verlassen(); uebersicht(); })); box.appendChild(k);
    platz = el('div', 'aw af'); box.appendChild(platz); h.kasten(platz); if (z.haushalt) { offenKey = ''; Antragsfragen.gehe('haushalt'); } else { offenKey = z.key; if (!Antragsfragen.bearbeiten(z.key)) { spaeter[z.key] = true; ergaenzen(); return; } } oben();
  }
  // Ruft der Fragen-Bildschirm nach „Weiter“ oder „Später“. Steht dieselbe Frage noch offen, war es „Später“: kommt diesmal nicht noch einmal
  function nachFrage() { if (seite !== 'fragen') return; var k = offenKey; offenKey = ''; if (k) Antragsfragen.zeilen().forEach(function (z) { if (z.key === k && z.offen) Antragsfragen.zeilen().filter(function (y) { return y.offen && y.e.seite === z.e.seite; }).forEach(function (y) { spaeter[y.key] = true; }); }); ergaenzen(); }

  // ---------- Speichern ----------
  function dateiname(t) { return t.replace(/[ÄÖÜäöüß]/g, function (z) { return { 'Ä': 'Ae', 'Ö': 'Oe', 'Ü': 'Ue', 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' }[z]; }).normalize('NFD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90) + '.pdf'; }
  function melde(t) { var m = box && box.querySelector('.aw-meldung'); if (m) m.textContent = t; }
  function speichern(geklaert) {
    var n0 = lauf; [].slice.call(box.querySelectorAll('.aw-unten button')).forEach(function (b) { b.disabled = true; }); melde('Einen Moment, SoLo füllt die Formulare aus …');
    wennFertig(function () {
      if (n0 !== lauf || !h.gilt()) return; if (!geklaert && h.abgleich && h.abgleich(function () { h.fragen(gewaehlt()); uebersicht(); wennFertig(function () { speichern(true); }); })) return;
      var l = []; gewaehlt().forEach(function (id) { var o = stand.antrag[id]; if (o && !o.ende && !o.sperre && o.fertig && !o.fertig.gesperrt) l = l.concat(formulareVon(o)); }); var ohne = ohneDatei(l); if (!l.length) { ergebnis = { dateien: [], ohne: ohne }; fertig(); return; }
      var braucht = []; l.forEach(function (f) { if (f.f) braucht.push({ id: f.o.id, n: f.f.x.vordruck, name: f.name }); }); h.holen(braucht, melde, function (da) {
        // Fehlen alle leeren Vordrucke eines Antrags, nimmt SoLo den Antrag ohne amtliches Formular (src/antrag-fertig.js), wenn es ihn gibt
        gewaehlt().forEach(function (id) { var o = stand.antrag[id], m = l.filter(function (f) { return f.o === o && f.f; }); if (!m.length || !(o.ohne && o.ohne.liste.length) || m.some(function (f) { return da(id, f.f.x.vordruck); })) return; var i = l.indexOf(m[0]); l = l.filter(function (f) { return f.o !== o; }); l.splice.apply(l, [i, 0].concat(formulareVon({ T: o.T, ohne: o.ohne, id: id, fertig: null }).map(function (f) { f.o = o; return f; }))); }); fuellen(l, da);
      });
    });
  }
  // da(id, n) → Bytes des leeren Vordrucks oder null
  function fuellen(l, da) {
    var n = ++lauf, gilt = function () { return n === lauf && !!h && h.gilt(); }; seite = 'fuellt'; kopfzeile('Deine Formulare'); var m = el('p', 'aw-meldung', 'Einen Moment, SoLo füllt die Formulare aus …'); m.setAttribute('role', 'status'); box.appendChild(m); var dateien = [], w = null;
    return h.werk().then(function (x) { w = x; return l.reduce(function (vor, f, i) { return vor.then(function () {
      if (!gilt()) return null; melde('Formular ' + (i + 1) + ' von ' + l.length + ' …'); var d = { f: f, name: f.name, luecken: luecken(f.o, f), hand: vonHand(f.o, f) }; dateien.push(d);
      if (f.ohne) return AntragFertig.pdf(w.L, f.ohne, w.schrift).then(function (b) { d.bytes = b; }, function () { d.fehler = 'geht'; });
      var roh = da(f.o.id, f.f.x.vordruck); if (!roh) { d.fehler = 'fehlt'; return null; }
      return h.fuellen(f.o.id, f.f.x, f.f.liste, roh, w).then(function (erg) { if (!erg || !erg.bytes || erg.nameZuLang || erg.blattLeer || erg.leer) { d.fehler = 'geht'; return; } d.bytes = erg.bytes; d.hand = vonHand(f.o, f, erg); }).catch(function () { d.fehler = 'geht'; });
    }); }, Promise.resolve()); }).then(function () {
      if (!gilt()) return null; var gut = dateien.filter(function (d) { return d.bytes; }); ergebnis = { dateien: dateien, w: w, ohne: ohneDatei(l) }; if (!gut.length) { fertig(); return null; } melde('SoLo legt alles in eine Datei …');
      return paket(w, gut).then(function (b) { if (!gilt()) return null; ergebnis.paket = b; ergebnis.name = ergebnis.ohne.length || dateien.some(function (d) { return d.luecken.length || !d.bytes; }) ? 'Formulare-unvollstaendig.pdf' : 'Formulare.pdf'; return Promise.resolve(h.ausgeben(b, ergebnis.name)).then(function () { ergebnis.gespeichert = true; }); }, function () { ergebnis.einzeln = true; });
    }).then(function () { if (!gilt()) return; gewaehlt().forEach(function (id) { var o = stand.antrag[id], g = o && o.fertig ? dateien.filter(function (d) { return d.bytes && d.f.o === o && d.f.f; }).map(function (d) { return d.f.f.x; }) : []; if (g.length && h.erzeugt) h.erzeugt(o.T, g, h.umgebung(o.T)); }); fertig(); }, function () { if (!gilt()) return; ergebnis = { dateien: [], ohne: [] }; fertig(); });
  }
  // Eine Datei zum Drucken: vorn das Beiblatt, dann jedes Formular. Was sich nicht einbetten lässt (geschützte Dateien der Ämter), kommt als Bild jeder Seite hinein; die einzelne Datei bleibt das Original
  function paket(w, gut) {
    var ziel = null; return w.L.PDFDocument.create().then(function (z) { ziel = z; return beiblatt(w, ziel, gut); }).then(function () {
      return gut.reduce(function (vor, d) { return vor.then(function () { return PdfAusfuellen.zusammen(w.L, [d.bytes]).then(function (b) { return w.L.PDFDocument.load(b); }).then(function (q) { return ziel.copyPages(q, q.getPageIndices()); }).then(function (s) { if (d.f.f && !d.f.f.liste.length && !s.length) throw new Error('leer'); s.forEach(function (x) { ziel.addPage(x); }); }).catch(function () { return bilder(w, ziel, d.bytes); }); }); }, Promise.resolve());
    }).then(function () { return ziel.save(); });
  }
  function bilder(w, ziel, bytes) {
    var auf = w.P.getDocument({ data: bytes.slice(), isEvalSupported: false }); return auf.promise.then(function (doc) {
      var i = 0, eine = function () {
        if (i++ >= doc.numPages) return Promise.resolve(); return doc.getPage(i).then(function (p) {
          var g = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); var x = c.getContext('2d', { alpha: false }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
          return p.render({ canvasContext: x, viewport: v, intent: 'print' }).promise.then(function () { var s = atob(c.toDataURL('image/jpeg', 0.88).split(',')[1]), z = new Uint8Array(s.length); for (var j = 0; j < s.length; j++) z[j] = s.charCodeAt(j); c.width = c.height = 0; return ziel.embedJpg(z); }).then(function (b) { ziel.addPage([g.width, g.height]).drawImage(b, { x: 0, y: 0, width: g.width, height: g.height }); p.cleanup(); });
        }).then(eine); }; return eine().then(function () { return doc.destroy(); });
    });
  }
  // Beiblatt: je Formular, was noch fehlt und was man selbst einträgt. Immer deutsch wie die Formulare
  function beiblattZeilen(gut, dazu, ohne) {
    var l = [['t', 'Das trägst du noch ein']]; l.push(['p', gut.some(function (d) { return d.luecken.length; }) ? 'Die Formulare sind noch nicht vollständig. Nur dieses Blatt behältst du, die Formulare gehen an das Amt.' : 'Dieses Blatt behältst du, die Formulare gehen an das Amt.']);
    gut.forEach(function (d) { l.push(['h', d.name]); d.luecken.forEach(function (t) { l.push(['o', t]); }); d.hand.forEach(function (t) { l.push(['o', t]); }); }); if (dazu && dazu.length) { l.push(['h', DAZU]); dazu.forEach(function (t) { l.push(['p', t]); }); } if (ohne && ohne.length) { l.push(['h', 'Noch nicht in dieser Datei']); ohne.forEach(function (x) { l.push(['p', x.name]); }); } return l;
  }
  var DAZU = 'Je nach deinen Antworten kommt noch dazu';
  function dazuKommt() { var l = []; gewaehlt().forEach(function (id) { var o = stand.antrag[id]; ((o && o.fertig && o.fertig.spaeter) || []).forEach(function (x) { var t = h.vordruckName(id, x.vordruck) || x.name; if (t && l.indexOf(t) < 0) l.push(t); }); }); return l; }
  function beiblatt(w, ziel, gut) {
    var s = w.schrift, F = w.L.StandardFonts, laden = s ? Promise.resolve().then(function () { ziel.registerFontkit(s.fontkit.default || s.fontkit); return ziel.embedFont(s.schrift); }).then(function (f) { return [f, f]; }) : Promise.all([ziel.embedFont(F.Helvetica), ziel.embedFont(F.HelveticaBold)]);
    return laden.then(function (f) {
      var p = null, y = 0, rand = 56, breit = 595 - 2 * rand, sauber = function (t) { return s ? t : t.replace(/[„“”]/g, '"').replace(/[‚‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\u0020-\u007e\u00a0-\u00ff€]/g, '?'); }, neu = function () { p = ziel.addPage([595, 842]); y = 842 - rand; };
      var zeile = function (t, gr, fett, ein, kasten) { var worte = sauber(t).split(' '), z = '', erste = true, raus = function () { if (y < rand + gr) neu(); if (kasten && erste) p.drawRectangle({ x: rand, y: y - 1, width: 9, height: 9, borderWidth: 0.8, borderColor: w.L.rgb(0.2, 0.2, 0.2) }); p.drawText(z, { x: rand + ein, y: y, size: gr, font: f[fett ? 1 : 0] }); y -= gr * 1.4; erste = false; }; worte.forEach(function (x) { var v = z ? z + ' ' + x : x; if (z && f[fett ? 1 : 0].widthOfTextAtSize(v, gr) > breit - ein) { raus(); z = x; } else z = v; }); if (z) raus(); };
      neu(); beiblattZeilen(gut, dazuKommt(), ergebnis.ohne).forEach(function (x) { if (x[0] === 't') { zeile(x[1], 18, true, 0); y -= 4; } else if (x[0] === 'h') { y -= 10; if (y < rand + 50) neu(); zeile(x[1], 12.5, true, 0); y -= 2; } else zeile(x[1], 11, false, x[0] === 'o' ? 18 : 0, x[0] === 'o'); });
    });
  }

  // ---------- Ergebnis ----------
  var FEHLER = { fehlt: 'Das leere Formular ließ sich nicht holen.', geht: 'Das ließ sich nicht ausfüllen. Öffne diesen Antrag einzeln.' };
  function fertig() {
    seite = 'fertig'; var l = ergebnis.dateien, gut = l.filter(function (d) { return d.bytes; }), schlecht = l.filter(function (d) { return !d.bytes; }), fehlt = gut.some(function (d) { return d.luecken.length; }), u = kopfzeile(!gut.length ? (l.length || !ergebnis.ohne.length ? 'Das hat nicht geklappt' : 'Noch keine Formulare') : ergebnis.gespeichert ? 'Gespeichert' : 'Deine Formulare sind ausgefüllt');
    if (gut.length) box.appendChild(el('p', fehlt ? 'aw-karte aw-offen fs-hinweis' : '', fehlt ? 'Die Formulare sind noch nicht vollständig. Was fehlt, steht unten und auf dem ersten Blatt der Datei.' : 'Lies alles einmal durch. Du unterschreibst die Anträge, nicht SoLo.')); else if (l.length || !ergebnis.ohne.length) box.appendChild(el('p', '', 'Prüfe das Internet und versuch es noch einmal. Deine Angaben sind gespeichert.'));
    var w = el('div', 'fs-liste'); box.appendChild(w); gut.concat(schlecht).forEach(function (d) {
      var z = el('div', 'fs-zeile'); z.setAttribute('data-fs-datei', d.name); z.appendChild(el('b', '', d.name)); if (!d.bytes) { z.appendChild(el('p', 'aw-klein', FEHLER[d.fehler] || FEHLER.geht)); w.appendChild(z); return; }
      var alle = d.luecken.concat(d.hand), e = el('details', 'fs-mehr'); e.appendChild(el('summary', '', 'Das trägst du noch ein (' + alle.length + ')')); var ul = el('ul', 'fs-luecken'); alle.forEach(function (t) { ul.appendChild(el('li', '', t)); }); e.appendChild(ul); z.appendChild(e);
      z.appendChild(knopf('aw-link', 'Einzeln speichern', function () { Promise.resolve(h.ausgeben(d.bytes, dateiname(d.name))).then(function () { melde(d.name + ': gespeichert.'); }, function () { melde('Das hat nicht geklappt. Versuch es noch einmal.'); }); })); w.appendChild(z);
    });
    ergebnis.ohne.forEach(function (x) { var z = el('div', 'fs-zeile'); z.setAttribute('data-fs-ohne', x.id); z.appendChild(el('b', '', x.name)); z.appendChild(el('p', '', x.text)); if (!stand.gesamt || !stand.antrag[x.id].offen) z.appendChild(knopf('aw-link', 'Diesen Antrag einzeln öffnen', function () { h.antrag(x.id); })); w.appendChild(z); });
    var sp = gut.length ? dazuKommt() : []; if (sp.length) box.appendChild(el('p', 'aw-klein', DAZU + ': ' + sp.join(', '))); var m = el('p', 'aw-meldung'); m.setAttribute('role', 'status'); box.appendChild(m); var k = el('div', 'aw-unten'); if (stand.gesamt) k.appendChild(knopf('aw-weiter', 'Fehlendes ergänzen (' + stand.gesamt + ')', function () { spaeter = {}; ergaenzen(); }));
    if (ergebnis.paket) k.appendChild(knopf(stand.gesamt ? 'aw-chip aw-zwei' : 'aw-weiter', 'Noch einmal speichern oder teilen', function () { h.ausgeben(ergebnis.paket, ergebnis.name); })); k.appendChild(knopf('aw-link', 'Zurück zur Übersicht', function () { uebersicht(); })); box.appendChild(k); u.focus({ preventScroll: true }); oben();
  }

  function oeffnen(ziel, haken) { box = ziel; h = haken; lauf++; spaeter = {}; zusatz = h.kiste.stelle = h.kiste.stelle || {}; ergebnis = null; var alle = h.ids.concat(h.moeglich); wahl = (h.kiste.wahl || vorwahl()).filter(function (x) { return alle.indexOf(x) >= 0; }); h.fragen(gewaehlt()); uebersicht(); }
  function zurueck() { if (!h || seite === 'uebersicht') return false; if (seite === 'fragen') { Antragsfragen.verlassen(); } lauf++; uebersicht(); return true; }
  function zuruecksetzen() { lauf++; clearTimeout(uhr); if (h) Antragsfragen.zuruecksetzen(); h = null; box = null; seite = ''; stand = {}; ergebnis = null; }
  return { oeffnen: oeffnen, zurueck: zurueck, zuruecksetzen: zuruecksetzen, seite: function () { return seite ? 'formulare:' + seite : ''; }, gehe: function () { if (h) uebersicht(); }, nochmal: function () { if (!h) return false; h.fragen(gewaehlt()); uebersicht(); return true; }, nachFrage: nachFrage, schliesstAus: schliesstAus, beiblattZeilen: beiblattZeilen, standText: standText };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FormulareSeite;
