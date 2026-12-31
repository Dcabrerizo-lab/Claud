// Seite „Konto und Nummern“ für alle Anträge mit dem Fragen-Bildschirm (src/antragsfragen.js, ctx.konto): fragt nur, was der geöffnete Antrag braucht oder schon gespeichert ist.
// Derselbe Speicher wie beim Jobcenter-Antrag (lotse.akte-privat: { inhaber, iban, fuer, personen: { <id>: { steuer, rv, geschlecht, kgnr, fuer } } }), nie in der Akte. Prüfziffern: src/akte.js.
// Gespeichert wird bei jeder Eingabe; falsche Nummern bleiben sichtbar markiert und kommen nie in ein Formular.
var AntragKonto = (function () {
  'use strict';
  /* global Akte, PersonenStand */
  var A = function () { return typeof Akte !== 'undefined' ? Akte : typeof require === 'function' ? require('./akte.js') : null; }, nr = 0;
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : typeof require === 'function' ? require('./personen-stand.js') : null; };
  var GESCHLECHT = [['m', 'männlich'], ['w', 'weiblich'], ['d', 'divers'], ['k', 'keine Angabe']];
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function txt(v) { return String(v == null ? '' : v).trim(); }
  // o: { akte, privat (oder null), brauch: { konto, steuer: [Personen-Nummern], geschlecht: [Personen-Nummern], kgnr: [Personen-Nummern] }, speichern(privat oder null), fertig(privat oder null) }
  function zeigen(box, o) {
    var p = o.privat ? JSON.parse(JSON.stringify(o.privat)) : {}; p.personen = p.personen || {}; A().menschMerken(o.akte); A().privatPassend(o.akte, p, true);
    var gesagt = {}, ich = o.akte.personen[0], merken = function () { o.speichern(JSON.parse(JSON.stringify(p))); }, nochmal = function () { zeigen(box, Object.assign({}, o, { privat: p })); };
    box.textContent = ''; box.className = 'aw af'; var h = el('h2', '', 'Konto und Nummern'); h.tabIndex = -1; box.appendChild(h);
    box.appendChild(el('p', 'aw-klein', 'SoLo merkt sie sich verschlüsselt auf diesem Gerät. So musst du sie beim nächsten Antrag nicht neu eingeben. Was du nicht zur Hand hast, lässt du leer.'));
    var feld = function (karte, z, id, text, pruef, falsch, wem) {
      var w = el('div', 'aw-feld'), l = el('label', '', text), n = el('input'), m = el('p', 'aw-klein aw-falsch'); n.id = 'ak' + (++nr); l.htmlFor = n.id; m.id = n.id + 'm'; n.type = 'text'; n.setAttribute('autocomplete', 'off'); n.setAttribute('data-ak', id); n.value = z[id] || '';
      var zeig = function () { var schlecht = !!txt(n.value) && !!pruef && !pruef(n.value); w.classList.toggle('fehlt', schlecht); m.textContent = schlecht ? falsch : ''; if (schlecht) { n.setAttribute('aria-invalid', 'true'); n.setAttribute('aria-describedby', m.id); } else { n.removeAttribute('aria-invalid'); n.removeAttribute('aria-describedby'); } };
      n.addEventListener('input', function () { z[id] = n.value; z.fuer = z.fuer || A().wer(wem); merken(); if (w.classList.contains('fehlt')) zeig(); }); n.addEventListener('change', zeig); w.appendChild(l); w.appendChild(n); w.appendChild(m); if (n.value) zeig(); karte.appendChild(w);
    };
    // Name oder Geburtsdatum seit dem Eintippen geändert: nachfragen, ob die Nummern noch zu dieser Person gehören
    // Ist es ganz offen (Zwillinge, Vater und Sohn, anderer Name ohne Datum), zeigt die Karte erst nach der Antwort etwas: → true. Die Antwort gilt für alle Anträge (o.antwort)
    // Offen, ob noch derselbe Mensch auf der Karte steht (gemeinsamer Merker, src/personen-stand.js): dieselbe Frage wie in jedem Antrag, auch wenn noch keine Nummer da ist. Vorher nichts eintippen lassen
    var unklar = PS().unklar(o.akte), frage = function (karte, z, wem, weg) {
      var i = o.akte.personen.indexOf(wem), kk = { a: o.akte, p: wem, i: i, x: { person: i } }, q = PS().frage(); karte.appendChild(el('p', 'aw-fett', q.text(kk))); karte.appendChild(el('p', 'aw-klein', q.hilfe(kk)));
      q.wahl(kk).forEach(function (x) { var b = knopf('aw-chip', x[1], function () { var f0 = z.fuer; if (x[0] === 'ja') weg(); if (o.antwort) o.antwort(wem, x[0] !== 'ja', f0); if (x[0] !== 'ja' && z.fuer) z.fuer = A().wer(wem); merken(); nochmal(); }); b.setAttribute('data-ak-person', x[0]); karte.appendChild(b); }); return true;
    };
    var geaendert = function (karte, z, wem, weg) { if (unklar.indexOf(wem.id) >= 0) return frage(karte, z, wem, weg); if (!z.fuer || (A().menschKennt(z.fuer, wem) && A().passung(z.fuer, wem) === 'gleich') || JSON.stringify(z.fuer) === JSON.stringify(A().wer(wem))) return false; karte.appendChild(el('p', 'aw-klein aw-pruefen', 'Name oder Geburtsdatum wurde geändert. Prüfe, ob das hier noch zu ' + (txt(wem.vor) || 'dieser Person') + ' gehört.')); karte.appendChild(knopf('aw-chip', 'Ja, gehört noch dazu', function () { var f0 = z.fuer; if (o.antwort) o.antwort(wem, true, f0); z.fuer = A().wer(wem); merken(); nochmal(); }));
      if (A().passung(z.fuer, wem) !== 'unklar') return false; karte.appendChild(knopf('aw-chip', 'Nein, eine andere Person', function () { weg(); merken(); if (o.antwort) o.antwort(wem, false); nochmal(); })); return true; };
    var b = o.brauch || {}, k;
    if (b.konto || txt(p.iban)) {
      k = el('div', 'aw-karte'); k.appendChild(el('h3', '', 'Konto')); var ktoOffen = geaendert(k, p, ich, function () { delete p.iban; delete p.inhaber; delete p.fuer; }); if (!ktoOffen) feld(k, p, 'iban', 'IBAN', A().iban, 'Diese IBAN stimmt nicht. Vergleiche sie mit deiner Bankkarte.', ich);
      if (!ktoOffen) feld(k, p, 'inhaber', 'Konto gehört (leer lassen, wenn es dein eigenes ist)', null, '', ich); box.appendChild(k);
    }
    o.akte.personen.forEach(function (q, i) {
      var z = p.personen[q.id] || {}, st = (b.steuer || []).indexOf(i) >= 0 || !!txt(z.steuer), ge = (b.geschlecht || []).indexOf(i) >= 0 || !!z.geschlecht, kn = (b.kgnr || []).indexOf(i) >= 0 || !!txt(z.kgnr); if (!st && !ge && !kn) return; p.personen[q.id] = z;
      k = el('div', 'aw-karte'); k.appendChild(el('h3', '', txt(q.vor) || (i ? 'Weitere Person' : 'Du'))); if (geaendert(k, z, q, function () { delete p.personen[q.id]; })) { box.appendChild(k); return; }
      if (st) feld(k, z, 'steuer', 'Steuer-ID (11 Ziffern)', function (v) { return A().steuer(v) && !A().doppelt(p, 'steuer', q.id); }, 'Diese Steuer-ID stimmt nicht oder steht schon bei einer anderen Person. Du findest sie zum Beispiel auf der Lohnabrechnung.', q);
      if (kn) feld(k, z, 'kgnr', 'Kindergeldnummer, wenn es schon eine gibt', function (v) { return A().kgnr(v) && !A().doppelt(p, 'kgnr', q.id); }, 'So sieht sie aus: 3 Ziffern, dann FK, dann 6 Ziffern. Sie steht im Kindergeldbescheid und auf dem Kontoauszug.', q);
      if (ge) {
        var w = el('fieldset', 'aw-wahl'), r = el('div', 'aw-reihe'); w.setAttribute('data-ak-geschlecht', i); w.appendChild(el('legend', '', 'Geschlecht'));
        GESCHLECHT.forEach(function (x) { var c = knopf('aw-chip', x[1], function () { z.geschlecht = z.geschlecht === x[0] ? '' : x[0]; z.fuer = z.fuer || A().wer(q); merken(); [].slice.call(r.children).forEach(function (y) { y.setAttribute('aria-pressed', 'false'); }); c.setAttribute('aria-pressed', String(z.geschlecht === x[0])); }); c.setAttribute('aria-pressed', String(z.geschlecht === x[0])); r.appendChild(c); }); w.appendChild(r); k.appendChild(w);
      }
      box.appendChild(k);
    });
    box.appendChild(knopf('aw-link', 'Konto und Nummern löschen', function () { if (this.textContent !== 'Wirklich löschen?') { this.textContent = 'Wirklich löschen?'; return; } o.speichern(null); o.fertig(null); }));
    var u = el('div', 'aw-unten'); u.appendChild(knopf('aw-weiter', 'Fertig', function () {
      // Falsche Nummer: erst am Feld sagen, der zweite Tipp geht weiter (Laientest 30.12.2026: Die Seite ging ohne Hinweis zu, Test [konto-falsch])
      [].slice.call(box.querySelectorAll('input[data-ak]')).forEach(function (n) { n.dispatchEvent(new window.Event('change')); }); var f = [].slice.call(box.querySelectorAll('.fehlt input')).filter(function (n) { return gesagt[n.id] !== n.value; })[0]; if (f) { gesagt[f.id] = f.value; f.focus(); return; } // jede falsche Nummer einmal
      o.fertig(JSON.parse(JSON.stringify(p)));
    })); box.appendChild(u);
    try { h.focus({ preventScroll: true }); window.scrollTo(0, 0); } catch (e) { /* alte WebView */ }
  }
  return { zeigen: zeigen };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AntragKonto;
