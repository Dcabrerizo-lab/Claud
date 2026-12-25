// „Vom Papier übernehmen“ (Auftrag David 25.12.2026): Seite im Blatt des Antragswegs. Papier fotografieren oder Datei wählen → lesen auf dem Gerät → „Stimmt das so?“ → bestätigte Werte in den Antrag.
//  - Nie still: Jeder Wert steht mit Haken da. Unsichere Werte sind markiert und nicht angehakt. Steht im Antrag schon etwas anderes, wählt die Person (Behalten ist vorgewählt).
//  - Leben mehrere Personen im Haushalt, fragt SoLo vorher, wem das Papier gehört. Steht ein anderer Name darauf, ist nichts angehakt.
//  - Foto und Text werden nach dem Lesen verworfen; hier bleiben nur die erkannten Werte, solange die Seite offen ist.
//  - Die Unterlagenliste (Antragsmappe) hakt SoLo nur ab, wenn die Person es hier ankreuzt.
// o: { art, person (Nummer), personen, tag, quelle: { foto(art) → Promise | null, datei(file, merk) → Promise | null, nurPdf }, ziele(art, person) → [{ id, lies(), setz(wert), gleich(a, b) }], gilt() → noch dieselbe Öffnung und
//      derselbe Vorgang, liest(an) (Kamera oder Datei wird gelesen), unterlage(sache) oder null, plz (Wohnort), fertig(tun | null, Zahl) } – tun() schreibt die bestätigten Werte
var BelegeSeite = (function () {
  'use strict';
  /* global Belege, BriefLesen */
  var B = function () { return typeof Belege !== 'undefined' ? Belege : typeof require === 'function' ? require('./belege.js') : null; }, nr = 0;
  var ART = {
    ausweis: { h: 'Ausweis', t: 'Fotografiere die Rückseite des Personalausweises. Unten stehen drei Zeilen mit <<<. Beim Reisepass ist es die Seite mit dem Foto.', sache: 'ausweis', liegt: 'Der Ausweis liegt für den Antrag bereit' },
    lohn: { h: 'Lohnabrechnung', t: 'Nimm die neueste Abrechnung. Am besten aus einem Monat ohne Weihnachtsgeld oder andere einmalige Zahlungen.', sache: 'lohn', liegt: 'Alle Lohnabrechnungen, die das Amt haben will, liegen bereit', liegtT: 'Meist braucht das Amt mehrere Monate, nicht nur eine Abrechnung.' },
    miete: { h: 'Mietvertrag', t: 'Fotografiere die Seite mit den Beträgen. Eine Mietbescheinigung geht auch. Hat sich die Miete geändert, nimm das neueste Schreiben.', sache: 'miete', liegt: 'Mietvertrag und Nachweise über Nebenkosten und Heizung liegen bereit' },
    karte: { h: 'Gesundheitskarte', t: 'Fotografiere die Seite mit deinem Namen.', sache: 'karte', liegt: 'Die Gesundheitskarte liegt bereit' }
  };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function txt(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function rufname(o, i) { return txt(o.personen[i].vor) || (i ? 'Person ' + (i + 1) : 'Du'); }
  function kann(q, art) { return !!q && !!ART[art] && !!(q.foto || (q.datei && art !== 'ausweis')); } // im Browser liest die Texterkennung die Zeilen mit <<< nicht zuverlässig
  function anfang(box, titel, unter) { box.textContent = ''; box.className = 'aw af'; var h = el('h2', '', titel); h.tabIndex = -1; box.appendChild(h); if (unter) box.appendChild(el('p', '', unter)); var b = el('div', 'aw-inhalt'); box.appendChild(b); return b; }
  function oben(box) { try { box.querySelector('h2').focus({ preventScroll: true }); window.scrollTo(0, 0); } catch (e) { /* alte WebView */ } }

  // Betrag und Fläche mit Einheit zeigen; gespeichert wird nur die Zahl
  function schoen(id, v) { return /^(grundmiete|nebenkosten|heizkosten|gesamtmiete|brutto|netto)$/.test(id) && cent(v) !== null ? v + ' €' : id === 'flaeche' && /^[\d,]+$/.test(v) ? v + ' m²' : v; }

  function zeigen(box, o) { if (o.art !== 'miete' && o.personen.length > 1) wer(box, o); else aufnehmen(box, Object.assign({}, o, { person: o.art === 'miete' ? 0 : o.person || 0 })); }
  function wer(box, o) {
    var b = anfang(box, 'Wem gehört das Papier?', ART[o.art].h), r = el('div', 'aw-reihe'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', 'Wem gehört das Papier?');
    o.personen.forEach(function (p, i) { var k = knopf('aw-chip', rufname(o, i), function () { aufnehmen(box, Object.assign({}, o, { person: i })); }); k.setAttribute('data-beleg-wer', i); r.appendChild(k); }); b.appendChild(r); selbst(box, o); oben(box);
  }
  function selbst(box, o) { var u = el('div', 'aw-unten ende'); u.appendChild(knopf('aw-link beleg-zurueck', 'Lieber selbst eintippen', function () { abbrechen(); o.fertig(null, 0); })); box.appendChild(u); }
  function aufnehmen(box, o, meldung) {
    var a = ART[o.art], b = anfang(box, a.h, a.t), k = el('div', 'aw-karte'), m = el('p', 'aw-meldung'), q = o.quelle, meine = ++nr; m.setAttribute('role', 'status'); m.textContent = meldung || '';
    if (o.art !== 'miete' && o.personen.length > 1) k.appendChild(el('p', 'aw-fett', o.person ? 'Für ' + rufname(o, o.person) : 'Für dich'));
    var lies = function (holen) {
      if (!o.gilt()) return; var merk = { unsicher: [] }, n = ++nr, da = function () { return n === nr && o.gilt(); }; merk.aktuell = da; m.textContent = 'Einen Moment, SoLo liest das Papier …'; [].forEach.call(k.querySelectorAll('button'), function (x) { x.disabled = true; }); o.liest(true);
      Promise.resolve().then(function () { return holen(merk); }).then(function (text) {
        if (!da()) return; o.liest(false); if (!txt(text)) { aufnehmen(box, o); return; } var teile = zwei(String(text)), erg = B().lesen(o.art, teile[0], { tag: o.tag, unsicher: merk.unsicher, text2: teile[1], erwachsen: o.personen[o.person].rolle !== 'kind' });
        if (erg.leer) { aufnehmen(box, o, (erg.hinweise.concat(gruende(erg)).join(' ') || 'SoLo hat darauf nichts Passendes gefunden.') + ' Du kannst es noch einmal versuchen oder die Angaben selbst eintippen.'); return; }
        pruefen(box, o, erg, B().wem(erg, teile[0], o.personen, o.person));
      }).then(null, function (e) { if (!da()) return; o.liest(false); aufnehmen(box, o, /cancel|abbr/i.test(String(e && (e.message || e))) ? '' : 'Das hat nicht geklappt. Versuch es noch einmal oder tippe die Angaben ein.'); });
    };
    if (q.foto) k.appendChild(knopf('aw-weiter beleg-foto', 'Fotografieren', function () { if (meine === nr) lies(function () { return q.foto(o.art); }); }));
    if (q.datei && o.art !== 'ausweis') {
      var i = el('input', 'vh'); i.type = 'file'; i.id = 'belegDatei'; i.accept = q.nurPdf ? 'application/pdf,.pdf' : 'image/*,application/pdf,.pdf'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true'); k.appendChild(i);
      k.appendChild(knopf(q.foto ? 'aw-chip beleg-datei' : 'aw-weiter beleg-datei', q.nurPdf ? 'PDF auswählen' : 'Foto oder PDF auswählen', function () { if (meine === nr) { i.value = ''; i.click(); } }));
      i.addEventListener('change', function () { var f = i.files && i.files[0]; if (!f || meine !== nr) return; if (f.size > 20 * 1024 * 1024) { m.textContent = 'Die Datei ist zu groß.'; return; } lies(function (merk) { return q.datei(f, merk); }); });
    }
    k.appendChild(el('p', 'aw-klein', 'Gelesen wird auf deinem Gerät. SoLo speichert das Foto nicht. Danach prüfst du jeden Wert, bevor er im Antrag steht.')); b.appendChild(k); b.appendChild(m); selbst(box, o); oben(box);
  }
  function gruende(erg) { return erg.werte.map(function (w) { return w.grund ? w.name + ': ' + w.grund : ''; }).filter(Boolean); }
  // Zwei Durchläufe der Texterkennung im Browser: erweiterungen/brief-lesen.js setzt Marken davor, dazwischen und dahinter
  function zwei(t) { var m = /\u2064\u2061\s*([\s\S]*?)\s*\u2064\u2062\s*([\s\S]*?)\s*\u2064\u2063/.exec(t); return m ? [m[1], m[2]] : [typeof BriefLesen !== 'undefined' && BriefLesen.einDurchlauf ? BriefLesen.einDurchlauf(t) : t, '']; }

  function pruefen(box, o, erg, wem) {
    var andere = wem.andere != null, fremd = !!wem.fremd, ort = o.art === 'miete' && !!o.plz && erg.plz.length > 0 && erg.plz.indexOf(o.plz) < 0, sperre = andere || fremd || ort, meine = ++nr, wahl = [], info = [], warn = [], ziele = o.ziele(o.art, o.person);
    var b = anfang(box, 'Stimmt das so?', 'Vergleiche jeden Wert mit dem Papier (' + ART[o.art].h + '). Nur was angehakt ist, kommt in den Antrag.');
    if (andere) warn.push('Auf dem Papier steht ' + rufname(o, wem.andere) + ', nicht ' + (o.person ? rufname(o, o.person) : txt(o.personen[0].vor) || 'du') + '.'); else if (fremd) warn.push('Dieses Papier gehört wahrscheinlich nicht zu ' + (o.person ? rufname(o, o.person) : 'dir') + '. Prüfe Name und Geburtsdatum.'); else if (wem.offen && o.art !== 'miete' && o.personen.length > 1) warn.push('SoLo kann nicht sicher erkennen, zu wem das Papier gehört. Achte auf den Namen.');
    if (ort) warn.push('Auf dem Papier steht eine andere Postleitzahl als deine. Ist das der Vertrag für deine jetzige Wohnung?');
    if (warn.length || erg.hinweise.length) {
      var w = el('div', 'aw-karte aw-offen beleg-hinweis'); warn.concat(erg.hinweise).forEach(function (t) { w.appendChild(el('p', '', t)); });
      if (andere) w.appendChild(knopf('aw-chip beleg-andere', 'Für ' + rufname(o, wem.andere) + ' übernehmen', function () { pruefen(box, Object.assign({}, o, { person: wem.andere }), erg, { passt: true }); })); b.appendChild(w);
    }
    var k = el('div', 'aw-karte beleg-werte'); erg.werte.forEach(function (x) {
      var z = ziele.filter(function (y) { return y.id === x.id; })[0]; if (!z) { if (x.wert) info.push(x); return; }
      var alt = txt(z.lies()), gleich = !!x.wert && !!alt && (z.gleich ? z.gleich(alt, x.wert) : B().glatt(alt) === B().glatt(x.wert)), zeile = el('div', 'beleg-zeile'); zeile.setAttribute('data-beleg', x.id); k.appendChild(zeile);
      if (!x.wert) { zeile.appendChild(el('p', 'aw-fett', x.name)); zeile.appendChild(el('p', 'aw-klein', (alt ? 'Bleibt, wie es ist: ' + schoen(x.id, alt) + '. ' : 'Bleibt leer. ') + x.grund)); return; }
      if (gleich) { zeile.appendChild(el('p', 'aw-klein', x.name)); zeile.appendChild(el('p', 'aw-fett', schoen(x.id, alt))); zeile.appendChild(el('p', 'aw-klein', '✓ Steht schon so im Antrag')); return; }
      if (!x.sicher || sperre) zeile.classList.add('unsicher'); var n = ++nr; meine = nr; var hin = el('p', 'aw-klein beleg-grund', txt((x.sicher ? '' : 'Bitte genau prüfen. ') + (x.grund || ''))), e = { z: z, wert: x.wert, an: false }; hin.id = 'beleg' + n + 'h'; wahl.push(e);
      if (alt) { // schon eine andere Angabe: nie ohne Frage ersetzen
        var fs = el('fieldset', 'aw-wahl beleg-streit'); fs.appendChild(el('legend', '', x.name + ': Was stimmt?'));
        [['alt', alt, 'steht jetzt im Antrag'], ['neu', x.wert, 'steht auf dem Papier']].forEach(function (y) { var l = el('label', 'beleg-wahl'), r = el('input'), s = el('span'); r.type = 'radio'; r.name = 'beleg' + n; r.value = y[0]; r.checked = y[0] === 'alt'; r.addEventListener('change', function () { e.an = y[0] === 'neu'; }); l.appendChild(r); s.appendChild(el('b', '', schoen(x.id, y[1]))); s.appendChild(el('span', 'aw-klein', y[2])); l.appendChild(s); fs.appendChild(l); }); zeile.appendChild(fs);
      } else { var l = el('label', 'beleg-wahl'), c = el('input'), s = el('span'); c.type = 'checkbox'; c.checked = e.an = x.sicher && !sperre; c.addEventListener('change', function () { e.an = c.checked; }); if (hin.textContent) c.setAttribute('aria-describedby', hin.id); l.appendChild(c); s.appendChild(el('span', 'aw-klein', x.name)); s.appendChild(el('b', '', schoen(x.id, x.wert))); l.appendChild(s); zeile.appendChild(l); }
      if (hin.textContent) zeile.appendChild(hin);
    });
    if (k.firstChild) b.appendChild(k);
    if (info.length) { var d = el('details', 'aw-karte aw-mehr beleg-info'); d.appendChild(el('summary', '', 'Auch auf dem Papier (' + info.length + ')')); d.appendChild(el('p', 'aw-klein', 'Das braucht dieser Antrag gerade nicht. SoLo speichert es nicht.')); info.forEach(function (x) { d.appendChild(el('p', '', x.name + ': ' + schoen(x.id, x.wert))); }); b.appendChild(d); }
    var liegt = null; if (o.unterlage) { var a = ART[o.art], lk = el('div', 'aw-karte beleg-liegt'), ll = el('label', 'beleg-wahl'), ls = el('span'); liegt = el('input'); liegt.type = 'checkbox'; ll.appendChild(liegt); ls.appendChild(el('b', '', a.liegt)); ls.appendChild(el('span', 'aw-klein', (a.liegtT ? a.liegtT + ' ' : '') + 'Dann hakt SoLo es in deiner Unterlagenliste ab.')); ll.appendChild(ls); lk.appendChild(ll); b.appendChild(lk); }
    var u = el('div', 'aw-unten ende'); u.appendChild(knopf('aw-weiter beleg-ok', 'Weiter', function () {
      if (meine !== nr || !o.gilt()) return; nr++; var gut = wahl.filter(function (e) { return e.an; }), ab = !!(liegt && liegt.checked); o.fertig(function () { gut.forEach(function (e) { e.z.setz(e.wert); }); if (ab) o.unterlage(ART[o.art].sache); }, gut.length); }));
    u.appendChild(knopf('aw-chip aw-zwei beleg-nochmal', o.quelle.foto ? 'Noch einmal fotografieren' : 'Anderes Foto wählen', function () { aufnehmen(box, o); })); u.appendChild(knopf('aw-link beleg-zurueck', 'Nichts übernehmen', function () { abbrechen(); o.fertig(null, 0); })); box.appendChild(u); oben(box);
  }
  // Blatt zu, Zurück, Vorgang gewechselt: Ein Lesen, das noch läuft, gilt nicht mehr
  function abbrechen() { nr++; }

  // Ziele in der Haushaltsakte, die für jeden Antrag gelten. h: { akte, privat() → Nummern oder null, setzPrivat(person, feld, wert) }
  function ziele(h, art, i) {
    var a = h.akte, p = a.personen[i], f = function (o, id) { return { id: id, lies: function () { return o[id]; }, setz: function (v) { o[id] = v; } }; }, zahl = function (x, y) { return cent(x) !== null && cent(x) === cent(y); };
    if (art === 'ausweis') return ['vor', 'nach', 'geb', 'staat'].map(function (x) { return f(p, x); });
    if (art === 'karte') return [f(p, 'kasse')];
    if (art === 'miete') return a.wohnen && a.wohnen !== 'miete' ? [] : ['grundmiete', 'nebenkosten', 'heizkosten'].map(function (x) {
      var z = f(a, x); z.gleich = zahl; z.setz = function (v) { a.wohnen = 'miete'; a.pauschal = 'nein'; a[x] = v; };
      if (a.pauschal === 'ja') z.lies = function () { return a.pauschal === 'ja' ? 'Ein Betrag für alles' + (txt(a.pauschalmiete) ? ': ' + a.pauschalmiete : '') : a[x]; }; return z; }); // „ein Betrag für alles“ steht schon da: fragen statt umstellen
    var nummer = function (x) { return { id: x, gleich: function (y, z) { return y.replace(/\s/g, '').toUpperCase() === z; }, lies: function () { return (((h.privat() || {}).personen || {})[p.id] || {})[x]; }, setz: function (v) { h.setzPrivat(p, x, v); } }; };
    var ag = f(p, 'ag'); ag.setz = function (v) { if (txt(p.ag)) ['agStr', 'agNr', 'agPlz', 'agOrt'].forEach(function (x) { p[x] = ''; }); p.ag = v; if (!p.arbeit) p.arbeit = 'ja'; }; return [ag, nummer('rv'), nummer('steuer')]; // anderer Arbeitgeber: Die alte Anschrift gilt nicht mehr
  }
  // Lohn in der Liste der Einnahmen (Wohngeld, Wohnberechtigungsschein): genau die Zeile „Lohn“, andere Einnahmen bleiben
  function zielBrutto(p) {
    var lohn = function () { return (Array.isArray(p.brutto) ? p.brutto : []).filter(function (x) { return x && x.art === 'Lohn'; }); }, ZEIT = { woche: ' in der Woche', tag: ' am Tag', jahr: ' im Jahr', einmal: ' einmalig' };
    return { id: 'brutto', gleich: function (x, y) { return cent(x) !== null && cent(x) === cent(y); }, lies: function () { return lohn().map(function (x) { return txt(x.betrag) + (ZEIT[x.turnus] || ''); }).filter(Boolean).join(' und '); },
      setz: function (v) { var da = lohn(), l = (Array.isArray(p.brutto) ? p.brutto : []).filter(function (x) { return x && da.indexOf(x) < 0; }); p.brutto = [{ art: 'Lohn', betrag: v, turnus: 'monat' }].concat(l); p.bruttoKeine = false; } };
  }
  function cent(v) { var m = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(txt(v).replace(/\s?€$/, '')); return m ? +m[1].replace(/\./g, '') * 100 + +((m[2] || '') + '00').slice(0, 2) : null; }
  function knopfText(art) { return 'Vom Papier übernehmen: ' + ART[art].h; }
  return { zeigen: zeigen, kann: kann, abbrechen: abbrechen, ziele: ziele, zielBrutto: zielBrutto, cent: cent, knopfText: knopfText, ART: ART };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BelegeSeite;
