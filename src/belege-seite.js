// „Vom Papier übernehmen“ (Auftrag David 25.12.2026): Seite im Blatt des Antragswegs. Papier fotografieren oder Datei wählen → lesen auf dem Gerät → „Stimmt das so?“ → bestätigte Werte in den Antrag.
//  - Aufbau (David 25.12.2026): Handy eine Sache pro Seite – ein Wert nach dem anderen, dann „Das kommt in deinen Antrag“. PC gleicher Rahmen: links das Papier, rechts der eine Wert.
//  - Nie still: Jeder Wert wird einzeln bestätigt. Bei unsicheren Werten und wenn im Antrag schon etwas anderes steht, gibt es zwei gleich starke Knöpfe und keinen Vorschlag.
//  - Leben mehrere Personen im Haushalt, fragt SoLo vorher, wem das Papier gehört. Steht ein anderer Name oder eine andere Postleitzahl darauf, kommt zuerst diese Frage, und alle Werte gelten als unsicher.
//  - Foto und Text bleiben nur zum Vergleichen im Arbeitsspeicher, solange diese Seite offen ist; abbrechen(), Übernehmen und ein neues Papier verwerfen sie. Gespeichert werden sie nie.
//  - Die Unterlagenliste (Antragsmappe) hakt SoLo nur ab, wenn die Person es hier ankreuzt.
// o: { art, person (Nummer), personen, tag, quelle: { foto(art) → Promise | null, datei(file, merk) → Promise | null, nurPdf }, ziele(art, person) → [{ id, lies(), setz(wert), gleich(a, b) }], gilt() → noch dieselbe Öffnung und
//      derselbe Vorgang, liest(an) (Kamera oder Datei wird gelesen), unterlage(sache) oder null, plz (Wohnort), fertig(tun | null, Zahl) } – tun() schreibt die bestätigten Werte
var BelegeSeite = (function () {
  'use strict';
  /* global Belege, BriefLesen */
  var B = function () { return typeof Belege !== 'undefined' ? Belege : typeof require === 'function' ? require('./belege.js') : null; }, nr = 0, bild = '', papier = null; // papier: das Feld mit Foto oder Text zum Vergleichen, bild: seine Adresse im Speicher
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
    verwerfen(); var a = ART[o.art], b = anfang(box, a.h, a.t), k = el('div', 'aw-karte'), m = el('p', 'aw-meldung'), q = o.quelle, meine = ++nr; m.setAttribute('role', 'status'); m.textContent = meldung || '';
    if (o.art !== 'miete' && o.personen.length > 1) k.appendChild(el('p', 'aw-fett', o.person ? 'Für ' + rufname(o, o.person) : 'Für dich'));
    var lies = function (holen, datei) {
      if (!o.gilt()) return; var merk = { unsicher: [] }, n = ++nr, da = function () { return n === nr && o.gilt(); }; merk.aktuell = da; m.textContent = 'Einen Moment, SoLo liest das Papier …'; [].forEach.call(k.querySelectorAll('button'), function (x) { x.disabled = true; }); o.liest(true);
      Promise.resolve().then(function () { return holen(merk); }).then(function (text) {
        if (!da()) return; o.liest(false); if (!txt(text)) { aufnehmen(box, o); return; } var teile = zwei(String(text)), erg = B().lesen(o.art, teile[0], { tag: o.tag, unsicher: merk.unsicher, text2: teile[1], erwachsen: o.personen[o.person].rolle !== 'kind' });
        if (erg.leer) { aufnehmen(box, o, (erg.hinweise.concat(gruende(erg)).join(' ') || 'SoLo hat darauf nichts Passendes gefunden.') + ' Du kannst es noch einmal versuchen oder die Angaben selbst eintippen.'); return; }
        pruefen(box, o, erg, B().wem(erg, teile[0], o.personen, o.person), o.art === 'ausweis' ? null : blatt(teile[0], datei)); // Ausweis: Zeilen mit <<< helfen beim Vergleichen nicht
      }).then(null, function (e) { if (!da()) return; o.liest(false); aufnehmen(box, o, /cancel|abbr/i.test(String(e && (e.message || e))) ? '' : 'Das hat nicht geklappt. Versuch es noch einmal oder tippe die Angaben ein.'); });
    };
    if (q.foto) k.appendChild(knopf('aw-weiter beleg-foto', 'Fotografieren', function () { if (meine === nr) lies(function () { return q.foto(o.art); }); }));
    if (q.datei && o.art !== 'ausweis') {
      var i = el('input', 'vh'); i.type = 'file'; i.id = 'belegDatei'; i.accept = q.nurPdf ? 'application/pdf,.pdf' : 'image/*,application/pdf,.pdf'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true'); k.appendChild(i);
      k.appendChild(knopf(q.foto ? 'aw-chip beleg-datei' : 'aw-weiter beleg-datei', q.nurPdf ? 'PDF auswählen' : 'Foto oder PDF auswählen', function () { if (meine === nr) { i.value = ''; i.click(); } }));
      i.addEventListener('change', function () { var f = i.files && i.files[0]; if (!f || meine !== nr) return; if (f.size > 20 * 1024 * 1024) { m.textContent = 'Die Datei ist zu groß.'; return; } lies(function (merk) { return q.datei(f, merk); }, f); });
    }
    k.appendChild(el('p', 'aw-klein', 'Gelesen wird auf deinem Gerät. SoLo speichert das Foto nicht. Danach zeigt es dir jeden Wert einzeln, bevor er im Antrag steht.')); b.appendChild(k); b.appendChild(m); selbst(box, o); oben(box);
  }
  function gruende(erg) { return erg.werte.map(function (w) { return w.grund ? w.name + ': ' + w.grund : ''; }).filter(Boolean); }
  // Zwei Durchläufe der Texterkennung im Browser: erweiterungen/brief-lesen.js setzt Marken davor, dazwischen und dahinter
  function zwei(t) { var m = /\u2064\u2061\s*([\s\S]*?)\s*\u2064\u2062\s*([\s\S]*?)\s*\u2064\u2063/.exec(t); return m ? [m[1], m[2]] : [typeof BriefLesen !== 'undefined' && BriefLesen.einDurchlauf ? BriefLesen.einDurchlauf(t) : t, '']; }

  // Das Papier zum Vergleichen: ein Foto als Bild, sonst der gelesene Text. Am PC offen links, am Handy zum Aufklappen
  function verwerfen() { if (papier) papier.textContent = ''; papier = null; if (bild) { try { URL.revokeObjectURL(bild); } catch (e) { /* alte WebView */ } bild = ''; } }
  function blatt(text, datei) {
    verwerfen(); var d = el('details', 'beleg-papier'), breit = false; try { breit = window.matchMedia('(min-width: 900px)').matches; } catch (e) { /* alte WebView */ } d.open = breit; d.appendChild(el('summary', '', 'Dein Papier'));
    if (datei && /^image\//.test(datei.type) && window.URL && URL.createObjectURL) { bild = URL.createObjectURL(datei); var i = el('img'); i.alt = 'Foto von deinem Papier'; i.src = bild; d.appendChild(i); }
    else { var t = el('div', 'beleg-text'); d.appendChild(el('p', 'aw-klein', 'Das hat SoLo gelesen:')); String(text).split(/\n/).map(txt).filter(Boolean).forEach(function (z) { t.appendChild(el('p', '', z)); }); d.appendChild(t); }
    papier = d; return d;
  }
  function markieren(d, wert) { if (!d) return; var erste = null; [].forEach.call(d.querySelectorAll('.beleg-text p'), function (z) { var da = !!wert && z.textContent.toLowerCase().indexOf(wert.toLowerCase()) >= 0; z.classList.toggle('beleg-da', da); if (da && !erste) erste = z; }); if (erste && d.open) { var t = erste.parentNode; t.scrollTop = Math.max(0, erste.offsetTop - t.offsetTop - 60); } }

  // Ein Wert nach dem anderen, zum Schluss die Übersicht. liste: [{ x: Wert vom Papier, z: Ziel, alt, an: true | false | null (noch nicht gefragt) }]
  function pruefen(box, o, erg, wem, pap) {
    var andere = wem.andere != null, ort = o.art === 'miete' && !!o.plz && erg.plz.length > 0 && erg.plz.indexOf(o.plz) < 0, sperre = andere || !!wem.fremd || ort, ziele = o.ziele(o.art, o.person), liste = [], fertigDa = [], leer = [], info = [], liegt = false, wen = o.person ? rufname(o, o.person) : '';
    var hinweise = (wem.offen && !sperre && o.art !== 'miete' && o.personen.length > 1 ? ['SoLo kann nicht sicher erkennen, zu wem das Papier gehört. Achte auf den Namen.'] : []).concat(erg.hinweise);
    erg.werte.forEach(function (x) {
      var z = ziele.filter(function (y) { return y.id === x.id; })[0]; if (!z) { if (x.wert) info.push(x); return; } var alt = txt(z.lies());
      if (!x.wert) leer.push({ x: x, alt: alt }); else if (alt && (z.gleich ? z.gleich(alt, x.wert) : B().glatt(alt) === B().glatt(x.wert))) fertigDa.push({ x: x, alt: alt }); else liste.push({ x: x, z: z, alt: alt, an: null });
    });
    function seite(titel, unter, id) { // gleicher Rahmen für jede Seite: links das Papier, rechts eine Sache
      nr++; var b = anfang(box, titel, unter), r = el('div', 'beleg-zwei'), k = el('div', 'aw-karte beleg-schritt'); if (id) k.setAttribute('data-beleg', id); if (pap) r.appendChild(pap); else r.classList.add('allein'); r.appendChild(k); b.appendChild(r); return k;
    }
    function tippe(cls, text, fn) { var meine = nr; return knopf(cls, text, function () { if (meine === nr && o.gilt()) fn(); }); }
    function unten(zurueck) { var u = el('div', 'aw-unten ende'); if (zurueck) u.appendChild(tippe('aw-link beleg-vorher', 'Einen Schritt zurück', zurueck)); u.appendChild(tippe('aw-link beleg-zurueck', 'Nichts übernehmen', function () { abbrechen(); o.fertig(null, 0); })); box.appendChild(u); oben(box); }
    function passt() {
      var k = seite('Passt das Papier?', ART[o.art].h), nochmal = tippe(andere ? 'aw-chip beleg-nochmal' : 'aw-weiter beleg-nochmal', 'Anderes Papier nehmen', function () { aufnehmen(box, o); }); k.classList.add('beleg-hinweis');
      k.appendChild(el('p', 'aw-fett', andere ? 'Auf dem Papier steht ' + rufname(o, wem.andere) + ', nicht ' + (wen || txt(o.personen[0].vor) || 'du') + '.' : wem.fremd ? 'Dieses Papier gehört wahrscheinlich nicht zu ' + (wen || 'dir') + '. Prüfe Name und Geburtsdatum.' : 'Auf dem Papier steht eine andere Postleitzahl als deine. Ist das der Vertrag für deine jetzige Wohnung?'));
      if (andere) k.appendChild(tippe('aw-weiter beleg-andere', 'Für ' + rufname(o, wem.andere) + ' übernehmen', function () { pruefen(box, Object.assign({}, o, { person: wem.andere }), erg, { passt: true }, pap); })); k.appendChild(nochmal);
      k.appendChild(tippe('aw-chip beleg-trotzdem', 'Trotzdem prüfen', function () { weiter(0); })); markieren(pap, ''); unten(null);
    }
    function weiter(i) { if (i < liste.length) wert(i); else uebersicht(); }
    function wert(i, einzeln) {
      var e = liste[i], x = e.x, unsicher = !x.sicher || sperre, k = seite('Stimmt das so?', (wen ? 'Für ' + wen + ' · ' : '') + 'Angabe ' + (i + 1) + ' von ' + liste.length, x.id), wahl = el('div', 'beleg-knoepfe'), sag = function (an) { return function () { e.an = an; if (einzeln) uebersicht(); else weiter(i + 1); }; };
      if (!i && !einzeln) hinweise.forEach(function (t) { k.appendChild(el('p', 'beleg-tipp', t)); });
      k.appendChild(el('p', 'aw-klein beleg-name', x.name)); if (unsicher || e.alt) k.classList.add('unsicher');
      var grund = txt((unsicher ? 'Bitte genau prüfen. ' : '') + (x.grund || '')); wahl.setAttribute('role', 'group'); wahl.setAttribute('aria-label', x.name);
      if (e.alt) { // schon eine andere Angabe: nie ohne Frage ersetzen
        k.appendChild(el('p', 'aw-fett', 'Im Antrag steht schon etwas anderes. Was stimmt?')); [['neu', x.wert, 'steht auf dem Papier'], ['alt', e.alt, 'steht jetzt im Antrag']].forEach(function (y) { var b = tippe('aw-chip beleg-' + y[0], '', sag(y[0] === 'neu')); b.appendChild(el('b', '', schoen(x.id, y[1]))); b.appendChild(el('small', '', y[2])); wahl.appendChild(b); });
      } else { k.appendChild(el('p', 'beleg-gross', schoen(x.id, x.wert))); wahl.appendChild(tippe((unsicher ? 'aw-chip' : 'aw-weiter') + ' beleg-ja', 'Ja, stimmt', sag(true))); wahl.appendChild(tippe('aw-chip beleg-nein', 'Nein, weglassen', sag(false))); }
      if (grund) k.appendChild(el('p', 'aw-klein beleg-grund', grund)); k.appendChild(wahl); markieren(pap, x.wert); unten(einzeln ? uebersicht : i ? function () { wert(i - 1); } : sperre ? passt : null);
    }
    function uebersicht() {
      var gut = liste.filter(function (e) { return e.an; }), k = seite(gut.length ? 'Das kommt in deinen Antrag' : 'Es kommt nichts Neues in deinen Antrag', ART[o.art].h + (wen ? ' · ' + wen : '')), rest = el('details', 'aw-mehr beleg-info'); k.classList.add('beleg-ende');
      if (!liste.length) hinweise.forEach(function (t) { k.appendChild(el('p', 'beleg-tipp', t)); });
      liste.forEach(function (e, i) { var z = el('div', 'beleg-zeile'), t = el('div'), b = tippe('aw-link beleg-aendern', 'ändern', function () { wert(i, true); }); z.setAttribute('data-beleg-zeile', e.x.id); b.setAttribute('aria-label', 'ändern: ' + e.x.name); t.appendChild(el('p', 'aw-klein', e.x.name)); t.appendChild(el('p', 'aw-fett', e.an ? schoen(e.x.id, e.x.wert) : e.alt ? 'Bleibt: ' + schoen(e.x.id, e.alt) : 'Weggelassen')); z.appendChild(t); z.appendChild(b); k.appendChild(z); });
      leer.forEach(function (e) { var z = el('div', 'beleg-zeile'), t = el('div'); z.setAttribute('data-beleg-zeile', e.x.id); t.appendChild(el('p', 'aw-klein', e.x.name)); t.appendChild(el('p', '', (e.alt ? 'Bleibt: ' + schoen(e.x.id, e.alt) + '. ' : 'Bleibt leer. ') + e.x.grund)); z.appendChild(t); k.appendChild(z); });
      if (fertigDa.length) k.appendChild(el('p', 'aw-klein beleg-schon', '✓ Steht schon so im Antrag: ' + fertigDa.map(function (e) { return e.x.name + ' ' + schoen(e.x.id, e.alt); }).join(', ')));
      if (o.unterlage) { var a = ART[o.art], l = el('label', 'beleg-wahl beleg-liegt'), c = el('input'), s = el('span'); c.type = 'checkbox'; c.checked = liegt; c.addEventListener('change', function () { liegt = c.checked; }); l.appendChild(c); s.appendChild(el('b', '', a.liegt)); s.appendChild(el('span', 'aw-klein', (a.liegtT ? a.liegtT + ' ' : '') + 'Dann hakt SoLo es in deiner Unterlagenliste ab.')); l.appendChild(s); k.appendChild(l); }
      k.appendChild(tippe('aw-weiter beleg-ok', gut.length ? 'In den Antrag übernehmen' : 'Weiter', function () { nr++; verwerfen(); o.fertig(function () { gut.forEach(function (e) { e.z.setz(e.x.wert); }); if (liegt) o.unterlage(ART[o.art].sache); }, gut.length); }));
      k.appendChild(tippe('aw-chip beleg-nochmal', o.quelle.foto ? 'Noch einmal fotografieren' : 'Anderes Foto wählen', function () { aufnehmen(box, o); }));
      if (info.length) { rest.appendChild(el('summary', '', 'Auch auf dem Papier (' + info.length + ')')); rest.appendChild(el('p', 'aw-klein', 'Das braucht dieser Antrag gerade nicht. SoLo speichert es nicht.')); info.forEach(function (x) { rest.appendChild(el('p', '', x.name + ': ' + schoen(x.id, x.wert))); }); k.appendChild(rest); }
      markieren(pap, ''); unten(liste.length ? function () { wert(liste.length - 1); } : sperre ? passt : null);
    }
    if (sperre) passt(); else weiter(0);
  }
  // Blatt zu, Zurück, Vorgang gewechselt: Ein Lesen, das noch läuft, gilt nicht mehr
  function abbrechen() { nr++; verwerfen(); }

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
